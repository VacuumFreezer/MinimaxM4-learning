# MinimaxM4-learning

以《MiniMax-M4 技术报告》为主线，自学大语言模型的基础知识和面试题。算法和 infra 两方面都讲。

## 从这里开始

- [课程大纲](reference/syllabus.html)：15 个单元、37 课（L00–L36），每课对应报告的章节
- [L00 摸底测验与报告全景](lessons/0001-baseline-quiz.html)
- [L01 缩放点积注意力与因果掩码](lessons/0002-scaled-dot-product-attention.html) · [术语表](reference/glossary.html)
- [学习目标](MISSION.md) · [参考资料](RESOURCES.md) · [学习记录](learning-records/)

GitHub 不会渲染 HTML 页面。请先把仓库克隆到本地，再用浏览器打开：

```bash
open reference/syllabus.html
```

## 目录

| 路径 | 内容 |
|---|---|
| `lessons/` | 课件，每课一个 HTML 文件，编号是发布顺序（0001 = L00） |
| `reference/` | 大纲、术语表等速查文档 |
| `exercises/` | 编码作业：骨架、TODO 和自带测试，`python3 exercises/l01_attention.py` 直接运行 |
| `assets/` | 共享样式和测验组件，所有页面共用的唯一源文件 |
| `tools/inline_assets.py` | 把 `assets/` 里的样式和脚本嵌进每个页面 |
| `learning-records/` | 学习进度和关键结论 |
| `MISSION.md` / `NOTES.md` / `RESOURCES.md` | 学习目标、授课约定、参考资料 |

## 报告原文

报告 PDF 在仓库根目录：[MiniMax_M4_Technical_Report.pdf](MiniMax_M4_Technical_Report.pdf)（15 MB）。课件里指向报告页码的链接都指向这个文件。

## 修改共享组件或公式后

页面已经内嵌了样式、脚本和公式字体，所以在 app 预览这种读不到相对路径的环境里也能正常显示。公式用 KaTeX 预渲染，打开页面时不需要联网或运行脚本。

改完公式（`<tex-math>` 标签）或 `assets/` 后，运行下面的命令，把改动同步到所有页面。第一次运行前先装 KaTeX：

```bash
npm --prefix tools install
```

```bash
node tools/render_math.mjs && python3 tools/inline_assets.py
```
