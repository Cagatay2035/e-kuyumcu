import os
from contextlib import contextmanager
from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from statistics import median
from app.algorithms.decision import ahp, topsis, anomalies, theoretical_value, isolation_anomalies

app = FastAPI(title='E-Kuyumcu API', version='0.1.0')

@contextmanager
def db():
    import psycopg
    from psycopg.rows import dict_row
    with psycopg.connect(os.environ['DATABASE_URL'], row_factory=dict_row) as conn:
        yield conn

@app.get('/api/health')
def health():
    with db() as conn:
        conn.execute('SELECT 1')
    return {'status':'ok'}

@app.get('/api/offers')
def offers():
    with db() as conn:
        return conn.execute('''SELECT o.id,p.name,p.category,p.carat,p.weight,COALESCE(p.purity,p.carat/24) AS purity,p.brand,p.workmanship,s.name AS seller,s.verified,s.after_sales,o.price,o.observed_at,o.synthetic,o.source_url FROM offers o JOIN products p ON p.id=o.product_id JOIN sellers s ON s.id=o.seller_id WHERE o.active AND NOT o.synthetic AND NOT o.admin_hidden ORDER BY o.price''').fetchall()

@app.get('/api/reference')
def reference():
    with db() as conn:
        row=conn.execute('SELECT * FROM reference_prices WHERE NOT synthetic ORDER BY observed_at DESC LIMIT 1').fetchone()
    if not row:
        raise HTTPException(404,'Reference unavailable')
    return row

@app.get('/api/offers/{offer_id}/history')
def history(offer_id:int):
    with db() as conn:
        return conn.execute('SELECT price,observed_at,source_url,synthetic FROM price_history WHERE offer_id=%s AND NOT synthetic ORDER BY observed_at',(offer_id,)).fetchall()

class DecisionInput(BaseModel):
    pairwise: list[list[float]]
    alternatives: list[list[float]]
    benefits: list[bool]

@app.post('/api/decision/calculate')
def decision(body:DecisionInput):
    try:
        result=ahp(body.pairwise)
        if not result['consistent']:
            raise HTTPException(422,'AHP consistency ratio exceeds 0.1')
        result['scores']=topsis(body.alternatives,result['weights'],body.benefits)
        return result
    except ValueError as exc:
        raise HTTPException(422,str(exc)) from exc

class AnomalyInput(BaseModel):
    prices:list[float]=Field(max_length=10000)

@app.post('/api/anomalies/calculate')
def anomaly(body:AnomalyInput):
    try:
        prices=body.prices
        result=anomalies(prices)

        if result['status']!='evaluated':
            return {
                **result,
                'method':'majority_voting',
                'iqr_flags':[False]*len(prices),
                'robust_flags':[False]*len(prices),
                'isolation_flags':[False]*len(prices),
                'isolation_scores':[None]*len(prices),
                'votes':[0]*len(prices)
            }

        center=median(prices)
        features=[[p/center,abs(p/center-1)] for p in prices]
        ml=isolation_anomalies(features)

        votes=[
            int(i)+int(r)+int(f)
            for i,r,f in zip(
                result['iqr_flags'],
                result['robust_flags'],
                ml['flags']
            )
        ]

        return {
            **result,
            'method':'majority_voting',
            'isolation_flags':ml['flags'],
            'isolation_scores':ml['scores'],
            'votes':votes,
            'flags':[v>=2 for v in votes]
        }
    except ValueError as exc:
        raise HTTPException(422,str(exc)) from exc

from app.platform import router, password_hash
app.include_router(router)

@app.on_event('startup')
def initialize():
    from pathlib import Path
    with db() as c:
        c.execute(Path('/schema/001_initial.sql').read_text())
        c.execute('ALTER TABLE products ADD COLUMN IF NOT EXISTS purity NUMERIC CHECK (purity > 0 AND purity <= 1)')
        c.execute('UPDATE products SET purity=carat/24 WHERE purity IS NULL')
        c.execute('INSERT INTO users(email,password_hash,role) VALUES(%s,%s,\'admin\') ON CONFLICT(email) DO NOTHING',(os.environ['ADMIN_EMAIL'],password_hash(os.environ['ADMIN_PASSWORD'])))
        for name,category,carat,weight in [('1 Gram 24 Ayar Altın','Gram Altın',24,1),('Çeyrek Ziynet Altın','Çeyrek Altın',22,1.75),('Yarım Ziynet Altın','Yarım Altın',22,3.5),('Tam Ziynet Altın','Tam Altın',22,7),('20 Gram Düz Bilezik','Düz Bilezik',22,20)]:
            c.execute('INSERT INTO products(name,category,carat,weight,purity) VALUES(%s,%s,%s,%s,%s) ON CONFLICT DO NOTHING',(name,category,carat,weight,carat/24))
