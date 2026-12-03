import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from app.platform import reference_anomaly
from app.algorithms.decision import ahp, topsis
from app.scrapers import worker


class ReferenceAnomalyTests(unittest.TestCase):
    def test_normal_price(self):
        flag, premium = reference_anomaly(6000, 1, 1, 6000)
        self.assertFalse(flag)
        self.assertAlmostEqual(premium, 0)

    def test_normal_premium(self):
        flag, premium = reference_anomaly(6900, 1, 1, 6000)
        self.assertFalse(flag)
        self.assertAlmostEqual(premium, 0.15)

    def test_high_price(self):
        flag, premium = reference_anomaly(9000, 1, 1, 6000)
        self.assertTrue(flag)
        self.assertAlmostEqual(premium, 0.5)

    def test_low_price(self):
        flag, premium = reference_anomaly(3000, 1, 1, 6000)
        self.assertTrue(flag)
        self.assertAlmostEqual(premium, -0.5)

    def test_purity_adjustment(self):
        flag, premium = reference_anomaly(5970, 1, 0.995, 6000)
        self.assertFalse(flag)
        self.assertAlmostEqual(premium, 0)

    def test_weight_adjustment(self):
        flag, premium = reference_anomaly(60000, 10, 1, 6000)
        self.assertFalse(flag)
        self.assertAlmostEqual(premium, 0)

    def test_invalid_reference(self):
        self.assertEqual(
            reference_anomaly(6000, 1, 1, 0),
            (None, None)
        )

    def test_invalid_weight(self):
        self.assertEqual(
            reference_anomaly(6000, 0, 1, 6000),
            (None, None)
        )


class DecisionRegressionTests(unittest.TestCase):
    def test_inconsistent_ahp(self):
        result = ahp([
            [1, 9, 1/9],
            [1/9, 1, 9],
            [9, 1/9, 1]
        ])
        self.assertFalse(result['consistent'])

    def test_equal_ahp_weights(self):
        result = ahp([[1] * 4 for _ in range(4)])
        for weight in result['weights']:
            self.assertAlmostEqual(weight, 0.25)
        self.assertTrue(result['consistent'])

    def test_multiple_alternatives(self):
        result = topsis(
            [[6000], [6100], [6200], [6300], [6400], [6500]],
            [1],
            [False]
        )
        self.assertEqual(len(result), 6)
        self.assertEqual(result.index(max(result)), 0)
        self.assertEqual(result.index(min(result)), 5)

    def test_normalized_price_comparison(self):
        alternatives = [
            [30000 / (5 * 0.91666667)],
            [60000 / (10 * 0.91666667)],
            [120000 / (20 * 0.91666667)]
        ]
        result = topsis(alternatives, [1], [False])
        for score in result:
            self.assertAlmostEqual(score, 0.5)


class ScraperRegressionTests(unittest.TestCase):
    def test_missing_product_files(self):
        with TemporaryDirectory() as directory:
            with patch.object(worker, 'DATA', Path(directory)):
                self.assertEqual(worker.read('raw/product_inspection.json'), [])
                self.assertEqual(worker.read('raw/marketplace_products.json'), [])
                self.assertEqual(worker.read('raw/ahlatci_products.json'), [])

    def test_missing_category_files(self):
        with TemporaryDirectory() as directory:
            with patch.object(worker, 'DATA', Path(directory)):
                self.assertEqual(worker.read('raw/category_inspection.json'), {})
                self.assertEqual(worker.read('raw/marketplace_inspection.json'), {})
                self.assertEqual(worker.read('raw/source_audit.json'), {})

    def test_empty_candidate_collection(self):
        with TemporaryDirectory() as directory:
            with patch.object(worker, 'DATA', Path(directory)):
                self.assertEqual(list(worker.candidates()), [])

    def test_investment_bracelets(self):
        for weight in [5, 10, 20]:
            result = worker.specs(
                f'22 Ayar İşçiliksiz Yatırımlık Bilezik {weight} Gram'
            )
            self.assertIsNotNone(result)
            self.assertEqual(result[2], weight)
            self.assertAlmostEqual(result[3], 22/24)

    def test_ziynet_gold(self):
        for name, weight in [
            ('Çeyrek', 1.75),
            ('Yarım', 3.50),
            ('Tam', 7.02)
        ]:
            result = worker.specs(
                f'{name} Altın Ziynet 22 Ayar {weight:.2f} Gram'
            )
            self.assertIsNotNone(result)
            self.assertAlmostEqual(result[2], weight)


if __name__ == '__main__':
    unittest.main()
