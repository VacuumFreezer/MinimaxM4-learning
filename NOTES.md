# Notes

## 学习者偏好（2026-12-07 首次会话）
- 学习方式：读 MiniMax-M4 技术报告，遇到不熟或应用广泛的技术就深挖。
- 我的角色：导读者 + 导师。查文献教概念，配严格数学形式或代码。
- 要模拟真实课堂：课堂提问、作业。
- CLAUDE.md：目标是 LLM 基础与面试题；讲解要清楚、简洁。
- 语言：中文，术语保留英文。

## 学习者背景（2026-12-07 确认）
- 深度学习：自己训过神经网络，懂反向传播、softmax、交叉熵。不必讲这些前置。
- 数学：线性代数与概率都熟，推导可以直接上公式。
- LLM 专题：L00 的 15 题几乎都不会，从 L01 起逐课精讲，不跳课。
- 时间：每周 6–10 小时，每周 3 课。
- 方向：算法与 infra 都要，进阶课同样精讲。
- 环境：Apple M4，16 GB 内存。2026-12-09 起代码作业都在 Colab 或在线 Jupyter 上做，本机不装 Python 环境。

## 授课约定
- 课程大纲：reference/syllabus.html；共享样式：assets/course.css；进度：assets/progress.js
- 每课结构：课前回顾（间隔检索 3 题）→ 导读（读报告哪几页）→ 精讲（数学 + 代码）→ 课堂提问（页内即时反馈）→ 作业（推导 + 编码 + 口述面试题）
- 作业在对话中提交，我批改；有证据的掌握才写 learning record
- 选择题选项等长，正确答案位置轮换
- 报告全文文本提取在 scratchpad（不持久）；需要时用 pypdf 重新提取：`python3 -c "import pypdf; ..."`
- 课件文件编号按发布顺序递增，与课程编号无关：lessons/0001-baseline-quiz.html = L00。
- 测验组件 assets/quiz.js：先选把握程度再作答；作答存在 localStorage（m4course.quiz.v1）；汇总面板生成「复制结果」文本供学习者贴回对话。猜对按未掌握处理。
- 课件必须自包含：app 的文件预览会把页面转成 data: 快照，../assets/ 无法加载、localStorage 不可用、location.reload() 无效。改完 assets/ 后运行 `python3 tools/inline_assets.py` 把样式和脚本内联进 lessons/ 与 reference/ 的每个页面。
- app 的文件预览一次只显示一个文件，页面之间的链接点不开（提示「This tab shows a single file and can't follow links」）。在 app 里浏览课程用浏览器面板：启动 `.claude/launch.json` 里的 `course` 服务（`python3 -m http.server 8765`），从 http://localhost:8765/reference/syllabus.html 进入，链接都能点（2026-12-11 实测）。也可以在终端用 `open` 交给系统浏览器。测验作答按来源分别存，localhost:8765 和 file:// 的记录不互通。
- 同一课的「课前回顾」和「课堂练习」用同一个 data-quiz-set，分成两个 section，共用一个汇总面板（quiz.js 支持）。
- softmax 饱和实验组件 assets/softmax-lab.js（`<div class="softmax-lab" data-n data-dims data-default-d>`），L06 温度、L09 indexer 可复用。掩码示意图用 `.maskgrid`（course.css）。
- 编码作业放在 exercises/lNN_*.ipynb，在 Colab 里做：首个单元格写说明（先「在云端硬盘中保存一份副本」）→ import → 每个 TODO 一个单元格 → 测试定义（不用改）→ 运行测试的单元格（PASS / FAIL / TODO / ERROR 逐条打印，不用 sys.exit，单个测试报错不影响其他测试）。参考答案不进仓库。出题前在 scratchpad 的 venv 里用正确解和常见错误解各跑一遍所有代码单元格。
- 课件里的作业链接指向 Colab：`https://colab.research.google.com/github/VacuumFreezer/MinimaxM4-learning/blob/main/exercises/<文件>.ipynb`，推送到 GitHub 后才能打开（仓库是公开的）。
- 仓库根目录的 PDF（报告和论文，含学习者的批注）跟其他改动一起提交（2026-12-18 起）。仓库是公开的，批注也会公开。
- 批改时从学习者的 Google 云端硬盘读作业：Colab「在云端硬盘中保存一份副本」得到的文件名随界面语言变，英文界面是 `Copy of lNN_*.ipynb`，中文界面是 `“lNN_*.ipynb”的副本`。按标题包含 `lNN_` 搜索，下载后在 scratchpad 的 torch 环境里跳过 `google.colab` 单元格，按顺序重跑所有代码单元格。从 GitHub 链接直接打开的临时副本不会保存，我也读不到。
- 做完的作业放在云端硬盘「Colab Notebooks / MiniMax-M4 Homework」子文件夹里（2026-12-11 建，2026-12-15 改成英文名）。文件名一律用英文，和仓库里的笔记本同名：`l01_attention.ipynb`、`l02_block.ipynb`、`l03_kv_cache.ipynb`……只存学习者作答后的那份，不另存复制件，也不存未作答的版本。云端硬盘连接改不了 Colab 建的文件（改名、移动都会被拒绝，2026-12-15 实测），只能改它自己建的文件夹，所以由学习者自己改名并拖进子文件夹。
- 规模按 Colab 免费档设计：默认 CPU 运行时能跑完；需要 GPU 的作业写明「运行时 → 更改运行时类型 → T4 GPU」。
- 术语表 reference/glossary.html：每课新出现的符号和术语都补进去，课件用词与之一致。
- 公式一律写成 TeX：行内 `<tex-math>d_k</tex-math>`，独立行 `<tex-math display>…</tex-math>`（`& < >` 按 HTML 转义）。不要再用 `<sub>`/`<sup>` 手拼公式。改完运行 `node tools/render_math.mjs`（预渲染成 KaTeX，并生成裁剪过字体的 assets/katex.css），再运行 `python3 tools/inline_assets.py`。第一次需要 `npm --prefix tools install`。
- 公式里不要用 \mathfrak、\mathscr、\mathsf、\texttt（字体没内嵌，脚本会报错）；指示函数写 `\mathbf{1}`；中文放在公式外，必要时用 `\text{…}`。
- app 的文件预览打不开超过 512 KiB 的本地文件。inline_assets.py 会对超过 480 KB 的页面报警；L01 约 400 KB，公式多的课注意体积，必要时拆课。
- UI 标签（按钮上的「除以 √d」等）保持纯文本，和组件里的文字一致。

## 答疑笔记（notebook/）
- 每课一页 `notebook/lNN.html`，课号命名（l01 = L01），和课件的发布编号无关。
- 内容来源：主 session 和答疑 session（M4 课程答疑）里学习者问过的问题。一课学完、或学习者要求时，由主 session 读答疑 session 的记录整理进来；答疑 session 不改仓库。
- 每条 `<article class="note" id="qN">`：`.note-head`（编号、课件小节、日期）→ `h2.note-q`（学习者的问题，只做最小改写）→ `.note-a`（`.box.key` 结论 → 推导 → 可选 `.box.warn` 易错）→ `details.reveal` 检查题（答案折叠）。页首 `.note-summary` 每条一句话要点。
- 精炼的标准：保留结论、推导和数字，删掉对话里的寒暄和重复；符号跟术语表一致；作业里暴露的错误可以写进「易错」，但不写参考解。
- 复习模式由 assets/notebook.js 提供：隐藏要点速览和所有 `.note-a`，只留问题和检查题。
- 新建页面后，在课件的「随时提问」框和页脚、大纲对应课的条目、README 里加链接。
