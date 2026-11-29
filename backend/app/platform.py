import os, hashlib, secrets, hmac, time, json, base64
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Header, Depends
from pydantic import BaseModel, Field
from app.algorithms.decision import anomalies, ahp, topsis

router=APIRouter(prefix='/api')

def db():
    from app.main import db as connect
    return connect()

def password_hash(password):
    salt=secrets.token_hex(16)
    return salt+':'+hashlib.scrypt(password.encode(),salt=bytes.fromhex(salt),n=16384,r=8,p=1).hex()

def verify(password,stored):
    salt,digest=stored.split(':')
    return hmac.compare_digest(digest,hashlib.scrypt(password.encode(),salt=bytes.fromhex(salt),n=16384,r=8,p=1).hex())

def token(uid):
    payload=base64.urlsafe_b64encode(json.dumps({'sub':uid,'exp':int(time.time())+3600}).encode()).decode()
    return payload+'.'+hmac.new(os.environ['AUTH_SECRET'].encode(),payload.encode(),hashlib.sha256).hexdigest()

def current(authorization:str=Header(default='')):
    try:
        p,s=authorization.removeprefix('Bearer ').split('.')
        if not hmac.compare_digest(s,hmac.new(os.environ['AUTH_SECRET'].encode(),p.encode(),hashlib.sha256).hexdigest()): raise ValueError()
        claims=json.loads(base64.urlsafe_b64decode(p))
        if claims['exp']<time.time(): raise ValueError()
        with db() as c:
            u=c.execute('SELECT id,email,role,first_name,last_name FROM users WHERE id=%s',(claims['sub'],)).fetchone()
        if not u: raise ValueError()
        return u
    except Exception: raise HTTPException(401,'Oturum geçersiz')

def require(u,role):
    if u['role']!=role: raise HTTPException(403,'Yetkisiz işlem')

class Credentials(BaseModel):
    email:str=Field(min_length=5,max_length=254)
    password:str=Field(min_length=8,max_length=128)

class Registration(Credentials):
    first_name:str=Field(min_length=1,max_length=80)
    last_name:str=Field(min_length=1,max_length=80)
    role:str='buyer'
    name:str=Field(default='',max_length=120)

@router.post('/register')
def register(b:Registration):
    first_name=b.first_name.strip()
    last_name=b.last_name.strip()

    if b.role not in ('buyer','seller') or '@' not in b.email:
        raise HTTPException(422,'Geçersiz kayıt')

    if not first_name or not last_name:
        raise HTTPException(422,'Ad ve soyad zorunludur')

    if b.role=='seller' and not b.name.strip():
        raise HTTPException(422,'Mağaza adı zorunludur')

    with db() as c:
        u=c.execute(
            'INSERT INTO users(email,password_hash,role,first_name,last_name) VALUES(%s,%s,%s,%s,%s) ON CONFLICT(email) DO NOTHING RETURNING id',
            (b.email.lower().strip(),password_hash(b.password),b.role,first_name,last_name)
        ).fetchone()

        if not u:
            raise HTTPException(409,'E-posta kayıtlı')

        if b.role=='seller':
            c.execute('INSERT INTO sellers(user_id,name) VALUES(%s,%s)',(u['id'],b.name.strip()))

    return {'token':token(u['id']),'role':b.role}

@router.post('/login')
def login(b:Credentials):
    with db() as c:
        u=c.execute('SELECT * FROM users WHERE email=%s',(b.email.lower().strip(),)).fetchone()
    if not u or not verify(b.password,u['password_hash']): raise HTTPException(401,'E-posta veya parola hatalı')
    return {'token':token(u['id']),'role':u['role']}

@router.get('/me')
def me(u=Depends(current)):
    return u

@router.get('/catalog')
def catalog():
    with db() as c: return c.execute('SELECT * FROM products ORDER BY id').fetchall()

@router.get('/seller')
def seller(u=Depends(current)):
    require(u,'seller')
    with db() as c:
        s=c.execute('SELECT * FROM sellers WHERE user_id=%s',(u['id'],)).fetchone()
        return {'profile':s,'offers':c.execute('SELECT o.*,p.name FROM offers o JOIN products p ON p.id=o.product_id WHERE seller_id=%s ORDER BY o.id',(s['id'],)).fetchall()}

class Profile(BaseModel):
    name:str=Field(min_length=1,max_length=120)
    after_sales:str=Field(max_length=500)

@router.put('/seller/profile')
def profile(b:Profile,u=Depends(current)):
    require(u,'seller')
    with db() as c: c.execute('UPDATE sellers SET name=%s,after_sales=%s,verified=false WHERE user_id=%s',(b.name,b.after_sales,u['id']))
    return {'ok':True}

