"""Draw the post figures from the span dump read out of Sentry's API (spans3.json).

Usage: python figures.py ../spans3.json OUTDIR
Row layout (sentry-read3.js): [release, trace, ts, op, desc, ms, in, out, tool_input, code, cost, status, id]
"""
import json
import sys
from collections import OrderedDict
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

SRC = Path(sys.argv[1])
OUT = Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)

INK, INK2, GRID = "#191919", "#666666", "#e6e6e6"
BLUE, ORANGE, AQUA, VIOLET = "#257de0", "#f47230", "#00b894", "#6a4ce2"
GOOD, CRIT, WARN = "#0aac23", "#dc3c3d", "#fbb315"
SOURCE = "Drawn from the spans Sentry stored for this project, read through the Sentry API on 2026-12-23."

plt.rcParams.update({"font.family": "Helvetica", "font.size": 13, "text.color": INK, "axes.labelcolor": INK2,
                     "xtick.color": INK2, "ytick.color": INK2, "axes.edgecolor": GRID, "figure.dpi": 100})

rows = json.load(open(SRC))["result"]["rows"]
traces = OrderedDict()
for r in sorted(rows, key=lambda x: x[2]):
    traces.setdefault(r[1], []).append(r)


def ordered(trace_id):
    """Child spans in call order. Timestamps have 1 s resolution, so ties put the tool first:
    a tool runs right after the chat call that asked for it, then the next chat call starts."""
    spans = traces[trace_id]
    agent = next(s for s in spans if s[3] == "invoke_agent")
    kids = [s for s in spans if s[3] != "invoke_agent"]
    kids.sort(key=lambda s: (s[2], 0 if s[3] == "execute_tool" else 1))
    # the very first chat call always comes first
    first = next(s for s in kids if s[3] == "chat")
    kids.remove(first)
    return agent, [first] + kids


def tool_label(s):
    name = s[4].replace("execute_tool ", "")
    arg = s[8] if s[8] and s[8] != "{}" else ""
    if s[9] == "ERR":
        return f"{name} {arg}  REFUSED by guard"
    if s[9]:
        sent, checks = s[9].split("/")
        return f"{name} {arg}  sent {sent}, checks found {checks}"
    return f"{name}()"


def waterfall(ax, trace_id, title, xmax=None):
    agent, kids = ordered(trace_id)
    t = 0.0
    bars = []
    for s in kids:
        d = s[5] / 1000
        bars.append((s, t, d))
        t += d
    n = len(bars) + 1
    ax.barh(n - 1, agent[5] / 1000, left=0, height=0.62, color="#d9d9d9")
    ax.text(0.3, n - 1, f"invoke_agent ack_triage   {agent[5] / 1000:.1f} s", va="center", fontsize=12, color=INK)
    span_x = xmax or agent[5] / 1000
    for i, (s, x0, d) in enumerate(bars):
        y = n - 2 - i
        if s[3] == "chat":
            ax.barh(y, d, left=x0, height=0.62, color=BLUE)
            lab = f"chat qwen2.5:3b   {s[6]:,} in / {s[7]:,} out   {d:.1f} s"
            col = INK
        else:
            bad = s[9] == "ERR" or (s[9] and s[9].split("/")[0] in ("AA",) and s[9].split("/")[1] == "AE")
            c = CRIT if bad else (GOOD if s[9] else INK2)
            ax.barh(y, max(d, span_x * 0.006), left=x0, height=0.62, color=c)
            lab = f"execute_tool {tool_label(s)}   {s[5]} ms"
            col = CRIT if bad else INK
        tx = x0 + max(d, span_x * 0.006) + span_x * 0.008
        ha = "left"
        if tx > span_x * 0.62:
            tx, ha = x0 - span_x * 0.008, "right"
        ax.text(tx, y, lab, va="center", ha=ha, fontsize=11.5, color=col)
    ax.set_ylim(-0.7, n - 0.3)
    ax.set_yticks([])
    ax.set_xlim(0, span_x * 1.01)
    ax.set_title(title, loc="left", fontsize=15, fontweight="bold", color=INK, pad=8)
    ax.grid(axis="x", color=GRID, lw=0.8)
    ax.set_axisbelow(True)
    for sp in ("top", "right", "left"):
        ax.spines[sp].set_visible(False)


def footer(fig, extra=""):
    fig.text(0.012, 0.012, SOURCE + (" " + extra if extra else ""), fontsize=10.5, color=INK2)


def trace_of(prefix):
    return next(t for t in traces if t.startswith(prefix))


# 1. v1 vs v2 trace waterfalls on one time axis
V1, V2 = trace_of("c86b9e54"), trace_of("ea7c8681")
fig, axes = plt.subplots(2, 1, figsize=(16, 7.6), gridspec_kw={"height_ratios": [6, 6]})
xmax = traces[V1][0][5] / 1000
xmax = max(s[5] for s in traces[V1]) / 1000
waterfall(axes[0], V1, f"v1, trace {V1[:8]}: get_state, then build_ack AA while the checks found AE", xmax)
waterfall(axes[1], V2, f"v2, trace {V2[:8]}: get_faults, then build_ack AE", xmax)
axes[1].set_xlabel("seconds since the agent span started (same scale for both runs)")
footer(fig, "Bars are laid end to end in call order; each length is the span duration.")
fig.tight_layout(rect=(0, 0.03, 1, 1))
fig.savefig(OUT / "fig-v1-v2-trace.png", facecolor="white")
plt.close(fig)

