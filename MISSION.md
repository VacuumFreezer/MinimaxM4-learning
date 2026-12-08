# Mission: 借 MiniMax-M4 技术报告系统掌握 LLM 原理与面试知识

## Why
以一篇前沿技术报告（MiniMax-M4，2026-12，78 页）为主线，把零散的大模型知识串成体系，目标是在大模型相关岗位面试中能讲清原理、手推公式、手写核心代码。

## Success looks like
- 能逐节复述 M4 报告，并说清每个设计决策的动机与权衡（为什么是 MQA 128:1、为什么用 Muon、为什么先分领域 RL 再 MOPD）
- 能手推核心公式：注意力的 √d 缩放、RoPE 相对位置性质、online softmax、KV cache 显存账本、MoE 参数量、PPO/GRPO/CISPO 梯度、反向 KL 蒸馏
- 能用 PyTorch 从零实现：多头/GQA 注意力、RoPE、top-k MoE、Newton–Schulz 正交化、投机采样、GRPO/CISPO loss、pass@k
- 能在模拟面试中用 2 分钟清楚回答常见 LLM 面试题

## Constraints
- 中文讲解，术语保留英文
- 每课必须配严格的数学形式或代码，并有课堂提问和作业
- 每周 6–10 小时，按大纲默认节奏每周 3 课，约 13 周
- 目标岗位算法与 infra 两边都要：进阶课（◆）同样精讲
- 起点：深度学习与数学基础扎实，LLM 专题基本为零（见 learning-records/0001）

## Out of scope
- 报告 §6.6 的 3D 建模、游戏、视频案例细节（自读即可）
- 芯片级 kernel 工程实现（功耗感知调度、persistent megakernel），只讲直觉
