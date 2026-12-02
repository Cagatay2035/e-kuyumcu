import numpy as np


def theoretical_value(weight, carat, reference, purity=None):
    if weight <= 0 or not 0 < carat <= 24 or reference <= 0:
        raise ValueError('Invalid gold specifications')

    if purity is None:
        purity = carat / 24

    if not 0 < purity <= 1:
        raise ValueError('Invalid gold purity')

    return weight * purity * reference


def anomalies(prices):
    x = np.asarray(prices, dtype=float)
    if not np.all(np.isfinite(x)) or np.any(x <= 0):
        raise ValueError('Invalid prices')
    if len(x) < 8:
        return {'status': 'insufficient_data', 'flags': [False] * len(x)}
    q1, q3 = np.percentile(x, [25, 75])
    iqr = q3 - q1
    median = np.median(x)
    mad = np.median(np.abs(x - median))
    iqr_flags = (x < q1 - 1.5 * iqr) | (x > q3 + 1.5 * iqr)
    robust_flags = np.abs(0.67448975 * (x - median) / mad) > 3.5 if mad else np.zeros(len(x), dtype=bool)
    return {'status': 'evaluated', 'median': float(median), 'lower': float(q1 - 1.5 * iqr), 'upper': float(q3 + 1.5 * iqr), 'iqr_flags': iqr_flags.tolist(), 'robust_flags': robust_flags.tolist(), 'flags': (iqr_flags | robust_flags).tolist()}


def ahp(matrix):
    a = np.asarray(matrix, dtype=float)
    if a.ndim != 2 or a.shape[0] != a.shape[1] or not 1 <= len(a) <= 10 or not np.all(np.isfinite(a)) or np.any(a <= 0):
        raise ValueError('Invalid pairwise matrix')
    if not np.allclose(np.diag(a), 1) or not np.allclose(a * a.T, 1):
        raise ValueError('Matrix must be reciprocal')
    eigenvalues, vectors = np.linalg.eig(a)
    i = np.argmax(eigenvalues.real)
    w = np.abs(vectors[:, i].real)
    w /= w.sum()
    n = len(a)
    ri = [0, 0, 0, .58, .90, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49][n]
    cr = max(0., float((eigenvalues[i].real - n) / (n - 1) / ri)) if ri else 0.
    return {'weights': w.tolist(), 'consistency_ratio': cr, 'consistent': cr <= .1}


def topsis(matrix, weights, benefits):
    a = np.asarray(matrix, dtype=float)
    w = np.asarray(weights, dtype=float)
    b = np.asarray(benefits, dtype=bool)
    if a.ndim != 2 or len(a) < 2 or a.shape[1] != len(w) or len(w) != len(b) or not np.all(np.isfinite(a)) or not np.all(np.isfinite(w)) or np.any(w < 0) or w.sum() <= 0:
        raise ValueError('Invalid decision matrix')
    norms = np.linalg.norm(a, axis=0)
    v = a / np.where(norms == 0, 1, norms) * (w / w.sum())
    best = np.where(b, v.max(axis=0), v.min(axis=0))
    worst = np.where(b, v.min(axis=0), v.max(axis=0))
    dp = np.linalg.norm(v - best, axis=1)
    dm = np.linalg.norm(v - worst, axis=1)
    scores = np.divide(dm, dp + dm, out=np.full(len(a), .5), where=(dp + dm) != 0)
    return scores.tolist()


def isolation_anomalies(features, min_samples=8):
    from sklearn.ensemble import IsolationForest
    x = np.asarray(features, dtype=float)
    if x.ndim != 2 or not np.isfinite(x).all():
        raise ValueError('Invalid features')
    if len(x) < min_samples:
        return {'status': 'insufficient_data', 'flags': [False]*len(x), 'scores': [None]*len(x)}
    model = IsolationForest(n_estimators=100, contamination='auto', random_state=42, n_jobs=1)
    model.fit(x)
    return {'status': 'evaluated', 'flags': (model.predict(x)==-1).tolist(), 'scores': (-model.decision_function(x)).tolist()}
