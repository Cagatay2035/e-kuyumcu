import unittest
from app.algorithms.decision import isolation_anomalies

class IsolationTests(unittest.TestCase):
    def test_small(self):
        self.assertEqual(isolation_anomalies([[1,2]])['status'],'insufficient_data')
    def test_outlier(self):
        x=[[1+i*.001, i*.001] for i in range(30)]+[[9,8]]
        r=isolation_anomalies(x)
        self.assertTrue(r['flags'][-1])
        self.assertEqual(len(r['scores']),31)
        self.assertEqual(r,isolation_anomalies(x))