# 2. input tokens per model call
fig, ax = plt.subplots(figsize=(16, 7))
groups = [("v1", BLUE, "v1 (5 runs): whole desk state in every tool result"),
          ("v2", ORANGE, "v2 (4 runs): slim tool results")]
for rel, col, lab in groups:
    first = True
    for t, spans in traces.items():
        if spans[0][0] != rel:
            continue
        _, kids = ordered(t)
        ins = [s[6] for s in kids if s[3] == "chat"]
        ax.plot(range(1, len(ins) + 1), ins, color=col, lw=2, marker="o", ms=8, alpha=0.9,
                label=lab if first else None, markeredgecolor="white", markeredgewidth=1.5)
        first = False
LOOP = trace_of("9a886b0d")
_, kids = ordered(LOOP)
ins = [s[6] for s in kids if s[3] == "chat"]
ax.plot(range(1, len(ins) + 1), ins, color=VIOLET, lw=2, marker="o", ms=8, markeredgecolor="white",
        markeredgewidth=1.5, label=f"v3 loop run {LOOP[:8]}: 6 refused build_ack calls")
ax.annotate("about 2,080", (3, 2074), (3.08, 2050), fontsize=12, color=INK)
ax.annotate("585", (3, 585), (3.08, 560), fontsize=12, color=INK)
ax.annotate("1,639 on call 8, no ACK sent", (8, 1639), (6.6, 1720), fontsize=12, color=INK)
ax.set_xlabel("model call number inside one run")
ax.set_ylabel("input tokens (gen_ai.usage.input_tokens)")
ax.set_xticks(range(1, 9))
ax.set_ylim(0, 2500)
ax.grid(color=GRID, lw=0.8)
ax.set_axisbelow(True)
for sp in ("top", "right"):
    ax.spines[sp].set_visible(False)
ax.legend(loc="upper left", frameon=False, fontsize=12.5)
ax.set_title("Input tokens per model call, every traced run of v1, v2 and the v3 loop", loc="left",
             fontsize=15, fontweight="bold", pad=10)
footer(fig)
fig.tight_layout(rect=(0, 0.03, 1, 1))
fig.savefig(OUT / "fig-tokens-per-call.png", facecolor="white")
plt.close(fig)

# 3. the v3 loop waterfall
fig, ax = plt.subplots(figsize=(16, 7.4))
waterfall(ax, LOOP, f"v3, trace {LOOP[:8]}: the guard refused build_ack AA six times; the run hit the 8-call cap with no ACK")
ax.set_xlabel("seconds since the agent span started")
footer(fig, "Refused calls are spans with status error.")
fig.tight_layout(rect=(0, 0.03, 1, 1))
fig.savefig(OUT / "fig-v3-loop.png", facecolor="white")
plt.close(fig)

# 4. every run: input tokens and the ACK it sent
fig, ax = plt.subplots(figsize=(16, 6))
ylevels = {"v1": 3, "v2": 2, "v3": 1, "v4": 0}
style = {"AA": (CRIT, "X", "AA: wrong, message has an error"), "AE": (GOOD, "o", "AE: right"),
         "AR": (WARN, "s", "AR: reject, stricter than needed"), "none": (INK2, "v", "no ACK sent")}
seen = set()
idx = {}
for t, spans in traces.items():
    rel = spans[0][0]
    k = idx[rel] = idx.get(rel, -1) + 1
    nrel = sum(1 for x in traces.values() if x[0][0] == rel)
    tin = sum(s[6] or 0 for s in spans if s[3] == "chat")
    codes = [s[9].split("/")[0] for s in spans if s[3] == "execute_tool" and s[9] and s[9] != "ERR"]
    ack = codes[-1] if codes else "none"
    col, mk, lab = style[ack]
    ax.scatter(tin, ylevels[rel] + (k - (nrel - 1) / 2) * 0.16, s=190, color=col, marker=mk, edgecolor="white", linewidth=1.5, zorder=3,
               label=None if ack in seen else lab)
    seen.add(ack)
ax.set_yticks(list(ylevels.values()), [f"{k}  ({sum(1 for s in traces.values() if s[0][0] == k)} runs)" for k in ylevels])
ax.set_xlabel("input tokens for the whole run (sum over its chat spans)")
ax.set_xlim(0, 10500)
ax.set_ylim(-0.6, 3.6)
ax.grid(axis="x", color=GRID, lw=0.8)
ax.set_axisbelow(True)
for sp in ("top", "right", "left"):
    ax.spines[sp].set_visible(False)
ax.legend(loc="lower right", frameon=False, fontsize=12.5)
ax.set_title("All 14 traced runs: the ACK each one sent, and what it cost in input tokens", loc="left",
             fontsize=15, fontweight="bold", pad=10)
footer(fig)
fig.tight_layout(rect=(0, 0.04, 1, 1))
fig.savefig(OUT / "fig-all-runs.png", facecolor="white")
plt.close(fig)
print("ok", sorted(p.name for p in OUT.glob("fig-*.png")))
