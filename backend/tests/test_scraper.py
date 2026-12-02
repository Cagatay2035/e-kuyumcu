import unittest
from app.scrapers.worker import specs, normalize

class ScraperTests(unittest.TestCase):
    def test_gram(self):
        self.assertEqual(specs('1 Gram 24 Ayar Altın','995 milyem')[3],.995)
        self.assertIsNone(specs('1 Gram 24 Ayar Altın'))
        self.assertIsNone(specs('2 x 1 Gram 24 Ayar 995 Altın'))
    def test_categories(self):
        for name,weight in [('Çeyrek',1.75),('Yarım',3.5),('Tam',7)]:
            self.assertEqual(specs(name+' Altın Yeni Tarihli')[2],weight)
        self.assertEqual(specs('22 Ayar 20 Gram Düz Bilezik')[2],20)
        self.assertIsNone(specs('22 Ayar 20 Gram Ajda Bilezik'))
    def test_merchant(self):
        r={'source':'trendyol','source_url':'https://www.trendyol.com/x-p-1?merchantId=12','name':'1 Gram 24 Ayar 995 Altın','observed_at':'2026-11-29T12:00:00Z','structured_products':[{'offers':{'priceCurrency':'TRY','price':7000,'availability':'https://schema.org/InStock','url':'https://www.trendyol.com/x-p-1'}}]}
        self.assertIsNone(normalize(r))
        r['structured_products'][0]['offers'].update(seller={'name':'Test'},url=r['source_url'])
        self.assertEqual(normalize(r)['seller'],'Test')
