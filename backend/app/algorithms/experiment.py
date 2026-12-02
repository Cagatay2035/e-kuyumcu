import csv
import json
import time
from pathlib import Path

import numpy as np
from sklearn.metrics import (
    precision_recall_fscore_support,
    accuracy_score,
    confusion_matrix
)

from app.algorithms.decision import (
    anomalies,
    isolation_anomalies,
    ahp,
    topsis
)


SIZES = [100, 500, 1000, 5000]
RATES = [0.05, 0.10, 0.15]
REPEATS = 5
METHODS = [
    "IQR",
    "Robust Z-Score",
    "Isolation Forest",
    "Combined OR",
    "Majority Voting"
]


def dataset(size, rate, seed):
    rng = np.random.default_rng(seed)

    abnormal_count = int(size * rate)
    normal_count = size - abnormal_count

    normal = rng.normal(7000, 140, normal_count)

    low_count = abnormal_count // 2
    high_count = abnormal_count - low_count

    low = rng.uniform(3500, 5800, low_count)
    high = rng.uniform(8500, 12000, high_count)

    prices = np.concatenate([normal, low, high])

    labels = np.concatenate([
        np.zeros(normal_count, dtype=int),
        np.ones(abnormal_count, dtype=int)
    ])

    order = rng.permutation(size)

    return prices[order], labels[order]


def evaluate(labels, predicted, elapsed):
    precision, recall, f1, _ = precision_recall_fscore_support(
        labels,
        predicted,
        average="binary",
        zero_division=0
    )

    tn, fp, fn, tp = confusion_matrix(
        labels,
        predicted,
        labels=[0, 1]
    ).ravel()

    return {
        "precision": float(precision),
        "recall": float(recall),
        "f1": float(f1),
        "accuracy": float(accuracy_score(labels, predicted)),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
        "tp": int(tp),
        "seconds": float(elapsed)
    }


def anomaly_experiments():
    rows = []

    for size in SIZES:
        for rate in RATES:
            for repeat in range(REPEATS):
                seed = 42 + repeat
                prices, labels = dataset(size, rate, seed)

                features = np.column_stack([
                    prices / 7000,
                    np.abs(prices / 7000 - 1)
                ])

                start = time.perf_counter()
                statistical = anomalies(prices)
                statistical_time = time.perf_counter() - start

                start = time.perf_counter()
                isolation = isolation_anomalies(features)
                isolation_time = time.perf_counter() - start

                iqr = np.asarray(statistical["iqr_flags"])
                robust = np.asarray(statistical["robust_flags"])
                forest = np.asarray(isolation["flags"])

                start = time.perf_counter()
                combined = iqr | robust | forest
                combined_time = (
                    statistical_time
                    + isolation_time
                    + time.perf_counter() - start
                )

                start = time.perf_counter()

                majority = (
                    iqr.astype(int)
                    + robust.astype(int)
                    + forest.astype(int)
                ) >= 2

                majority_time = (
                    statistical_time
                    + isolation_time
                    + time.perf_counter() - start
                )

                predictions = {
                    "IQR": (iqr, statistical_time),
                    "Robust Z-Score": (robust, statistical_time),
                    "Isolation Forest": (forest, isolation_time),
                    "Combined OR": (combined, combined_time),
                    "Majority Voting": (majority, majority_time)
                }

                for method, (predicted, elapsed) in predictions.items():
                    rows.append({
                        "size": size,
                        "anomaly_rate": rate,
                        "repeat": repeat + 1,
                        "seed": seed,
                        "method": method,
                        **evaluate(labels, predicted, elapsed)
                    })

            print(
                f"Completed: size={size}, "
                f"anomaly_rate={rate:.0%}",
                flush=True
            )

    return rows


def summarize(rows):
    results = []

    for method in METHODS:
        selected = [
            row for row in rows
            if row["method"] == method
        ]

        result = {"method": method}

        for metric in [
            "precision", "recall", "f1",
            "accuracy", "seconds"
        ]:
            values = [row[metric] for row in selected]

            result[metric] = float(np.mean(values))
            result[metric + "_std"] = float(np.std(values))

        for metric in ["tn", "fp", "fn", "tp"]:
            result[metric] = sum(
                row[metric] for row in selected
            )

        results.append(result)

    return results


def decision_experiments():
    alternatives = [
        [6800, 20, 1, 1],
        [6600, 80, 1, 1],
        [7000, 5, 1, 1],
        [6500, 180, 1, 1]
    ]

    scenarios = {
        "Balanced": [1, 1, 1, 1],
        "Price focused": [7, 2, 1, 1],
        "Freshness focused": [2, 7, 1, 1],
        "Trust focused": [1, 1, 7, 7]
    }

    rows = []

    for scenario, priorities in scenarios.items():
        w = np.asarray(priorities, dtype=float)
        matrix = w[:, None] / w[None, :]

        result = ahp(matrix)

        scores = topsis(
            alternatives,
            result["weights"],
            [False, False, True, True]
        )

        order = np.argsort(-np.asarray(scores))

        for rank, index in enumerate(order, 1):
            rows.append({
                "scenario": scenario,
                "alternative": f"Offer {index + 1}",
                "rank": rank,
                "score": scores[index],
                "consistency_ratio": result["consistency_ratio"],
                "weights": result["weights"]
            })

    inconsistent = [
        [1, 9, 1 / 9],
        [1 / 9, 1, 9],
        [9, 1 / 9, 1]
    ]

    return rows, ahp(inconsistent)


def write_csv(path, rows):
    with path.open(
        "w", newline="", encoding="utf-8-sig"
    ) as file:
        writer = csv.DictWriter(
            file,
            fieldnames=list(rows[0].keys())
        )
        writer.writeheader()
        writer.writerows(rows)


def run():
    output = Path("/tmp/experiment_results")
    output.mkdir(parents=True, exist_ok=True)

    rows = anomaly_experiments()
    summary = summarize(rows)
    rankings, inconsistent = decision_experiments()

    write_csv(output / "anomaly_detailed.csv", rows)
    write_csv(output / "anomaly_summary.csv", summary)
    write_csv(output / "topsis_sensitivity.csv", rankings)

    report = {
        "dataset": "Controlled synthetic data",
        "evaluation": "Same-sample unsupervised detection",
        "real_world_validation": False,
        "datasets": len(rows) // len(METHODS),
        "measurements": len(rows),
        "f1_target": 0.85,
        "results": summary,
        "inconsistent_ahp_test": inconsistent
    }

    (output / "experiment_report.json").write_text(
        json.dumps(report, indent=2),
        encoding="utf-8"
    )

    print("\n========== ANOMALY RESULTS ==========")

    for result in summary:
        print(
            f"{result['method']:20s} "
            f"Precision={result['precision']:.4f} "
            f"Recall={result['recall']:.4f} "
            f"F1={result['f1']:.4f} "
            f"Accuracy={result['accuracy']:.4f} "
            f"Time={result['seconds']:.6f}s"
        )

    print("\n========== TOPSIS RESULTS ==========")

    for row in rankings:
        if row["rank"] == 1:
            print(
                row["scenario"],
                "| Winner:", row["alternative"],
                "| Score:", round(row["score"], 4),
                "| CR:", round(row["consistency_ratio"], 6)
            )

    print("\n========== AHP CONSISTENCY ==========")
    print("Inconsistent matrix CR:", inconsistent["consistency_ratio"])
    print("Accepted:", inconsistent["consistent"])

    print("\nDatasets:", report["datasets"])
    print("Measurements:", report["measurements"])
    print("Results saved:", output)

    return report


if __name__ == "__main__":
    run()
