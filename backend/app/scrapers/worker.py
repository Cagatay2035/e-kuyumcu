import json, os, time, logging, re, math, unicodedata
from pathlib import Path
import gzip
from urllib.parse import urljoin, urlsplit, parse_qs, unquote
from urllib.robotparser import RobotFileParser
from datetime import datetime, timezone
import requests
from bs4 import BeautifulSoup

DATA=Path(os.getenv('DATA_DIR','/data'))
AGENT='EKuyumcuAcademicResearch/1.0'
LOG=logging.getLogger(__name__)
HOSTS={'tugrul_kuyumcu':'tugrulkuyumcu.com','tugrul_altin':'www.tugrulaltin.com','sanal_kuyumculuk':'www.sanalkuyumculuk.com','n11':'www.n11.com','trendyol':'www.trendyol.com','ahlatci':'www.ahlatcistore.com.tr'}
SELLERS={'tugrul_kuyumcu':'Tuğrul Kuyumculuk','tugrul_altin':'Tuğrul Altın','sanal_kuyumculuk':'Sanal Kuyumculuk','ahlatci':'Ahlatcı Store'}

HOSTS.update({
    'ajda_altin': 'ajdaaltin.com',
    'turnagold': 'www.turnagold.com.tr',
    'usal_gold': 'usalgold.com',
    'gulenler_altin': 'gulenleraltin.com'
})

SELLERS.update({
    'ajda_altin': 'Ajda Altın',
    'turnagold': 'Turnagold',
    'usal_gold': 'Usal Gold',
    'gulenler_altin': 'Gülenler Altın'
})


def db():
    from app.main import db as connect
    return connect()

def read(path):
    file = DATA/path
    if not file.exists():
        return {} if path.endswith(('category_inspection.json','marketplace_inspection.json','source_audit.json')) else []
    return json.loads(file.read_text(encoding='utf-8-sig'))

def products(x):
    if isinstance(x,dict):
        if x.get('@type')=='Product': yield x
        for v in x.values(): yield from products(v)
    elif isinstance(x,list):
        for v in x: yield from products(v)

def fold(s):
    return ''.join(c for c in unicodedata.normalize('NFKD',s.lower().replace('ı','i')) if not unicodedata.combining(c))

def specs(name,description=''):
    n=fold(name); d=fold(description); text=n+' '+d
    if re.search(r'\b(gumus|kaplama|imitasyon|ata|resat|gremise|ajda|burma|kibrit|cerceve|kolye|bileklik|hasir|setina|sarnel|seritli|desenli|tasli)\b|\b[2-9]\s*(adet|x|li|lu)\b',n): return None
    if re.search(r'\b(?:[2-9]|[1-9]\d+)\s*(?:adet|x|li|lu|yeni\s+tarih(?:li)?|eski\s+tarih(?:li)?|ceyrek|yarim|tam)\b',n):
        return None
    for token,category,weight in [('ceyrek','Çeyrek Altın',1.75),('yarim','Yarım Altın',3.5),('tam','Tam Altın',7)]:
        if token+' altin' in n and 'yeni tarih' in n:
            return category,22,weight,0.91666667,'new_date'
    for token,category,expected in [('ceyrek','Çeyrek Altın',1.75),('yarim','Yarım Altın',3.5),('tam','Tam Altın',7.02)]:
        if token+' altin' in n and 'ziynet' in n and re.search(r'\b22\s*ayar\b',n):
            m=re.search(r'\b(\d+(?:[.,]\d+)?)\s*(?:gram|gr)\b',n)
            if m:
                actual=float(m[1].replace(',','.'))
                if abs(actual-expected)<=0.0001:
                    variant='old_date' if 'eski tarih' in n else 'unspecified_date'
                    return category,22,actual,0.91666667,variant
    if 'bilezik' in n and 'isciliksiz' in n and 'yatirimlik' in n and re.search(r'\b22\s*ayar\b',n):
        if re.fullmatch(r'22\s*ayar\s*isciliksiz\s*yatirimlik\s*bilezik\s*\d+(?:[.,]\d+)?\s*(?:gram|gr)',n):
            m=re.search(r'\b(\d+(?:[.,]\d+)?)\s*(?:gram|gr)\b',n)
            if m:
                weight=float(m[1].replace(',','.'))
                if weight>0:
                    return 'Düz Bilezik',22,weight,0.91666667,'investment_no_workmanship'
    if 'bilezik' in n and 'duz' in n and re.search(r'\b22\s*ayar\b',text):
        m=re.search(r'\b(\d+(?:[.,]\d+)?)\s*(?:gram|gr)\b',n)
        if m: return 'Düz Bilezik',22,float(m[1].replace(',','.')),0.91666667,'plain'
    if re.search(r'(?<![\d.,])1\s*(?:gram|gr|g)\b',n) and ('24 ayar' in text or '995' in text or '999.9' in text):
        purity=0.9999 if re.search(r'999[.,]9|0[.,]9999',text) else 0.995 if re.search(r'\b995\b|0[.,]995',text) else None
        if purity: return 'Gram Altın',24,1,purity,''
    return None

