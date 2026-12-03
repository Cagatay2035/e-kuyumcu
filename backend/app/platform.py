import os, hashlib, secrets, hmac, time, json, base64
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Header, Depends
from pydantic import BaseModel, Field
from app.algorithms.decision import anomalies, ahp, topsis, isolation_anomalies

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
    phone:str=Field(default="",max_length=40)
    whatsapp:str=Field(default="",max_length=40)
    address:str=Field(default="",max_length=300)

@router.put('/seller/profile')
def profile(b:Profile,u=Depends(current)):
    require(u,'seller')
    with db() as c: c.execute('UPDATE sellers SET name=%s,after_sales=%s,phone=%s,whatsapp=%s,address=%s,verified=false WHERE user_id=%s',(b.name,b.after_sales,b.phone,b.whatsapp,b.address,u['id']))
    return {'ok':True}

class Offer(BaseModel):
    product_id:int
    price:float=Field(gt=0,lt=100000000)
    active:bool=True
    source_url:str|None=None

@router.put('/seller/offer')
def offer(b:Offer,u=Depends(current)):
    require(u,'seller')
    if b.source_url and not b.source_url.startswith(('https://','http://')): raise HTTPException(422,'Geçersiz bağlantı')
    with db() as c:
        s=c.execute('SELECT id FROM sellers WHERE user_id=%s',(u['id'],)).fetchone()
        if not c.execute('SELECT id FROM products WHERE id=%s',(b.product_id,)).fetchone(): raise HTTPException(404,'Ürün yok')
        o=c.execute('INSERT INTO offers(product_id,seller_id,price,observed_at,active,synthetic,source_url) VALUES(%s,%s,%s,now(),%s,false,%s) ON CONFLICT(product_id,seller_id) DO UPDATE SET price=excluded.price,observed_at=now(),active=excluded.active,synthetic=false,source_url=COALESCE(excluded.source_url,offers.source_url),reviewed=false RETURNING id',(b.product_id,s['id'],b.price,b.active,b.source_url)).fetchone()
        c.execute('INSERT INTO price_history(offer_id,price,observed_at,synthetic) VALUES(%s,%s,now(),false)',(o['id'],b.price))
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
    with db() as c: c.execute('UPDATE offers SET admin_hidden=NOT %s,reviewed=true WHERE id=%s',(active,id))
    return {'ok':True}

def reference_anomaly(price, weight, purity, reference_price):
    theoretical = float(weight) * float(purity) * float(reference_price)

    if theoretical <= 0:
        return None, None

    premium = float(price) / theoretical - 1
    return premium < -0.20 or premium > 0.30, premium


def enriched():
    with db() as c:
        rows=c.execute('SELECT o.*,p.name,p.category,p.carat,p.weight,COALESCE(p.purity,p.carat/24) AS purity,s.name AS seller,s.verified,s.after_sales,s.phone,s.whatsapp,s.address FROM offers o JOIN products p ON p.id=o.product_id JOIN sellers s ON s.id=o.seller_id WHERE o.active AND NOT o.synthetic AND NOT o.admin_hidden ORDER BY o.id').fetchall()
        ref=c.execute('SELECT * FROM reference_prices WHERE NOT synthetic ORDER BY observed_at DESC LIMIT 1').fetchone()
    groups={}
    for r in rows: groups.setdefault((r['category'],r['carat'],r['weight'],r['purity'],r['synthetic'],r['payment_type'],r['variant']),[]).append(r)
    for g in groups.values():
        result=anomalies([float(r['price']) for r in g])
        median=__import__('statistics').median(float(r['price']) for r in g)
        ml=isolation_anomalies([[float(r['price'])/median, abs(float(r['price'])/median-1), float(r['price'])/(float(r['weight'])*float(r['purity'])*float(ref['price']))-1 if ref else 0] for r in g])
        for i,r in enumerate(g):
            iqr_flag=result.get('iqr_flags',[False]*len(g))[i]
            robust_flag=result.get('robust_flags',[False]*len(g))[i]
            isolation_flag=ml['flags'][i]

            votes=int(iqr_flag)+int(robust_flag)+int(isolation_flag)
            evaluated=result['status']=='evaluated' and ml['status']=='evaluated'
            flag=evaluated and votes>=2

            r['iqr_anomaly']=iqr_flag
            r['robust_anomaly']=robust_flag
            r['isolation_anomaly']=isolation_flag
            r['anomaly_votes']=votes
            r['anomaly_method']='majority_voting'
            r['isolation_score']=ml['scores'][i]
            r['isolation_status']=ml['status']
            r['anomaly']=flag
            r['anomaly_status']=result['status']
            r['age_hours']=max(0,(datetime.now(timezone.utc)-r['observed_at']).total_seconds()/3600)
            r['reference_anomaly']=None
            r['reference_premium']=None
            r['anomaly_group_size']=len(g)

            if len(g)<8 and ref and r['age_hours']<=24 and abs((r['observed_at']-ref['observed_at']).total_seconds())<=86400 and (datetime.now(timezone.utc)-ref['observed_at']).total_seconds()<=86400:
                fallback,premium=reference_anomaly(r['price'],r['weight'],r['purity'],ref['price'])

                if fallback is not None:
                    flag=fallback
                    r['anomaly']=flag
                    r['anomaly_status']='evaluated'
                    r['anomaly_method']='reference_deviation'
                    r['reference_anomaly']=fallback
                    r['reference_premium']=premium
            r['eligible']=bool(ref and not flag and r['age_hours']<=24 and (datetime.now(timezone.utc)-ref['observed_at']).total_seconds()<=86400)
    return rows

