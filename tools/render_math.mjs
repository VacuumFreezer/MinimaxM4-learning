// 把页面里的 <tex-math> 预渲染成 KaTeX HTML，并生成带内嵌字体的 assets/katex.css。
//
// 为什么预渲染：页面打开时不需要跑 JS，公式不会闪烁，离线、打印都正常。
// 为什么内嵌字体：页面要自包含（见 inline_assets.py），KaTeX 的版式依赖它自己的字体度量。
// 为什么裁剪字体：app 的文件预览打不开超过 512 KiB 的页面。每个字体只保留所有页面公式里
// 由它来画的字符，没用到的字体整个不内嵌。新增公式后重跑本脚本即可。
//
// 写法（TeX 源码直接写在标签里，& < > 按 HTML 转义）：
//     行内    <tex-math>d_k</tex-math>
//     独立行  <tex-math display>\operatorname{softmax}(QK^\top/\sqrt{d_k})V</tex-math>
// 运行后标签变成 <tex-math data-tex="源码">渲染结果</tex-math>，以后改公式只改 data-tex 再重跑。
//
//     npm --prefix tools install          # 第一次
//     node tools/render_math.mjs
//     python3 tools/inline_assets.py      # 把 katex.css 等共享组件内联进页面
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const require = createRequire(import.meta.url);
const katex = require("katex");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KATEX_DIST = path.join(path.dirname(require.resolve("katex/package.json")), "dist");

// 不内嵌的字体对应的命令直接报错，免得渲染出来字体不对。
// 粗花体、粗斜正文体极少用到，缺了浏览器会用常规字形加粗代替。
const SKIPPED_FONTS = /KaTeX_(Fraktur|SansSerif|Script|Typewriter|Caligraphic-Bold|Main-BoldItalic)/;
const UNSUPPORTED = /\\(mathfrak|mathscr|mathsf|textsf|mathtt|texttt|frak|Bbbk)\b/;

const unescape = (s) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
const escapeAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const TAG = /<tex-math((?:\s+display)?)(?:\s+data-tex="([^"]*)")?(?:\s+role="math"\s+aria-label="[^"]*")?\s*>([\s\S]*?)<\/tex-math>/g;
// 每个字体只保留它实际要画的字符。字体由离文字最近、带字体 class 的祖先 span 决定，
// 和 katex.css 里 font-family 的继承关系一致。Main 和 Math 两个主力字体保留全部字符兜底。
const FONT_RULES = [
  [(c) => c.has("delimsizing") && c.has("size1"), "KaTeX_Size1-Regular"],
  [(c) => c.has("delimsizing") && c.has("size2"), "KaTeX_Size2-Regular"],
  [(c) => c.has("delimsizing") && c.has("size3"), "KaTeX_Size3-Regular"],
  [(c) => c.has("delimsizing") && c.has("size4"), "KaTeX_Size4-Regular"],
  [(c) => c.has("delim-size1") || c.has("small-op"), "KaTeX_Size1-Regular"],
  [(c) => c.has("delim-size4"), "KaTeX_Size4-Regular"],
  [(c) => c.has("large-op"), "KaTeX_Size2-Regular"],
  [(c) => c.has("boldsymbol"), "KaTeX_Math-BoldItalic"],
  [(c) => c.has("mathnormal"), "KaTeX_Math-Italic"],
  [(c) => c.has("mathbf") || c.has("textbf"), "KaTeX_Main-Bold"],
  [(c) => c.has("mathit") || c.has("textit"), "KaTeX_Main-Italic"],
  [(c) => c.has("amsrm") || c.has("mathbb") || c.has("textbb"), "KaTeX_AMS-Regular"],
  [(c) => c.has("mathcal"), "KaTeX_Caligraphic-Regular"],
  [(c) => c.has("textrm") || c.has("mainrm"), "KaTeX_Main-Regular"],
];
const ALWAYS_FULL = new Set(["KaTeX_Main-Regular", "KaTeX_Math-Italic"]);
const charsByFont = new Map();
const allChars = new Set();

