// softmax 饱和实验：随机 q 与 N 个 key 做点积，看缩放方式和维度 d 如何影响注意力权重与 softmax 的梯度。
//
// 标记约定：
//   <div class="softmax-lab" data-n="64" data-dims="16,64,256,1024,4096" data-default-d="256"></div>
//
// 采样捷径：给定 q 时，各 q·k_j（k_j ~ N(0, I_d) 独立）独立同分布于 N(0, ‖q‖²)。
// 所以只需采样 ‖q‖² ~ χ²_d 和 N 个标准正态，不用真的生成 N 个 d 维向量。
(function () {
  var MODES = [
    { id: "sqrt", label: "除以 √d", div: function (d) { return Math.sqrt(d); } },
    { id: "none", label: "不缩放", div: function () { return 1; } },
    { id: "d", label: "除以 d", div: function (d) { return d; } }
  ];
  var TRIALS = 400;

  function rng(seed) {
    // mulberry32：可复现的伪随机数
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rand) {
    var u = 1 - rand(), v = rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  // 一次采样：返回 softmax 前的分数
  function sampleScores(rand, d, n, div) {
    var q2 = 0;
    for (var i = 0; i < d; i++) { var x = gauss(rand); q2 += x * x; }
    var qn = Math.sqrt(q2), s = new Array(n);
    for (var j = 0; j < n; j++) s[j] = qn * gauss(rand) / div;
    return s;
  }

  function softmax(s) {
    var m = Math.max.apply(null, s), z = 0, p = s.map(function (x) { var e = Math.exp(x - m); z += e; return e; });
    return p.map(function (e) { return e / z; });
  }

  // softmax 雅可比 J = diag(p) − ppᵀ 的 Frobenius 范数：‖J‖² = Σp² − 2Σp³ + (Σp²)²
  function jacobianNorm(p) {
    var s2 = 0, s3 = 0;
    p.forEach(function (x) { s2 += x * x; s3 += x * x * x; });
    return Math.sqrt(Math.max(0, s2 - 2 * s3 + s2 * s2));
  }
  function entropy(p) {
    var h = 0;
    p.forEach(function (x) { if (x > 0) h -= x * Math.log(x); });
    return h;
  }
  function std(a) {
    var m = 0; a.forEach(function (x) { m += x; }); m /= a.length;
    var v = 0; a.forEach(function (x) { v += (x - m) * (x - m); });
    return Math.sqrt(v / a.length);
  }
  function median(a) {
    var b = a.slice().sort(function (x, y) { return x - y; }), k = b.length >> 1;
    return b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2;
  }
  function fmt(x) {
    if (x === 0) return "0";
    if (Math.abs(x) >= 10) return x.toFixed(1);
    if (Math.abs(x) >= 0.01) return x.toFixed(3);
    var parts = x.toExponential(1).split("e");
    var sup = { "-": "⁻", "+": "", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
    return parts[0] + "×10" + parts[1].split("").map(function (c) { return sup[c]; }).join("");
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function setup(box) {
    var n = parseInt(box.getAttribute("data-n") || "64", 10);
    var dims = (box.getAttribute("data-dims") || "16,64,256,1024,4096").split(",").map(Number);
    var d = parseInt(box.getAttribute("data-default-d") || String(dims[0]), 10);
    var mode = MODES[0], seed = 1;

    box.innerHTML = "";
    var controls = el("div", "lab-controls");
    var dRow = el("div", "lab-row"), mRow = el("div", "lab-row");
    dRow.appendChild(el("span", "lab-label", "维度 d"));
    mRow.appendChild(el("span", "lab-label", "缩放"));
    var dBtns = dims.map(function (v) {
      var b = el("button", null, String(v)); b.type = "button";
      b.addEventListener("click", function () { d = v; draw(); });
      dRow.appendChild(b); return b;
    });
    var mBtns = MODES.map(function (m) {
      var b = el("button", null, m.label); b.type = "button";
      b.addEventListener("click", function () { mode = m; draw(); });
      mRow.appendChild(b); return b;
    });
    var again = el("button", "lab-again", "重新采样"); again.type = "button";
    again.addEventListener("click", function () { seed++; draw(); });
    mRow.appendChild(again);
    controls.appendChild(dRow); controls.appendChild(mRow);

    var bars = el("div", "lab-bars");
    bars.setAttribute("role", "img");
    var caption = el("p", "lab-caption");
    var note = el("p", "lab-caption", "下面四个数取 " + TRIALS + " 次采样的中位数：");
    var stats = el("div", "lab-stats");
    [controls, bars, caption, note, stats].forEach(function (x) { box.appendChild(x); });

    function stat(v, k) {
      var c = el("div", "stat");
      c.appendChild(el("div", "v", v)); c.appendChild(el("div", "k", k));
      return c;
    }

    function draw() {
      dBtns.forEach(function (b, i) { b.setAttribute("aria-pressed", String(dims[i] === d)); });
      mBtns.forEach(function (b, i) { b.setAttribute("aria-pressed", String(MODES[i] === mode)); });
      var div = mode.div(d);

      // 单次采样：画出排序后的权重
      var s = sampleScores(rng(seed * 7919 + d), d, n, div);
      var p = softmax(s).sort(function (a, b) { return b - a; });
      bars.innerHTML = "";
      p.forEach(function (x) {
        var bar = el("span");
        bar.style.height = Math.max(0.5, x * 100) + "%";
        bars.appendChild(bar);
      });
      bars.setAttribute("aria-label", n + " 个 key 的注意力权重，从大到小排列；最大 " + fmt(p[0]));
      caption.textContent = "一次采样：" + n + " 个 key 的注意力权重从大到小排列（纵轴 0–1）。均匀分布时每根约 " + fmt(1 / n) + "。";

      // 多次采样取中位数
      var rand = rng(seed * 104729 + d), maxW = [], jn = [], ent = [], sd = [];
      for (var t = 0; t < TRIALS; t++) {
        var st = sampleScores(rand, d, n, div), pt = softmax(st);
        sd.push(std(st)); maxW.push(Math.max.apply(null, pt)); jn.push(jacobianNorm(pt)); ent.push(entropy(pt));
      }
      stats.innerHTML = "";
      stats.appendChild(stat(fmt(median(sd)), "分数的标准差"));
      stats.appendChild(stat(fmt(median(maxW)), "最大权重"));
      stats.appendChild(stat(fmt(median(ent) / Math.log(n)), "熵 ÷ ln N（1 = 均匀）"));
      stats.appendChild(stat(fmt(median(jn)), "‖J‖_F，softmax 梯度的大小"));
    }
    draw();
  }

  function init() { document.querySelectorAll(".softmax-lab").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
