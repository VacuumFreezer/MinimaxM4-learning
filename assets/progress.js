// 课程进度组件：给 <details class="lesson" data-id="L01"> 内的 .done-toggle 复选框记录完成状态。
// 进度只存在本机浏览器（localStorage），读写失败时页面照常显示。
(function () {
  var KEY = "m4course.progress.v1";

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; }
  }
  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 隐私模式等情况下忽略 */ }
  }

  function init() {
    var state = load();
    var lessons = document.querySelectorAll("details.lesson[data-id]");
    lessons.forEach(function (el) {
      var id = el.getAttribute("data-id");
      var box = el.querySelector(".done-toggle input");
      if (state[id]) el.classList.add("done");
      if (!box) return;
      box.checked = !!state[id];
      box.addEventListener("change", function () {
        state[id] = box.checked;
        el.classList.toggle("done", box.checked);
        save(state);
        renderCount();
      });
    });

    function renderCount() {
      var out = document.querySelector("[data-progress-count]");
      if (!out) return;
      var done = 0;
      lessons.forEach(function (el) { if (state[el.getAttribute("data-id")]) done++; });
      out.textContent = done + " / " + lessons.length;
    }
    renderCount();

    // 打印时展开全部课程条目
    window.addEventListener("beforeprint", function () {
      document.querySelectorAll("details").forEach(function (d) { d.setAttribute("open", ""); });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