function collectChars(rendered) {
  const stack = [];
  for (const m of rendered.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>|([^<]+)/g)) {
    if (m[5] != null) {
      let font = "KaTeX_Main-Regular";
      find: for (let i = stack.length - 1; i >= 0; i--) {
        for (const [test, f] of FONT_RULES) if (test(stack[i])) { font = f; break find; }
      }
      if (!charsByFont.has(font)) charsByFont.set(font, new Set());
      for (const ch of unescape(m[5])) { charsByFont.get(font).add(ch); allChars.add(ch); }
    } else if (m[2] === "span") {
      if (m[1]) stack.pop();
      else if (!m[4]) stack.push(new Set(((m[3].match(/class="([^"]*)"/) || [])[1] || "").split(/\s+/)));
    }
  }
}
let errors = 0;

function renderPage(file) {
  const rel = path.relative(ROOT, file);
  const html = fs.readFileSync(file, "utf8");
  let count = 0;
  const out = html.replace(TAG, (whole, display, attr, inner) => {
    const tex = attr != null ? unescape(attr) : unescape(inner).trim();
    count++;
    if (UNSUPPORTED.test(tex)) {
      console.error(`${rel}: 这个命令用到的字体没有内嵌，请换写法：${tex}`);
      errors++;
      return whole;
    }
    let rendered;
    try {
      // 只输出 HTML，不带 MathML 副本：后者只给屏幕阅读器用，却让页面大三成。
      rendered = katex.renderToString(tex, { displayMode: Boolean(display), output: "html", throwOnError: true, strict: "error" });
    } catch (e) {
      console.error(`${rel}: ${e.message}\n    ${tex}`);
      errors++;
      return whole;
    }
    collectChars(rendered);
    // 屏幕阅读器读 aria-label 里的 TeX 源码，跳过 KaTeX 拼出来的一堆 span。
    const body = rendered.replace('<span class="katex">', '<span class="katex" aria-hidden="true">');
    const src = escapeAttr(tex);
    return `<tex-math${display ? " display" : ""} data-tex="${src}" role="math" aria-label="${src}">${body}</tex-math>`;
  });
  if (out !== html) fs.writeFileSync(file, out);
  console.log(`${out !== html ? "updated  " : "unchanged"} ${rel}（${count} 个公式）`);
}

async function buildCss() {
  const css = fs.readFileSync(path.join(KATEX_DIST, "katex.min.css"), "utf8");
  const faces = css.match(/@font-face\{[^}]*\}/g);
  const kept = [];
  const replacements = await Promise.all(
    faces.map(async (face) => {
      const file = face.match(/url\(fonts\/([\w-]+)\.woff2\)/)[1];
      const chars = ALWAYS_FULL.has(file) ? allChars : charsByFont.get(file);
      if (SKIPPED_FONTS.test(file) || !chars || chars.size === 0) return "";
      kept.push(`${file.replace("KaTeX_", "")} ${chars.size}`);
      const full = fs.readFileSync(path.join(KATEX_DIST, "fonts", file + ".woff2"));
      const sub = await subsetFont(full, [...chars].join(""), { targetFormat: "woff2" });
      return face.replace(/src:[^}]*/, `src:url(data:font/woff2;base64,${sub.toString("base64")}) format("woff2")`);
    }),
  );
  let i = 0;
  const out = css.replace(/@font-face\{[^}]*\}/g, () => replacements[i++]);
  const banner =
    `/* KaTeX ${katex.version}（MIT License），字体 SIL OFL 1.1。由 tools/render_math.mjs 生成，不要手改。\n` +
    `   只内嵌页面用到的字体，并裁剪到各自用到的字符：${kept.join("，")} */\n`;
  fs.writeFileSync(path.join(ROOT, "assets", "katex.css"), banner + out + "\n");
  console.log(`assets/katex.css ${(Buffer.byteLength(banner + out) / 1024).toFixed(0)} KB（${kept.join("，")}）`);
}

const pages = ["lessons", "reference", "notebook"].flatMap((d) =>
  fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith(".html")).sort().map((f) => path.join(ROOT, d, f)),
);
pages.forEach(renderPage);
if (errors) {
  console.error(`${errors} 个公式渲染失败，assets/katex.css 未更新`);
  process.exit(1);
}
await buildCss();