def normalize(r):
    source=r['source']; ps=r.get('structured_products',[])
    if len(ps)!=1: return None
    p=ps[0]; o=p.get('offers'); o=o[0] if isinstance(o,list) and len(o)==1 else o
    if not isinstance(o,dict) or o.get('priceCurrency')!='TRY' or not str(o.get('availability','')).endswith('/InStock'): return None
    spec=specs(r['name'],p.get('description') or '')
    if not spec: return None
    seller=SELLERS.get(source); payment='bank_transfer' if source=='sanal_kuyumculuk' else 'unknown'
    if source in ('n11','trendyol'):
        obj=o.get('seller') or {}; seller=obj.get('name') if isinstance(obj,dict) else None
        if source=='n11' and not seller and len(r.get('seller_candidates',[]))>2: seller=r['seller_candidates'][2]
        if source=='trendyol':
            mid=parse_qs(urlsplit(r['source_url']).query).get('merchantId')
            if not seller or (mid and parse_qs(urlsplit(o.get('url','')).query).get('merchantId')!=mid): return None
    if not seller: return None
    price=float(o['price'])
    if not math.isfinite(price) or price<=0: return None
    category,carat,weight,purity,variant=spec
    return dict(source=source,source_url=r['source_url'],name=r['name'],seller=seller,category=category,carat=carat,weight=weight,purity=purity,variant=variant,price=price,payment_type=payment,observed_at=r['observed_at'])

def candidates():
    for path in ('raw/product_inspection.json','raw/marketplace_products.json'):
        for r in read(path):
            try:
                row=normalize(r)
                if row: yield row
            except (ValueError,KeyError,TypeError): LOG.exception('Invalid observation')
    for r in read('raw/ahlatci_products.json'):
        if r.get('in_stock') and float(r['weight'])==1 and float(r['purity']) in (.995,.9999):
            yield {**r,'category':'Gram Altın','carat':24,'weight':1,'purity':float(r['purity']),'variant':'','payment_type':'regular'}

def store(r):
    with db() as c:
        p=c.execute('INSERT INTO products(name,category,carat,weight,purity,brand,workmanship) VALUES(%s,%s,%s,%s,%s,%s,%s) ON CONFLICT(category,carat,weight,brand,workmanship) DO UPDATE SET name=excluded.name RETURNING id',(r['name'],r['category'],r['carat'],r['weight'],r['purity'],str(r['purity']),r['source_url'])).fetchone()
        name=r['seller']+' ('+r['source']+')'
        s=c.execute('SELECT id FROM sellers WHERE name=%s AND user_id IS NULL',(name,)).fetchone() or c.execute('INSERT INTO sellers(name) VALUES(%s) RETURNING id',(name,)).fetchone()
        o=c.execute('INSERT INTO offers(product_id,seller_id,price,observed_at,source_url,source_key,payment_type,variant,synthetic) VALUES(%s,%s,%s,%s,%s,%s,%s,%s,false) ON CONFLICT(source_key) DO UPDATE SET price=excluded.price,observed_at=excluded.observed_at,active=true,variant=excluded.variant,payment_type=excluded.payment_type WHERE offers.observed_at<excluded.observed_at AND offers.seller_id=excluded.seller_id AND offers.product_id=excluded.product_id RETURNING id',(p['id'],s['id'],r['price'],r['observed_at'],r['source_url'],r['source_url'],r['payment_type'],r['variant'])).fetchone()
        if not o: return False
        if o: c.execute('INSERT INTO price_history(offer_id,price,observed_at,source_url,synthetic) SELECT %s,%s,%s,%s,false WHERE NOT EXISTS (SELECT 1 FROM price_history WHERE offer_id=%s AND observed_at=%s)',(o['id'],r['price'],r['observed_at'],r['source_url'],o['id'],r['observed_at']))
        return True

