"""L01 作业：从零实现多头因果注意力。

只改两处 TODO：attention() 和 MultiHeadCausalAttention.forward()。
不许调用 F.scaled_dot_product_attention 或 nn.MultiheadAttention，它们只在测试里用来对照。

运行：
    python3 exercises/l01_attention.py
全部 PASS 后，把终端输出贴到对话里。
"""
import math
import sys

import torch
import torch.nn as nn
import torch.nn.functional as F


def attention(q, k, v, causal=True):
    """缩放点积注意力。

    q: (B, H, N, d_k)   k: (B, H, N, d_k)   v: (B, H, N, d_v)
    返回 (B, H, N, d_v)。causal=True 时，位置 i 只能看见 j <= i。
    """
    # TODO：算分数 → 除以 √d_k → 因果掩码 → softmax → 乘 v
    raise NotImplementedError


class MultiHeadCausalAttention(nn.Module):
    """多头因果自注意力。d_v 可以和 d_k 不同（M4 就是 d_k = 256、d_v = 192）。"""

    def __init__(self, d_model, n_heads, d_k, d_v):
        super().__init__()
        self.n_heads, self.d_k, self.d_v = n_heads, d_k, d_v
        self.w_q = nn.Linear(d_model, n_heads * d_k, bias=False)
        self.w_k = nn.Linear(d_model, n_heads * d_k, bias=False)
        self.w_v = nn.Linear(d_model, n_heads * d_v, bias=False)
        self.w_o = nn.Linear(n_heads * d_v, d_model, bias=False)

    def forward(self, x):
        """x: (B, N, d_model) → (B, N, d_model)"""
        # TODO：投影 → 拆成 H 个头 (B, H, N, d) → attention() → 拼回 (B, N, H·d_v) → w_o
        raise NotImplementedError


# ---------------- 以下是测试，不用改 ----------------

def test_matches_sdpa():
    """与 PyTorch 官方实现逐元素对齐（float64），含 d_v ≠ d_k 的情形。"""
    g = torch.Generator().manual_seed(0)
    for causal in (True, False):
        q = torch.randn(2, 3, 7, 16, generator=g, dtype=torch.float64)
        k = torch.randn(2, 3, 7, 16, generator=g, dtype=torch.float64)
        v = torch.randn(2, 3, 7, 12, generator=g, dtype=torch.float64)
        ours = attention(q, k, v, causal=causal)
        ref = F.scaled_dot_product_attention(q, k, v, is_causal=causal)
        assert ours.shape == ref.shape, f"形状不对：{tuple(ours.shape)}，应为 {tuple(ref.shape)}"
        err = (ours - ref).abs().max().item()
        assert err < 1e-10, f"causal={causal} 时最大误差 {err:.2e}"


def test_large_logits_are_stable():
    """分数很大时也不能出 nan/inf：softmax 要减去每行最大值，torch.softmax 已经替你做了。"""
    q = torch.full((1, 1, 4, 8), 30.0)
    k = torch.full((1, 1, 4, 8), 30.0)
    v = torch.randn(1, 1, 4, 8)
    out = attention(q, k, v)
    assert torch.isfinite(out).all(), "输出里出现了 nan 或 inf"


def test_matches_torch_mha():
    """d_k = d_v = d_model / H 时，应与 nn.MultiheadAttention 一致。"""
    torch.manual_seed(0)
    d_model, n_heads = 32, 4
    ours = MultiHeadCausalAttention(d_model, n_heads, d_model // n_heads, d_model // n_heads).double()
    ref = nn.MultiheadAttention(d_model, n_heads, bias=False, batch_first=True).double()
    with torch.no_grad():
        ref.in_proj_weight.copy_(torch.cat([ours.w_q.weight, ours.w_k.weight, ours.w_v.weight]))
        ref.out_proj.weight.copy_(ours.w_o.weight)
    x = torch.randn(2, 9, d_model, dtype=torch.float64)
    mask = torch.ones(9, 9, dtype=torch.bool).triu(1)  # True = 不许看
    expected, _ = ref(x, x, x, attn_mask=mask, need_weights=False)
    err = (ours(x) - expected).abs().max().item()
    assert err < 1e-10, f"最大误差 {err:.2e}：先让 test_matches_sdpa 通过，再检查拆头和拼回的顺序"


def test_future_tokens_do_not_leak():
    """改动位置 t 之后的输入，位置 ≤ t 的输出必须不变。"""
    torch.manual_seed(0)
    m = MultiHeadCausalAttention(d_model=24, n_heads=3, d_k=8, d_v=6).double()
    x = torch.randn(1, 10, 24, dtype=torch.float64)
    t = 4
    x2 = x.clone()
    x2[:, t + 1:] = torch.randn(1, 10 - t - 1, 24, dtype=torch.float64)
    a, b = m(x), m(x2)
    assert a.shape == (1, 10, 24), f"形状不对：{tuple(a.shape)}"
    assert torch.allclose(a[:, : t + 1], b[:, : t + 1]), "未来的 token 影响了过去的输出"
    assert not torch.allclose(a[:, t + 1:], b[:, t + 1:]), "后面的输出应当随输入变化"


def score_std(d, n=20000, scaled=True):
    """单位方差的 q、k 做点积，返回分数的经验标准差。"""
    g = torch.Generator().manual_seed(d)
    q = torch.randn(n, d, generator=g, dtype=torch.float64)
    k = torch.randn(n, d, generator=g, dtype=torch.float64)
    s = (q * k).sum(-1)
    return (s / math.sqrt(d) if scaled else s).std().item()


if __name__ == "__main__":
    tests = [test_matches_sdpa, test_large_logits_are_stable, test_matches_torch_mha, test_future_tokens_do_not_leak]
    failed = 0
    for t in tests:
        try:
            t()
            print(f"PASS  {t.__name__}")
        except NotImplementedError:
            failed += 1
            print(f"TODO  {t.__name__}：还没实现")
        except AssertionError as e:
            failed += 1
            print(f"FAIL  {t.__name__}：{e}")
    print(f"\ntorch {torch.__version__} · {len(tests) - failed}/{len(tests)} 通过")
    print("\n顺便验证 Var(q·k) = d：")
    for d in (16, 64, 256, 1024):
        print(f"  d = {d:4d}   不缩放 std = {score_std(d, scaled=False):6.2f}   除以 √d 后 std = {score_std(d):.3f}")
    sys.exit(1 if failed else 0)