class Offer(BaseModel):
    product_id:int
    price:float=Field(gt=0,lt=100000000)
    active:bool=True

@router.put('/seller/offer')
def offer(b:Offer,u=Depends(current)):
    require(u,'seller')
    with db() as c:
        s=c.execute('SELECT id FROM sellers WHERE user_id=%s',(u['id'],)).fetchone()
        if not c.execute('SELECT id FROM products WHERE id=%s',(b.product_id,)).fetchone(): raise HTTPException(404,'Ürün yok')
        o=c.execute('INSERT INTO offers(product_id,seller_id,price,observed_at,active,synthetic) VALUES(%s,%s,%s,now(),%s,true) ON CONFLICT(product_id,seller_id) DO UPDATE SET price=excluded.price,observed_at=now(),active=excluded.active,reviewed=false RETURNING id',(b.product_id,s['id'],b.price,b.active)).fetchone()
        c.execute('INSERT INTO price_history(offer_id,price,observed_at,synthetic) VALUES(%s,%s,now(),true)',(o['id'],b.price))
    return {'ok':True}

@router.get('/admin')
def admin(u=Depends(current)):
    require(u,'admin')
    with db() as c: return {'sellers':c.execute('SELECT * FROM sellers ORDER BY id').fetchall(),'offers':c.execute('SELECT o.*,p.name,s.name AS seller FROM offers o JOIN products p ON p.id=o.product_id JOIN sellers s ON s.id=o.seller_id ORDER BY o.id').fetchall()}

@router.put('/admin/seller/{id}')
def verify_seller(id:int,verified:bool,u=Depends(current)):
    require(u,'admin')
    with db() as c: c.execute('UPDATE sellers SET verified=%s WHERE id=%s',(verified,id))
    return {'ok':True}

@router.put('/admin/offer/{id}')
def review(id:int,active:bool,u=Depends(current)):
    require(u,'admin')
    with db() as c: c.execute('UPDATE offers SET active=%s,reviewed=true WHERE id=%s',(active,id))
    return {'ok':True}

def enriched():
    with db() as c:
        rows=c.execute('SELECT o.*,p.name,p.category,p.carat,p.weight,COALESCE(p.purity,p.carat/24) AS purity,s.name AS seller,s.verified,s.after_sales FROM offers o JOIN products p ON p.id=o.product_id JOIN sellers s ON s.id=o.seller_id WHERE o.active ORDER BY o.id').fetchall()
        ref=c.execute('SELECT * FROM reference_prices ORDER BY observed_at DESC LIMIT 1').fetchone()
    groups={}
    for r in rows: groups.setdefault((r['category'],r['carat'],r['weight'],r['purity'],r['synthetic']),[]).append(r)
    for g in groups.values():
        result=anomalies([float(r['price']) for r in g])
        for r,flag in zip(g,result['flags']):
            r['anomaly']=flag;r['anomaly_status']=result['status'];r['age_hours']=max(0,(datetime.now(timezone.utc)-r['observed_at']).total_seconds()/3600)
            r['eligible']=bool(ref and not flag and r['age_hours']<=24 and r['after_sales'] and r['verified'] and (datetime.now(timezone.utc)-ref['observed_at']).total_seconds()<=86400)
    return rows

@router.get('/market')
def market(): return enriched()

class Ranking(BaseModel):
    ids:list[int]=Field(min_length=2,max_length=4)
    pairwise:list[list[float]]

@router.post('/rank')
def rank(b:Ranking):
    rows=[r for r in enriched() if r['id'] in b.ids]
    if len(rows)!=len(set(b.ids)) or len({(r['category'],r['carat'],r['weight'],r['purity'],r['synthetic']) for r in rows})!=1: raise HTTPException(422,'Teklifler karşılaştırılabilir değil')
    eligible=[r for r in rows if r['eligible']]
    excluded=[r['id'] for r in rows if not r['eligible']]
    if len(eligible)<2: raise HTTPException(422,'En az iki güncel, doğrulanmış ve eksiksiz teklif gerekli')
    try:
        a=ahp(b.pairwise)
        if not a['consistent'] or len(a['weights'])!=4: raise ValueError('AHP matrisi tutarsız veya boyutu yanlış')
        scores=topsis([[float(r['price']),r['age_hours'],int(r['verified']),int(bool(r['after_sales']))] for r in eligible],a['weights'],[False,False,True,True])
        return {**a,'excluded':excluded,'ranking':sorted([{'id':r['id'],'seller':r['seller'],'score':s} for r,s in zip(eligible,scores)],key=lambda r:-r['score'])}
    except ValueError as e: raise HTTPException(422,str(e))