def fetch(source,url,raw=False):
    if urlsplit(url).hostname!=HOSTS[source] or urlsplit(url).scheme!='https': raise ValueError('Invalid source URL')
    with requests.Session() as session:
        session.headers['User-Agent']=AGENT
        robots=session.get(urljoin(url,'/robots.txt'),timeout=15,allow_redirects=False)
        if robots.status_code!=200: raise ValueError('robots HTTP '+str(robots.status_code))
        parser=RobotFileParser(); parser.parse(robots.text.splitlines())
        if not parser.can_fetch(AGENT,url): raise ValueError('robots denied')
        time.sleep(max(3,parser.crawl_delay(AGENT) or 0))
        response=session.get(url,timeout=25,allow_redirects=False)
        if response.status_code!=200: raise ValueError('HTTP '+str(response.status_code))
        if raw:
            return response.content
        return BeautifulSoup(response.content,'html.parser')

def candidate_url(source, url):
    parsed = urlsplit(url)

    if parsed.scheme != 'https' or parsed.hostname != HOSTS[source]:
        return False

    path = fold(unquote(parsed.path)).replace('-', ' ')

    if re.search(r'\.(jpg|jpeg|png|webp|gif|pdf|svg)$', path):
        return False

    if re.search(r'\b(gumus|kaplama|imitasyon|ata|resat|gremise|cerceve|kolye|bileklik|ajda|burma|kibrit|hasir|setina|sarnel|seritli|desenli|tasli)\b', path):
        return False

    if re.search(r'\b(?:[2-9]|[1-9]\d+)\s*(?:adet|yeni\s+tarih(?:li)?|eski\s+tarih(?:li)?)\b', path):
        return False

    if 'bilezik' in path:
        return 'duz' in path and '22 ayar' in path

    if 'gram altin' in path:
        return bool(re.search(r'(?<![\d.,])1\s*(?:gram|gr)\b', path))

    return any(
        token in path
        for token in ('ceyrek altin', 'yarim altin', 'tam altin')
    )


def discover_sitemap(source):
    from xml.etree import ElementTree as ET

    root_url = 'https://' + HOSTS[source]
    sitemap_paths = {
        'sanal_kuyumculuk': '/sitemap_index.xml'
    }
    pending = [root_url + sitemap_paths.get(source, '/sitemap.xml')]
    visited = set()
    discovered = set()

    while pending and len(visited) < 30:
        url = pending.pop(0)

        if url in visited:
            continue

        if urlsplit(url).hostname != HOSTS[source]:
            continue

        visited.add(url)

        try:
            content = fetch(source, url, raw=True)

            if content.startswith(b'\x1f\x8b'):
                content = gzip.decompress(content)

            root = ET.fromstring(content)

            for node in root.iter():
                if node.tag.split('}')[-1] != 'loc' or not node.text:
                    continue

                target = node.text.strip()
                parts = urlsplit(target)

                if parts.scheme != 'https' or parts.hostname != HOSTS[source]:
                    continue

                if parts.path.endswith(('.xml', '.xml.gz')):
                    pending.append(target)
                    continue

                if candidate_url(source, target):
                    discovered.add(target.split('#')[0])
                    continue

                path = fold(unquote(parts.path)).replace('-', ' ')

                if re.search(r'\.(jpg|jpeg|png|webp|gif|pdf)$', path):
                    continue

                if 'bilezik' in path and re.search(r'\b(duz|desensiz|isciliksiz|yatirimlik)\b',path):
                    if not re.search(r'\b(ajda|burma|kibrit|hasir|setina|sarnel|seritli|desenli|tasli|fiyonk)\b',path):
                        if not re.search(r'\b(14|8)\s*ayar\b',path):
                            discovered.add(target.split('#')[0])


        except Exception as e:
            log(source, 'error', 'Sitemap: ' + str(e))
            if any(x in str(e) for x in ('403', '429', 'robots')):
                break

    log(source, 'discovery', str(len(discovered)) + ' candidate URLs')
    return discovered


