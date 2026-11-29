import os
from contextlib import contextmanager
from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from app.algorithms.decision import ahp, topsis, anomalies, theoretical_value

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
        return conn.execute('''SELECT o.id,p.name,p.category,p.carat,p.weight,COALESCE(p.purity,p.carat/24) AS purity,p.brand,p.workmanship,s.name AS seller,s.verified,s.after_sales,o.price,o.observed_at,o.synthetic,o.source_url FROM offers o JOIN products p ON p.id=o.product_id JOIN sellers s ON s.id=o.seller_id WHERE o.active ORDER BY o.price''').fetchall()

@app.get('/api/reference')
def reference():
    with db() as conn:
        row=conn.execute('SELECT * FROM reference_prices ORDER BY observed_at DESC LIMIT 1').fetchone()
    if not row:
        raise HTTPException(404,'Reference unavailable')
    return row

@app.get('/api/offers/{offer_id}/history')
def history(offer_id:int):
    with db() as conn:
        return conn.execute('SELECT price,observed_at,source_url,synthetic FROM price_history WHERE offer_id=%s ORDER BY observed_at',(offer_id,)).fetchall()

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
        return anomalies(body.prices)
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
        if not c.execute('SELECT id FROM products LIMIT 1').fetchone():
            for name,category,carat,weight in [('1 Gram 24 Ayar Altın','Gram Altın',24,1),('Çeyrek Ziynet Altın','Çeyrek Altın',22,1.75),('Yarım Ziynet Altın','Yarım Altın',22,3.5),('Tam Ziynet Altın','Tam Altın',22,7),('20 Gram Düz Bilezik','Düz Bilezik',22,20)]:
                p=c.execute('INSERT INTO products(name,category,carat,weight,purity) VALUES(%s,%s,%s,%s,%s) RETURNING id',(name,category,carat,weight,carat/24)).fetchone()
                for i in range(8):
                    seller_name=f'Demo Satıcı {i+1}'
                    s=c.execute('SELECT id FROM sellers WHERE name=%s',(seller_name,)).fetchone() or c.execute('INSERT INTO sellers(name,verified,after_sales) VALUES(%s,true,%s) RETURNING id',(seller_name,'Demo iade bilgisi')).fetchone()
                    price=round(theoretical_value(weight,carat,3168.4)*(1.02+i*.005),2)
                    o=c.execute('INSERT INTO offers(product_id,seller_id,price,observed_at,synthetic) VALUES(%s,%s,%s,now(),true) RETURNING id',(p['id'],s['id'],price)).fetchone()
                    c.execute('INSERT INTO price_history(offer_id,price,observed_at,synthetic) VALUES(%s,%s,now(),true)',(o['id'],price))
            c.execute("INSERT INTO reference_prices(price,observed_at,source,synthetic) VALUES(3168.4,now(),'Sentetik demo',true)")
