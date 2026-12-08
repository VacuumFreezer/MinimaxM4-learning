// 测验组件：单选题 + 把握程度 + 即时反馈 + 成绩汇总。所有 lesson 共用。
//
// 标记约定：
//   <section data-quiz-set="L00" data-confidence>      一组题；有 data-confidence 时须先选把握程度再作答
//     <div class="quiz" data-qid="01" data-answer="2" data-group="阶段一" data-ref="L01">
//       <p class="q">题干</p>
//       <button class="opt">选项</button> …            选项顺序即 A/B/C/D，data-answer 从 0 开始
//       <div class="why">解析</div>
//     </div>
//   </section>
//   同一个 id 可以出现在多个 section 上（如课前回顾和课堂练习），它们共用记录和汇总面板。
//   <form class="survey" data-survey="L00">              可选：自评问卷，fieldset[data-key][data-label] 内放 radio
//   <div class="quiz-report" data-report="L00"></div>    可选：汇总面板，生成可复制的结果文本
//
// 作答记录保存在本机 localStorage，刷新页面后保留；汇总面板里的「重做」会清空该组记录。
(function () {
  var KEY = "m4course.quiz.v1";
  var LETTERS = "ABCDEFGH";
  var LEVELS = ["有把握", "不太确定", "纯猜"];

  function loadAll() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; }
  }
  function saveAll(all) {
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* 隐私模式等情况下只在本页内生效 */ }
  }
  var all = loadAll();
  function stateOf(setId) {
    all[setId] = all[setId] || { ans: {}, survey: {} };
    return all[setId];
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // ---------- 单题 ----------
  function setupCard(card, setId, needConf, onChange) {
    var qid = card.getAttribute("data-qid");
    var answer = parseInt(card.getAttribute("data-answer"), 10);
    var opts = Array.prototype.slice.call(card.querySelectorAll("button.opt"));
    var why = card.querySelector(".why");
    var verdict = el("p", "verdict");
    verdict.setAttribute("aria-live", "polite");
    if (why) why.insertBefore(verdict, why.firstChild);

    opts.forEach(function (b, i) {
      b.type = "button";
      b.insertBefore(el("span", "key", LETTERS[i]), b.firstChild);
    });

    var conf = null, confBtns = [];
    if (needConf) {
      conf = el("div", "conf");
      conf.appendChild(el("span", "conf-label", "先选把握程度："));
      LEVELS.forEach(function (lv) {
        var b = el("button", null, lv);
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", function () {
          if (card.classList.contains("answered")) return;
          confBtns.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
          card.setAttribute("data-conf", lv);
          opts.forEach(function (o) { o.disabled = false; });
        });
        confBtns.push(b);
        conf.appendChild(b);
      });
      opts[0].parentNode.insertBefore(conf, opts[0]);
      opts.forEach(function (o) { o.disabled = true; });
    }

    function render(pick, lv) {
      card.classList.add("answered");
      card.setAttribute("data-conf", lv || "");
      opts.forEach(function (o, i) {
        o.disabled = true;
        if (i === answer) o.classList.add("right");
        if (i === pick && pick !== answer) o.classList.add("wrong");
      });
      confBtns.forEach(function (x) { x.disabled = true; x.setAttribute("aria-pressed", String(x.textContent === lv)); });
      var ok = pick === answer;
      verdict.className = "verdict " + (ok ? "ok" : "no");
      verdict.textContent = ok ? "✓ 答对了" : "✗ 正确答案是 " + LETTERS[answer];
    }

    opts.forEach(function (o, i) {
      o.addEventListener("click", function () {
        if (card.classList.contains("answered")) return;
        var lv = card.getAttribute("data-conf") || "";
        if (needConf && !lv) return;
        stateOf(setId).ans[qid] = { pick: i, conf: lv };
        saveAll(all);
        render(i, lv);
        onChange();
      });
    });

    var saved = stateOf(setId).ans[qid];
    if (saved) render(saved.pick, saved.conf);

    return {
      qid: qid, answer: answer,
      group: card.getAttribute("data-group") || "",
      ref: card.getAttribute("data-ref") || ""
    };
  }

  // ---------- 自评问卷 ----------
  function setupSurvey(form, setId, onChange) {
    var st = stateOf(setId).survey;
    form.querySelectorAll("input[type=radio]").forEach(function (r) {
      var key = r.closest("fieldset").getAttribute("data-key");
      if (st[key] === r.value) r.checked = true;
      r.addEventListener("change", function () {
        if (!r.checked) return;
        stateOf(setId).survey[key] = r.value;
        saveAll(all);
        onChange();
      });
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); });
  }

  function surveyLines(setId) {
    var form = document.querySelector('form.survey[data-survey="' + setId + '"]');
    if (!form) return [];
    var st = stateOf(setId).survey;
    var parts = [];
    form.querySelectorAll("fieldset[data-key]").forEach(function (fs) {
      var k = fs.getAttribute("data-key");
      parts.push((fs.getAttribute("data-label") || k) + "：" + (st[k] || "未填"));
    });
    return parts.length ? ["自评｜" + parts.join("；")] : [];
  }

  // ---------- 汇总面板 ----------
  function setupReport(box, setId, cards, title, onReset) {
    var head = el("p", "progress");
    var score = el("div", "score-line");
    var tableWrap = el("div", "table-wrap");
    var pre = el("pre", "result");
    var actions = el("div", "actions");
    var copyBtn = el("button", "btn", "复制结果");
    var resetBtn = el("button", "btn ghost", "清空重做");
    var status = el("span", "copy-status");
    status.setAttribute("aria-live", "polite");
    copyBtn.type = resetBtn.type = "button";
    actions.appendChild(copyBtn);
    actions.appendChild(resetBtn);
    actions.appendChild(status);
    [head, score, tableWrap, pre, actions].forEach(function (n) { box.appendChild(n); });

    copyBtn.addEventListener("click", function () {
      var text = pre.textContent;
      function fallback() {
        var r = document.createRange();
        r.selectNodeContents(pre);
        var s = window.getSelection();
        s.removeAllRanges();
        s.addRange(r);
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        status.textContent = ok ? "已复制，粘贴到对话里发给老师" : "已选中文本，请按 ⌘C / Ctrl+C 复制";
      }
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () {
          status.textContent = "已复制，粘贴到对话里发给老师";
        }, fallback);
      } else fallback();
    });

    // 点两次才清空。不用 confirm()，有些查看器会直接屏蔽弹窗
    var armed = null;
    resetBtn.addEventListener("click", function () {
      if (!armed) {
        resetBtn.textContent = "再点一次确认清空";
        armed = setTimeout(function () { armed = null; resetBtn.textContent = "清空重做"; }, 4000);
        return;
      }
      clearTimeout(armed);
      onReset();
    });

    function update() {
      var ans = stateOf(setId).ans;
      var done = 0, right = 0, sure = 0, lucky = 0, groups = [], byGroup = {};
      var perQ = [];
      cards.forEach(function (c) {
        var a = ans[c.qid];
        if (!byGroup[c.group]) { byGroup[c.group] = { n: 0, ok: 0, refs: [] }; groups.push(c.group); }
        var g = byGroup[c.group];
        g.n++;
        if (!a) { perQ.push(c.qid + "—"); return; }
        done++;
        var ok = a.pick === c.answer;
        if (ok) { right++; g.ok++; }
        if (ok && a.conf === "有把握") sure++;
        else {
          // 答错或没把握答对，都算作需要精讲
          if (ok) lucky++;
          if (g.refs.indexOf(c.ref) < 0) g.refs.push(c.ref);
        }
        perQ.push(c.qid + LETTERS[a.pick] + (ok ? "✓" : "✗") + (a.conf || ""));
      });

      head.textContent = "已答 " + done + " / " + cards.length;
      score.innerHTML = "";
      if (done === cards.length) {
        score.appendChild(el("span", "score", right + " / " + cards.length));
        score.appendChild(el("span", "score-note", "有把握且答对 " + sure + " 题 · 不确定但答对 " + lucky + " 题"));
      } else {
        score.appendChild(el("span", "score-note", "全部答完后显示总分和各阶段得分。"));
      }

      tableWrap.innerHTML = "";
      if (done === cards.length) {
        var t = el("table");
        var tr = el("tr");
        ["范围", "得分", "要精讲的课（答错或没把握）"].forEach(function (h, i) {
          var th = el("th", i === 1 ? "num" : null, h);
          tr.appendChild(th);
        });
        var thead = el("thead"); thead.appendChild(tr); t.appendChild(thead);
        var tb = el("tbody");
        groups.forEach(function (gname) {
          var g = byGroup[gname];
          var row = el("tr");
          row.appendChild(el("td", null, gname));
          row.appendChild(el("td", "num", g.ok + " / " + g.n));
          row.appendChild(el("td", null, g.refs.length ? g.refs.join("、") : "—"));
          tb.appendChild(row);
        });
        t.appendChild(tb);
        tableWrap.appendChild(t);
      }

      var lines = ["【" + title + "】"].concat(surveyLines(setId));
      lines.push("得分 " + right + "/" + cards.length + "（已答 " + done + "）｜有把握且答对 " + sure + "｜不确定但答对 " + lucky);
      groups.forEach(function (gname) {
        lines.push(gname + " " + byGroup[gname].ok + "/" + byGroup[gname].n);
      });
      lines.push("逐题 " + perQ.join(" "));
      pre.textContent = lines.join("\n");
    }
    update();
    return update;
  }

  function init() {
    // 脚本能跑到这里，就撤掉「脚本没运行」的提示
    document.querySelectorAll(".js-warning").forEach(function (n) { n.remove(); });
    // 同一个 data-quiz-set 可以分成几段（如「课前回顾」和「课堂练习」），共用一份记录和一个汇总面板
    var ids = [];
    document.querySelectorAll("[data-quiz-set]").forEach(function (s) {
      var id = s.getAttribute("data-quiz-set");
      if (ids.indexOf(id) < 0) ids.push(id);
    });
    ids.forEach(function (setId) {
      var sets = Array.prototype.slice.call(document.querySelectorAll('[data-quiz-set="' + setId + '"]'));
      var form = document.querySelector('form.survey[data-survey="' + setId + '"]');
      var report = document.querySelector('.quiz-report[data-report="' + setId + '"]');
      // 记下原始标记。「清空重做」时原地恢复，因为有些查看器里 location.reload() 不生效
      var blanks = sets.map(function (s) { return s.innerHTML; });
      var blankForm = form ? form.innerHTML : "";

      function mount() {
        var update = function () {};
        var cards = [];
        sets.forEach(function (set) {
          var needConf = set.hasAttribute("data-confidence");
          set.querySelectorAll(".quiz[data-qid]").forEach(function (card) {
            cards.push(setupCard(card, setId, needConf, function () { update(); }));
          });
        });
        if (form) setupSurvey(form, setId, function () { update(); });
        if (report) {
          update = setupReport(report, setId, cards,
            report.getAttribute("data-title") || setId + " 测验结果", reset);
        }
      }
      function reset() {
        delete all[setId];
        saveAll(all);
        sets.forEach(function (s, i) { s.innerHTML = blanks[i]; });
        if (form) form.innerHTML = blankForm;
        if (report) report.innerHTML = "";
        mount();
        (form || sets[0]).scrollIntoView({ block: "start" });
      }
      mount();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