def deactivate(source, url):
    with db() as c:
        c.execute(
            'UPDATE offers SET active=false WHERE source_key=%s AND NOT synthetic',
            (url,)
        )

    log(source, 'inactive', url)



def inspect(source,url):
    soup=fetch(source,url)
    found=[]

    for tag in soup.select('script[type="application/ld+json"]'):
        try:
            found.extend(products(json.loads(tag.get_text())))
        except ValueError:
            pass

    if len(found)==1:
        offer=found[0].get('offers')

        if isinstance(offer,list) and len(offer)==1:
            offer=offer[0]

        if isinstance(offer,dict):
            availability=str(offer.get('availability','')).split('/')[-1]

            if availability in ('OutOfStock','Discontinued','SoldOut'):
                deactivate(source,url)
                return None

    h=soup.find('h1')

    names=[
        e.get_text(' ',strip=True)
        for e in soup.select(
            '[class*="merchant" i],[class*="seller" i],[class*="magaza" i],[class*="store-name" i]'
        )
        if 0<len(e.get_text(' ',strip=True))<=150
    ]

    name=h.get_text(' ',strip=True) if h else ''

    if not name and len(found)==1:
        name=found[0].get('name','')

    return normalize(dict(
        source=source,
        source_url=url,
        name=name,
        structured_products=found,
        seller_candidates=names,
        observed_at=datetime.now(timezone.utc).isoformat()
    ))


def reference():
    # Provider contract: authenticated GoldAPI XAU/TRY, quote per troy ounce.
    key=os.getenv('GOLDAPI_KEY')
    if not key: return
    url='https://www.goldapi.io/api/XAU/TRY'
    response=requests.get(url,headers={'x-access-token':key},timeout=20,allow_redirects=False)
    response.raise_for_status(); q=response.json()
    if q.get('metal')!='XAU' or q.get('currency')!='TRY': raise ValueError('Invalid reference instrument')
    price=float(q['price'])/31.1034768; observed=datetime.fromtimestamp(float(q['timestamp']),timezone.utc)
    if not math.isfinite(price) or price<=0 or not 0<=(datetime.now(timezone.utc)-observed).total_seconds()<=86400: raise ValueError('Invalid or stale reference')
    with db() as c: c.execute("INSERT INTO reference_prices(price,source,source_url,observed_at,synthetic) SELECT %s,'GoldAPI XAU/TRY',%s,%s,false WHERE NOT EXISTS (SELECT 1 FROM reference_prices WHERE source='GoldAPI XAU/TRY' AND observed_at=%s)",(price,url,observed,observed))

def log(source,status,detail):
    LOG.info('%s %s %s',source,status,detail)
    with db() as c: c.execute('INSERT INTO collection_runs(source,status,detail) VALUES(%s,%s,%s)',(source,status,detail[:500]))

