// 答疑笔记的复习模式（notebook/*.html）。
// 打开后隐藏要点速览和每条笔记的回答，只留问题和检查题：先凭记忆作答，再逐条点「显示回答」核对。
// 脚本没运行时，页面照常显示全部内容。
(function () {
  function init() {
    var notes = document.querySelectorAll(".note");
    if (!notes.length) return;

    notes.forEach(function (note) {
      var show = document.createElement("button");
      show.type = "button";
      show.className = "btn ghost note-show no-print";
      show.textContent = "显示回答";
      show.addEventListener("click", function () { note.classList.add("shown"); });
      note.querySelector(".note-q").insertAdjacentElement("afterend", show);
    });

    var bar = document.createElement("div");
    bar.className = "note-bar no-print";
    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "btn ghost";
    var hint = document.createElement("span");
    bar.append(toggle, hint);

    function render(on) {
      document.body.classList.toggle("review", on);
      notes.forEach(function (n) { n.classList.remove("shown"); });
      toggle.setAttribute("aria-pressed", String(on));
      toggle.textContent = on ? "退出复习模式" : "复习模式";
      hint.textContent = on
        ? "回答已隐藏。先自己答，再点「显示回答」核对。"
        : "隐藏所有回答，只看问题，用来自测。";
    }
    toggle.addEventListener("click", function () {
      render(!document.body.classList.contains("review"));
    });
    render(false);

    var anchor = document.querySelector(".note-summary") || notes[0];
    anchor.parentNode.insertBefore(bar, anchor);

    // 打印时展开检查题的答案
    window.addEventListener("beforeprint", function () {
      document.querySelectorAll("details").forEach(function (d) { d.open = true; });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
