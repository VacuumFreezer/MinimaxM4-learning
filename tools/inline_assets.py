"""把 assets/ 里的共享样式和脚本内联进 lessons/、reference/ 与 notebook/ 的每个 HTML。

为什么：在某些查看器里（例如 app 的文件预览）页面会被转成 data: 快照，
相对路径 ../assets/… 无法加载，测验脚本不运行、答案直接露出来。内联后每页自包含。

assets/ 仍是唯一的源文件。改完 assets/ 后重新运行本脚本即可同步到所有页面：
    python3 tools/inline_assets.py

页面里两种写法都能识别，第二种是本脚本的输出，可反复运行：
    <link rel="stylesheet" href="../assets/course.css">
    <style data-asset="course.css">…</style>
    <script src="../assets/quiz.js" defer></script>
    <script data-asset="quiz.js">…</script>
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
PAGES = [p for d in ("lessons", "reference", "notebook") for p in sorted((ROOT / d).glob("*.html"))]

LINK = re.compile(r'<link rel="stylesheet" href="\.\./assets/([\w.-]+\.css)">')
STYLE = re.compile(r'<style data-asset="([\w.-]+\.css)">.*?</style>', re.S)
SCRIPT_SRC = re.compile(r'<script src="\.\./assets/([\w.-]+\.js)"(?: defer)?></script>')
SCRIPT_INLINE = re.compile(r'<script data-asset="([\w.-]+\.js)">.*?</script>', re.S)


def asset(name):
    text = (ASSETS / name).read_text(encoding="utf-8")
    end_tag = "</style" if name.endswith(".css") else "</script"
    if end_tag in text.lower():
        raise SystemExit(f"{name} 含有 {end_tag}，无法安全内联")
    return text.rstrip("\n")


def style(m):
    return f'<style data-asset="{m.group(1)}">\n{asset(m.group(1))}\n</style>'


def script(m):
    return f'<script data-asset="{m.group(1)}">\n{asset(m.group(1))}\n</script>'


# app 的文件预览打不开超过 512 KiB 的本地文件，留一点余量
SIZE_LIMIT = 480 * 1024

for page in PAGES:
    html = page.read_text(encoding="utf-8")
    out = LINK.sub(style, html)
    out = STYLE.sub(style, out)
    out = SCRIPT_SRC.sub(script, out)
    out = SCRIPT_INLINE.sub(script, out)
    if out != html:
        page.write_text(out, encoding="utf-8")
        print("updated", page.relative_to(ROOT))
    else:
        print("unchanged", page.relative_to(ROOT))
    size = len(out.encode("utf-8"))
    if size > SIZE_LIMIT:
        print(f"  警告：{page.relative_to(ROOT)} 有 {size // 1024} KB，超过 {SIZE_LIMIT // 1024} KB，app 预览可能打不开。考虑拆成两课。")
