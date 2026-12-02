import json
import numpy as np

from app.algorithms import experiment


def challenging_dataset(size, rate, seed):
    rng = np.random.default_rng(seed + 10000)

    abnormal_count = int(size * rate)
    normal_count = size - abnormal_count

    normal = rng.normal(7000, 210, normal_count)

    low_count = abnormal_count // 2
    high_count = abnormal_count - low_count

    low = rng.uniform(5400, 6300, low_count)
    high = rng.uniform(7700, 8600, high_count)

    prices = np.concatenate([normal, low, high])

    labels = np.concatenate([
        np.zeros(normal_count, dtype=int),
        np.ones(abnormal_count, dtype=int)
    ])

    order = rng.permutation(size)

    return prices[order], labels[order]


experiment.dataset = challenging_dataset

report = experiment.run()

print("\n========== VALIDATION ==========")
print("Independent synthetic seeds: 10042-10046")
print("Normal price standard deviation: 210 TRY")
print("Anomalies closer to normal distribution")