def run():
    allowed={x.strip() for x in os.getenv('SCRAPER_ALLOWED_SOURCES','').split(',')} & HOSTS.keys()
    seed_urls={
        'ajda_altin': {
            'https://ajdaaltin.com/tr/urun/22-ayar-isciliksiz-yatirimlik-bilezik-5-gram',
            'https://ajdaaltin.com/tr/urun/22-ayar-isciliksiz-yatirimlik-bilezik-10-gram',
            'https://ajdaaltin.com/tr/urun/22-ayar-isciliksiz-yatirimlik-bilezik-20-gram',
            'https://ajdaaltin.com/tr/urun/24-ayar-gram-altin-1-gram-999-9',
            'https://ajdaaltin.com/tr/urun/ceyrek-altin-ziynet-22-ayar-1-75-gram',
            'https://ajdaaltin.com/tr/urun/yarim-altin-ziynet-22-ayar-3-50-gram',
            'https://ajdaaltin.com/tr/urun/tam-altin-ziynet-22-ayar-7-02-gram'
        },
        'sanal_kuyumculuk': {
            'https://www.sanalkuyumculuk.com/urun/ceyrek-altin-yeni-tarihli/',
            'https://www.sanalkuyumculuk.com/urun/yarim-altin-yeni-tarihli/',
            'https://www.sanalkuyumculuk.com/urun/tam-altin-yeni-tarihli/'
        },
        'tugrul_kuyumcu': {
            'https://tugrulkuyumcu.com/1-gram-24-ayar-gram-altin',
            'https://tugrulkuyumcu.com/tugrul-kuyumculuk-1-yeni-tarihli-ceyrek-altin',
            'https://tugrulkuyumcu.com/tugrul-kuyumculuk-1-adet-yeni-tarihli-yarim-altin',
            'https://tugrulkuyumcu.com/tugrul-kuyumculuk-1-adet-yeni-tarihli-tam-altin'
        }
    }
    urls={s:set(seed_urls.get(s,())) for s in allowed}
    for path in ('raw/product_inspection.json','raw/marketplace_products.json'):
        for r in read(path):
            if r['source'] in allowed: urls[r['source']].add(r['source_url'])
    with db() as c:
        saved=c.execute(
            'SELECT source_url FROM offers WHERE NOT synthetic AND source_url IS NOT NULL'
        ).fetchall()
    for r in saved:
        url=r['source_url']
        for source in allowed:
            if urlsplit(url).hostname==HOSTS[source]:
                urls[source].add(url)

    aliases={
        'ajdaaltin':'ajda_altin',
        'usalgold':'usal_gold'
    }

    def extract_urls(value):
        if isinstance(value,dict):
            for v in value.values():
                yield from extract_urls(v)
        elif isinstance(value,list):
            for v in value:
                yield from extract_urls(v)
        elif isinstance(value,str) and value.startswith('https://'):
            yield value

    audit_path=DATA/'raw/source_audit.json'

    if audit_path.exists():
        audit=read('raw/source_audit.json')
        for key,entry in audit.items():
            source=aliases.get(key,key)
            if source not in allowed:
                continue
            for url in extract_urls(entry):
                if candidate_url(source,url):
                    urls[source].add(url.split('#')[0])

    for source,links in urls.items():
        LOG.info('%s initial candidates: %s',source,len(links))

    categories=read('raw/category_inspection.json')
    categories.update(read('raw/marketplace_inspection.json'))
    last_discovery=last_products=last_reference=0
    while True:
        now=time.monotonic()
        if not last_reference or now-last_reference>=int(os.getenv('REFERENCE_INTERVAL_SECONDS','300')):
            try: reference()
            except Exception as e: log('reference','error',type(e).__name__)
            last_reference=now
        if not last_discovery or now-last_discovery>=86400:
            for source in list(allowed):
                try:
                    urls[source].update(discover_sitemap(source))
                except Exception as e:
                    log(source,'error','Discovery: '+str(e))
                pages=[p['url'] for p in categories.get(source,[])]
                if source=='n11': pages.append('https://www.n11.com/altin-ve-gumus/22-ayar-bilezik')
                for page in pages:
                    try:
                        soup=fetch(source,page)
                        for a in soup.select('a[href]'):
                            url=urljoin(page,a['href']); path=fold(urlsplit(url).path).replace('-',' ')
                            if urlsplit(url).hostname==HOSTS[source] and urlsplit(url).scheme=='https':
                                if candidate_url(source, url):
                                    urls[source].add(url.split('#')[0])
                    except Exception as e:
                        log(source,'error',str(e))
                        if any(x in str(e) for x in ('HTTP 403','HTTP 429','robots')):
                            break
                        continue
            last_discovery=now
        if not last_products or now-last_products>=int(os.getenv('SCRAPER_INTERVAL_SECONDS','1800')):
            for source in list(allowed):
                for url in sorted(urls[source]):
                    try:
                        row=inspect(source,url)
                        if row:
                            if store(row):
                                log(source,'ok',url)
                            else:
                                log(source,'skipped','Offer not updated: '+url)
                        else:
                            log(source,'skipped','Unconfirmed specifications, stock or seller: '+url)
                    except Exception as e:
                        log(source,'error',str(e))
                        if any(x in str(e) for x in ('HTTP 403','HTTP 429','robots')):
                            break
                        continue
            last_products=now
        time.sleep(15)

if __name__=='__main__':
    logging.basicConfig(level=logging.INFO); run()