@router.get('/market')
def market(): return enriched()

class Ranking(BaseModel):
    ids:list[int]=Field(min_length=2)
    pairwise:list[list[float]]

@router.post('/rank')
def rank(b:Ranking):
    rows=[r for r in enriched() if r['id'] in b.ids]

    if len(rows)!=len(b.ids) or len({(r['category'],r['synthetic']) for r in rows})!=1:
        raise HTTPException(422,'Tekliflerin kategori veya veri türü uyuşmuyor.')

    if any(float(r['weight'])<=0 or not 0<float(r['purity'])<=1 for r in rows):
        raise HTTPException(422,'Geçersiz ağırlık veya saflık bilgisi.')

    eligible=[r for r in rows if r['eligible']]
    excluded=[r['id'] for r in rows if not r['eligible']]

    if len(eligible)<2:
        raise HTTPException(422,'En az iki güncel ve anomali olarak işaretlenmemiş teklif gerekli.')

    warnings=[]

    if len({(r['carat'],r['weight'],r['purity']) for r in eligible})>1:
        warnings.append('Ürün özellikleri farklıdır. Fiyat kriteri saf altının gramı başına maliyet üzerinden değerlendirilmiştir.')

    if len({r['variant'] for r in eligible})>1:
        warnings.append('Ürün varyantları veya basım tarihleri farklı ya da belirsiz olabilir.')

    if len({r['payment_type'] for r in eligible})>1 or any(r['payment_type']=='unknown' for r in eligible):
        warnings.append('Ödeme koşulları farklı veya belirsiz. Fiyatlar aynı ödeme yöntemini yansıtmayabilir.')

    if any(r['anomaly_status']!='evaluated' for r in eligible):
        warnings.append('Anomali analizi için yeterli eşdeğer teklif bulunmuyor.')

    if any(not r['verified'] for r in eligible):
        warnings.append('Platform tarafından doğrulanmamış satıcılar bulunuyor.')

    if any(not r['after_sales'] for r in eligible):
        warnings.append('Bazı satıcıların satış sonrası hizmet bilgileri eksik.')

    try:
        a=ahp(b.pairwise)

        if not a['consistent'] or len(a['weights'])!=4:
            raise ValueError('AHP matrisi tutarsız veya boyutu yanlış.')

        matrix=[
            [
                float(r['price'])/(float(r['weight'])*float(r['purity'])),
                r['age_hours'],
                int(r['verified']),
                int(bool(r['after_sales']))
            ]
            for r in eligible
        ]

        scores=topsis(matrix,a['weights'],[False,False,True,True])

        ranking=sorted([
            {
                'id':r['id'],
                'seller':r['seller'],
                'price':float(r['price']),
                'pure_gram_cost':float(r['price'])/(float(r['weight'])*float(r['purity'])),
                'score':score,
                'source_url':r['source_url'],
                'phone':r['phone'],
                'whatsapp':r['whatsapp'],
                'verified':r['verified'],
                'payment_type':r['payment_type'],
                'anomaly_status':r['anomaly_status']
            }
            for r,score in zip(eligible,scores)
        ],key=lambda r:-r['score'])

        return {
            **a,
            'excluded':excluded,
            'ranking':ranking,
            'warnings':warnings,
            'provisional':bool(warnings)
        }

    except ValueError as e:
        raise HTTPException(422,str(e))

class ReferenceInput(BaseModel):
    price:float=Field(gt=0,lt=100000000)
    source:str=Field(min_length=1,max_length=150)
    source_url:str
    observed_at:datetime

@router.post('/admin/reference')
def set_reference(b:ReferenceInput,u=Depends(current)):
    require(u,'admin')
    if not b.source_url.startswith('https://') or b.observed_at.tzinfo is None or b.observed_at>datetime.now(timezone.utc):
        raise HTTPException(422,'Kaynak ve gözlem zamanı geçersiz')
    with db() as c:
        c.execute('INSERT INTO reference_prices(price,source,source_url,observed_at,synthetic) VALUES(%s,%s,%s,%s,false)',(b.price,b.source,b.source_url,b.observed_at))
    return {'ok':True}
