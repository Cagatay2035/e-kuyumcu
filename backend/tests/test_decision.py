import unittest
from app.algorithms.decision import theoretical_value, anomalies, ahp, topsis

class DecisionTests(unittest.TestCase):
    def test_gold(self):
        self.assertAlmostEqual(theoretical_value(10,22,6000),55000)

    def test_gold_purity_995(self):
        self.assertAlmostEqual(theoretical_value(1,24,6000,0.995),5970)

    def test_gold_purity_9999(self):
        self.assertAlmostEqual(theoretical_value(1,24,6000,0.9999),5999.4)

    def test_invalid_purity_above_one(self):
        with self.assertRaises(ValueError):
            theoretical_value(1,24,6000,1.05)

    def test_invalid_purity_zero(self):
        with self.assertRaises(ValueError):
            theoretical_value(1,24,6000,0)

    def test_small_group(self):
        self.assertEqual(anomalies([1,2,3])['status'],'insufficient_data')

    def test_outlier(self):
        self.assertTrue(anomalies([100,101,102,103,104,105,106,500])['flags'][-1])

    def test_ahp(self):
        r=ahp([[1,2],[.5,1]])
        self.assertAlmostEqual(r['weights'][0],2/3)
        self.assertTrue(r['consistent'])

    def test_topsis(self):
        self.assertEqual(topsis([[1,10],[2,5]],[.5,.5],[False,True]),[1.,0.])

    def test_tie(self):
        self.assertEqual(topsis([[1],[1]],[1],[False]),[.5,.5])
