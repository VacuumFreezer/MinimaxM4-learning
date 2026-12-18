# LLM（以 MiniMax-M4 报告为主线）Resources

> 核实状态（2026-12-07）：标「✓已核实」的条目联网确认存在；链接后标「✓」的 arXiv 条目已通过 arXiv API 核对标题。其余条目备课时再核对。

## Knowledge

### 主文本
- [MiniMax-M4 技术报告（本地 PDF）](./MiniMax_M4_Technical_Report.pdf)
  MiniMax-M4: Scaling Model Intelligence Under Compute Constraints（2026-12，78 页）。所有课程的锚点。

### 通用课程与书
- [Stanford CS336: Language Modeling from Scratch](https://stanford-cs336.github.io/)
  从零实现 LM 的作业体系。Use for：U1 Transformer、U5 MoE、U8 分布式、U10 数据。
- [How to Scale Your Model（Google DeepMind）](https://jax-ml.github.io/scaling-book/)
  Roofline、并行、推理的系统化讲解。Use for：U3 硬件视角、U6 推理、U8 分布式。
- [The Ultra-Scale Playbook（Hugging Face）](https://huggingface.co/spaces/nanotron/ultrascale-playbook)
  DP/TP/PP/CP/EP 的工程实践与图解。Use for：U8 分布式。
- [科学空间（苏剑林）](https://kexue.fm/archives/8265)
  RoPE 原作者的中文推导；报告引用的 VO-RoPE 也出自其博客。Use for：U2 位置编码。
- [OpenAI Spinning Up](https://spinningup.openai.com/)
  策略梯度入门推导。Use for：L27。

### U1 Transformer 基础
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) ✓ — 注意力原始定义。§3.2 在 PDF p.3–5；√d 的方差论证在 §3.2.1 脚注。L01。
- [Tensor Programs V (μP)](https://arxiv.org/abs/2203.03466) ✓ — Def. 4.1：注意力改用 1/d 缩放（训练后 q、k 相关）。L01 进阶。
- [The Annotated Transformer](https://nlp.seas.harvard.edu/annotated-transformer/) ✓已核实 — 逐行代码注释版 Transformer。L01–L02。
- [PyTorch scaled_dot_product_attention 文档](https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention.html) ✓已核实 — 官方实现与参考代码，L01 作业的对照基准。
- [RMSNorm](https://arxiv.org/abs/1910.07467) / [GLU Variants (SwiGLU)](https://arxiv.org/abs/2002.05202) ✓ — L02。
- [MQA: Fast Transformer Decoding](https://arxiv.org/abs/1911.02150) ✓（报告直接引用）/ [GQA](https://arxiv.org/abs/2305.13245) ✓ / [DeepSeek-V2 (MLA)](https://arxiv.org/abs/2405.04434) ✓ — L03–L04。
  Shazeer 2019 已核对（2026-12-11，arXiv HTML 版）：§2.4.1 增量 MHA 的访存/算术比 Θ(n/d + 1/b)，§3.1 MQA 为 Θ(1/d + n/(dh) + 1/b)；Table 2 decoder 每 token 46 → 3.8 μs（TPUv2，batch 1024）；Table 1 beam-4 BLEU 28.4 → 28.5。
  GQA 已核对（2026-12-15，arXiv HTML v3）：query 头分成若干组，每组共用一个 KV 头；论文的「GQA-G」中 G 是组数（= KV 头数），与 M4 报告的 G = H_q/H_kv 不同。MHA 检查点转换：组内 K、V 投影取平均 > 取第一个头 > 随机初始化（Fig.4），再用原预训练量 5% 继续训练（α = 0.05）。Table 1（T5-XXL，每样本时间 / 平均分）：MHA 1.51 s / 47.2，GQA-8 0.28 s / 47.1，MQA 0.24 s / 46.6。原文说 MQA「can lead to quality degradation and training instability」。
  DeepSeek-V2 已核对（2026-12-15，PDF 全文）：§2.1.2 Eq.9–11 低秩 KV 联合压缩，d_c = 512；吸收见 §2.1.2 与附录 C（p.31）；§2.1.3 解耦 RoPE 的原因是 RoPE 矩阵夹在 W_Q 与 W_UK 之间；每 token 每层缓存 d_c + d_h^R = 576 个元素，Table 1 称相当于 2.25 组的 GQA；§3.1.2：60 层、128 头、d_h = 128、d_h^R = 64。附录 D.1 Table 8（7B 稠密，1.33T token）MMLU：MHA 45.2 / GQA-8 41.2 / MQA 37.9；D.2 Table 9：MLA 在 16B、250B 两种 MoE 上 8 组对比 7 组高于 MHA，KV cache 为 MHA 的 14% 与 4%。
- [Llama 3](https://arxiv.org/abs/2407.21783) Table 3 ✓（2026-12-11 核对）— 8B/70B/405B 都是 8 个 KV 头，query 头 32/64/128（2026-12-15 复核）；§3.2 说用 GQA 是为了提速、减小 KV cache。L03 的算例。LLaMA Table 2（6.7B：4096 维、32 头、32 层）同日核对。

### U2 位置编码与长上下文
- [RoFormer (RoPE)](https://arxiv.org/abs/2104.09864) ✓ — L05。
  RoFormer 已核对（2026-12-18，arXiv HTML v5）：§3.2.1 Eq.12–13 二维复数形式；§3.2.2 Eq.14–16 分块对角 R，θ_i = 10000^{-2(i-1)/d}（i 从 1 数），R_m^T R_n = R_{n-m}；§3.4.2 Eq.34 逐元素实现（交错配对）；§3.4.3 Eq.35–37 用 Abel 变换给出内积的上界，衰减的是 (1/(d/2))Σ|S_j|（Figure 2）。
- [苏剑林：Transformer 升级之路 2（RoPE）](https://kexue.fm/archives/8265) ✓（2026-12-18 核对）— 复数推导与 Eq.34 相同的实现；θ_i = 10000^{-2i/d}（从 0 数）；远程衰减用 d = 128 画上界；θ 设为可训练后基本不变。L05 主读。
- [苏剑林：Transformer 升级之路 19（VO-RoPE）](https://kexue.fm/archives/10862) ✓（2026-12-18 核对，报告 p.5 引用）— o_i = R_i^T Σ a_ij R_j v_j = Σ a_ij R_{j-i} v_j；约 1B 类 Llama 模型的 loss：QK-RoPE 2.712，QKVO-RoPE 2.719，VO-RoPE 2.770，NoPE 2.795。L05。
- [ALiBi](https://arxiv.org/abs/2108.12409) ✓（2026-12-18 核对，arXiv HTML v2）— §3：分数加 m·[-(i-1), …, -1, 0]，n 个头的斜率是首项、公比都为 2^{-8/n} 的几何数列，不学习；摘要：1.3B 模型 1024 训练外推到 2048，困惑度与 2048 训练的正弦编码相同，快 11%、省 11% 内存；§2.2：RoPE 在 L = 512 时多出 200 个 token 内仍改善，比正弦慢；RoPE 不往 value 加位置，作者猜测有利于外推。L05 面试题。
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762) §3.5 ✓（2026-12-18 核对）— 正弦编码 PE(pos,2i) = sin(pos/10000^{2i/d_model})，学习的位置向量效果几乎相同（Table 3 (E)）。L05。
- Hugging Face Llama 实现 ✓（2026-12-18 核对 main 分支）：[`modeling_llama.py`](https://github.com/huggingface/transformers/blob/main/src/transformers/models/llama/modeling_llama.py) 的 `rotate_half` 是 cat(-x2, x1)，cos、sin 由 cat(freqs, freqs) 得到；[`convert_llama_weights_to_hf.py`](https://github.com/huggingface/transformers/blob/main/src/transformers/models/llama/convert_llama_weights_to_hf.py) 对 q_proj、k_proj 做 `permute`（注释 permute for sliced rotary）。L05。
- Llama 3 §3.2 ✓（2026-12-18 核对）：RoPE base 提到 500,000，Table 3 写 RoPE θ = 500,000。L05。
- [Position Interpolation](https://arxiv.org/abs/2306.15595) ✓ / [YaRN](https://arxiv.org/abs/2309.00071)（报告引用）— L06。

### U3 硬件视角
- [Making Deep Learning Go Brrrr（Horace He）](https://horace.io/brrr_intro.html) — compute/memory/overhead 三分法。L07。
- [NVIDIA PTX ISA](https://docs.nvidia.com/cuda/parallel-thread-execution/index.html) ✓（2026-12-17 核对，ISA 9.5）— MMA 指令形状。§9.7.16.1：mma 算 D = A*B + C，A 是 M×K、B 是 K×N；BF16 支持 m16n8k8、m16n8k16，需 sm_80。§9.7.17.2：wgmma 的 M 固定 64，N 取 8–256（步长 8），BF16/F16 的 K = 16，需 sm_90a。L04 MMA 与 tile。
- [FlashAttention](https://arxiv.org/abs/2205.14135) ✓ / [FlashAttention-2](https://arxiv.org/abs/2307.08691) / [Online normalizer for softmax](https://arxiv.org/abs/1805.02867) — L08。

### U4 稀疏注意力
- [MiniMax Sparse Attention (MSA), arXiv 2606.13392](https://arxiv.org/abs/2606.13392) ✓已核实 — MSA2 的前身，两分支设计、KL 训练 indexer。L09–L10。
- [Native Sparse Attention (NSA)](https://arxiv.org/abs/2502.11089) / [MoBA](https://arxiv.org/abs/2502.13189) — block top-k 稀疏注意力谱系。L09。
- [DeepSeek-V4 解读（Hugging Face Blog）](https://huggingface.co/blog/deepseekv4) ✓已核实 — CSA/压缩 indexer，报告多次对比。L09–L10。

### U5 MoE
- [Switch Transformer](https://arxiv.org/abs/2101.03961) ✓ / [DeepSeekMoE](https://arxiv.org/abs/2401.06066) — L12。
- [Auxiliary-Loss-Free Load Balancing](https://arxiv.org/abs/2408.15664) ✓（报告 Eq.9 引用）/ [Expert Choice Routing](https://arxiv.org/abs/2202.09368) — L13。
- [DeepSeek-V3](https://arxiv.org/abs/2412.19437) — EPLB、MTP。L14、L16。

### U6 推理系统
- [vLLM / PagedAttention](https://arxiv.org/abs/2309.06180) / [DistServe（PD 分离）](https://arxiv.org/abs/2401.09670) — L15。
- [Speculative Decoding (Leviathan et al.)](https://arxiv.org/abs/2211.17192) ✓ / [Speculative Sampling (Chen et al.)](https://arxiv.org/abs/2302.01318) ✓ — L16。

### U7 优化器与数值
- [AdamW](https://arxiv.org/abs/1711.05101) ✓ — L17。
- [Muon（Keller Jordan 博客）](https://kellerjordan.github.io/posts/muon/) / [Muon is Scalable (Moonlight)](https://arxiv.org/abs/2502.16982)（报告的 0.2√max(m,n) 缩放出处）— L18。
- [The Polar Express, arXiv 2505.16932](https://arxiv.org/abs/2505.16932) ✓已核实 — 报告 Fig.5 的对比基线。L18。
- [MiniCPM (WSD 调度)](https://arxiv.org/abs/2404.06395) / [QK-Norm](https://arxiv.org/abs/2010.04245) — L19。
- [Mixed Precision Training](https://arxiv.org/abs/1710.03740) / [FP8 Formats](https://arxiv.org/abs/2209.05433) ✓ — L20。

### U8 分布式训练
- [Megatron-LM](https://arxiv.org/abs/1909.08053) ✓ / [Efficient Large-Scale Training (interleaved 1F1B)](https://arxiv.org/abs/2104.04473) ✓ / [Selective Recomputation](https://arxiv.org/abs/2205.05198) / [ZeRO](https://arxiv.org/abs/1910.02054) ✓ — L21–L22。
- [The Llama 3 Herd of Models](https://arxiv.org/abs/2407.21783) — 大规模训练故障统计。L23。

### U9 多模态
- [ViT](https://arxiv.org/abs/2010.11929) / [Qwen2-VL（动态分辨率、M-RoPE）](https://arxiv.org/abs/2409.12191) / [CoCa](https://arxiv.org/abs/2205.01917) — L24。

### U10 数据与训练阶段
- [Deduplicating Training Data](https://arxiv.org/abs/2107.06499) / [BPE (Sennrich et al.)](https://arxiv.org/abs/1508.07909) ✓ — L25。
- [InstructGPT](https://arxiv.org/abs/2203.02155)（报告 SFT 引用）— L26。

### U11 强化学习
- [PPO](https://arxiv.org/abs/1707.06347) ✓ / [DeepSeekMath (GRPO)](https://arxiv.org/abs/2402.03300) ✓ / [DAPO](https://arxiv.org/abs/2503.14476) — L28。
- [MiniMax-M1 (CISPO), arXiv 2506.13585](https://arxiv.org/abs/2506.13585) ✓已核实 — L29。
- [Reward Hacking in RL（Lilian Weng）](https://lilianweng.github.io/posts/2024-11-28-reward-hacking/) — L30。
- [SWE-bench](https://arxiv.org/abs/2310.06770) — F2P/P2P 任务构造的源头。L31。
- [DPO](https://arxiv.org/abs/2305.18290) — 报告外高频面试题。X1。

### U12 蒸馏
- [On-Policy Distillation（Thinking Machines）](https://thinkingmachines.ai/blog/on-policy-distillation/) ✓已核实 — 采样 token 反向 KL 的直观讲解。L32。
- [GKD: On-Policy Distillation of LMs](https://arxiv.org/abs/2306.13649) ✓（报告引用 Agarwal et al. 2024）— L32。
- [MOPD: Multi-Teacher On-Policy Distillation](https://huggingface.co/papers/2606.30406) ✓已核实 — L33。

### U13–U14 RL 系统与评测
- [HybridFlow / verl](https://arxiv.org/abs/2409.19256) — RL 训练框架设计。L34。
- [Codex (pass@k 无偏估计)](https://arxiv.org/abs/2107.03374) ✓ / [Chatbot Arena](https://arxiv.org/abs/2403.04132) — L35。

## Wisdom (Communities)
- [知乎](https://www.zhihu.com/)（搜索「大模型」「MiniMax-M4」）
  中文从业者对技术报告的解读与讨论。Use for：读完一课后对照他人理解。
- [牛客网面经](https://www.nowcoder.com/)
  国内大模型岗位真实面经。Use for：L36 模拟面试前收集题目。
- [r/LocalLLaMA](https://www.reddit.com/r/LocalLLaMA/)
  开源模型部署与推理讨论。Use for：U6 推理系统的实践问题。
- [EleutherAI Discord](https://www.eleuther.ai/)
  研究向讨论。Use for：深入问题（稀疏注意力、优化器）。

## Gaps
- MSA2 论文（Lai et al., 2026b）未检索到公开版本，目前只能以 M4 报告 §2.1、§3.1 为准。
- MFlashKV 配套论文、DSpark、UltraEP 未检索到公开版本。
- DeepSeek-V4 技术报告原文未直接核实，暂用 HF Blog 代替。
