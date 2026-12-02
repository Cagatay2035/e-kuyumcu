import csv
from pathlib import Path

import matplotlib
matplotlib.use("Agg")

import matplotlib.pyplot as plt
import numpy as np

root = Path(__file__).resolve().parent
output = root / "figures"
output.mkdir(exist_ok=True)


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


baseline = read_csv(root / "baseline" / "anomaly_summary.csv")
validation = read_csv(root / "validation" / "anomaly_summary.csv")
topsis = read_csv(root / "validation" / "topsis_sensitivity.csv")

methods = [r["method"] for r in baseline]
labels = [
    "IQR",
    "Robust\nZ-Score",
    "Isolation\nForest",
    "Combined\nOR",
    "Majority\nVoting"
]

x = np.arange(len(methods))

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "font.size": 11,
    "axes.spines.top": False,
    "axes.spines.right": False,
    "axes.titleweight": "bold"
})


def values(rows, key, scale=1):
    return [float(r[key]) * scale for r in rows]


def save(fig, name):
    fig.tight_layout()
    fig.savefig(output / name, dpi=300, bbox_inches="tight")
    plt.close(fig)
    print(f"Created: {name}")


fig, ax = plt.subplots(figsize=(11, 6))

a = ax.bar(
    x - 0.19,
    values(baseline, "f1", 100),
    0.38,
    label="Temel deney"
)

b = ax.bar(
    x + 0.19,
    values(validation, "f1", 100),
    0.38,
    label="Zorlastirilmis deney"
)

ax.bar_label(a, fmt="%.2f", padding=3, fontsize=9)
ax.bar_label(b, fmt="%.2f", padding=3, fontsize=9)

ax.axhline(85, linestyle="--", label="F1 hedefi (%85)")
ax.set_xticks(x, labels)
ax.set_ylim(0, 110)
ax.set_ylabel("F1-score (%)")
ax.set_title("Sentetik Veri Setlerinde F1-Score Karsilastirmasi")
ax.legend(loc="lower left")
ax.grid(axis="y", alpha=0.2)

save(fig, "01_f1_score_comparison.png")


fig, ax = plt.subplots(figsize=(12, 6))

metrics = ["precision", "recall", "f1", "accuracy"]
metric_labels = ["Precision", "Recall", "F1-score", "Accuracy"]

for i, (metric, label) in enumerate(zip(metrics, metric_labels)):
    ax.bar(
        x + (i - 1.5) * 0.19,
        values(validation, metric, 100),
        0.19,
        label=label
    )

ax.set_xticks(x, labels)
ax.set_ylim(0, 110)
ax.set_ylabel("Performans (%)")
ax.set_title("Zorlastirilmis Sentetik Deney Performans Metrikleri")
ax.legend(ncol=4, loc="lower center")
ax.grid(axis="y", alpha=0.2)

save(fig, "02_validation_metrics.png")


fig, ax = plt.subplots(figsize=(11, 6))

a = ax.bar(
    x - 0.19,
    values(baseline, "seconds", 1000),
    0.38,
    label="Temel deney"
)

b = ax.bar(
    x + 0.19,
    values(validation, "seconds", 1000),
    0.38,
    label="Zorlastirilmis deney"
)

ax.set_yscale("log")
ax.bar_label(a, fmt="%.2f", padding=3, fontsize=9)
ax.bar_label(b, fmt="%.2f", padding=3, fontsize=9)
ax.set_xticks(x, labels)
ax.set_ylim(0.1, 300)
ax.set_ylabel("Ortalama sure (ms, logaritmik olcek)")
ax.set_title("Algoritmalarin Calisma Sureleri")
ax.legend()
ax.grid(axis="y", alpha=0.2)

fig.text(
    0.5, 0.01,
    "IQR ve Robust Z-Score sureleri ortak hesaplama suresidir.",
    ha="center",
    fontsize=9
)

fig.subplots_adjust(bottom=0.15)
save(fig, "03_execution_time.png")


fig, ax = plt.subplots(figsize=(11, 6))

scenarios = list(dict.fromkeys(r["scenario"] for r in topsis))
alternatives = sorted(set(r["alternative"] for r in topsis))

lookup = {
    (r["scenario"], r["alternative"]): float(r["score"])
    for r in topsis
}

positions = np.arange(len(scenarios))

for i, alternative in enumerate(alternatives):
    bars = ax.bar(
        positions + (i - 1.5) * 0.19,
        [lookup[(s, alternative)] for s in scenarios],
        0.19,
        label=alternative
    )
    ax.bar_label(bars, fmt="%.2f", padding=3, fontsize=8)

ax.set_xticks(
    positions,
    ["Dengeli", "Fiyat odakli", "Guncellik odakli", "Guven odakli"]
)

ax.set_ylim(0, 1.15)
ax.set_ylabel("TOPSIS skoru")
ax.set_title("Kriter Agirliklarina Gore TOPSIS Duyarlilik Analizi")
ax.legend(ncol=4)
ax.grid(axis="y", alpha=0.2)

save(fig, "04_topsis_sensitivity.png")

print("\nAll figures generated successfully.")
