import json
import time
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from datetime import datetime, timezone

sources = {
    "tugrul_kuyumcu": [
        "https://tugrulkuyumcu.com/1-gram-24-ayar-gram-altin",
        "https://tugrulkuyumcu.com/tugrul-kuyumculuk-1-yeni-tarihli-ceyrek-altin",
        "https://tugrulkuyumcu.com/tugrul-kuyumculuk-1-adet-yeni-tarihli-yarim-altin",
        "https://tugrulkuyumcu.com/tugrul-kuyumculuk-1-adet-yeni-tarihli-tam-altin"
    ],
    "tugrul_altin": [
        "https://www.tugrulaltin.com/ziynet-ve-kulce-altin/ziynet-altin/ceyrek-altn/yeni-tarihli/1-yeni-tarihli-ceyrek-altin/",
        "https://www.tugrulaltin.com/ziynet-ve-kulce-altin/ziynet-altin/yarm-altn/yeni-tarihli/1-yeni-tarihli-yarim-altin/",
        "https://www.tugrulaltin.com/ziynet-ve-kulce-altin/ziynet-altin/tam-altn/yeni-tarihli/1-yeni-tarihli-tam-altin/"
    ],
    "sanal_kuyumculuk": [
        "https://www.sanalkuyumculuk.com/urun/1-gram-altin-24-ayar/",
        "https://www.sanalkuyumculuk.com/urun/ceyrek-altin-yeni-tarihli/",
        "https://www.sanalkuyumculuk.com/urun/yarim-altin-yeni-tarihli/"
    ]
}

agent = "EKuyumcuAcademicResearch/1.0"

def find_products(value):
    found = []

    if isinstance(value, dict):
        types = value.get("@type", [])
        if isinstance(types, str):
            types = [types]

        if "Product" in types:
            found.append(value)

        for item in value.values():
            found.extend(find_products(item))

    elif isinstance(value, list):
        for item in value:
            found.extend(find_products(item))

    return found

def scrape_source(item):
    source, urls = item
    results = []

    with requests.Session() as session:
        session.headers["User-Agent"] = agent

        try:
            robots = session.get(
                urljoin(urls[0], "/robots.txt"),
                timeout=15
            )

            if robots.status_code != 200:
                return results

            parser = RobotFileParser()
            parser.parse(robots.text.splitlines())
            delay = max(2, parser.crawl_delay(agent) or 0)

            for url in urls:
                if not parser.can_fetch(agent, url):
                    print(source, "DISALLOWED", url)
                    continue

                time.sleep(delay)

                response = session.get(
                    url,
                    timeout=25,
                    allow_redirects=False
                )

                if response.status_code in (403, 429):
                    break

                if response.status_code != 200:
                    print(source, response.status_code, url)
                    continue

                soup = BeautifulSoup(
                    response.content, "html.parser"
                )

                products = []

                for script in soup.select(
                    'script[type="application/ld+json"]'
                ):
                    try:
                        products.extend(
                            find_products(json.loads(script.get_text()))
                        )
                    except ValueError:
                        pass

                metadata = {}

                for meta in soup.select("meta[content]"):
                    key = (
                        meta.get("property")
                        or meta.get("itemprop")
                        or meta.get("name")
                        or ""
                    )

                    if any(x in key.lower() for x in [
                        "price", "currency", "availability"
                    ]):
                        metadata[key] = meta["content"]

                prices = []

                for element in soup.select(
                    '[class*="price" i],'
                    '[id*="price" i],'
                    '[class*="fiyat" i],'
                    '[id*="fiyat" i]'
                ):
                    text = element.get_text(" ", strip=True)

                    if text and len(text) <= 180:
                        if text not in prices:
                            prices.append(text)

                h1 = soup.find("h1")

                record = {
                    "source": source,
                    "source_url": url,
                    "observed_at": datetime.now(timezone.utc).isoformat(),
                    "name": h1.get_text(" ", strip=True) if h1 else None,
                    "structured_products": products,
                    "price_metadata": metadata,
                    "price_candidates": prices[:30],
                    "synthetic": False
                }

                results.append(record)

                print("\nSOURCE:", source)
                print("NAME:", record["name"])
                print("PRODUCT JSON-LD:", len(products))
                print("OFFERS:", [
                    p.get("offers") for p in products
                ])
                print("META:", metadata)
                print("PRICES:", prices[:12])

        except requests.RequestException as error:
            print(source, str(error))

    return results

with ThreadPoolExecutor(max_workers=3) as executor:
    batches = list(executor.map(
        scrape_source,
        sources.items()
    ))

records = [
    record
    for batch in batches
    for record in batch
]

output = Path("data/raw/product_inspection.json")
output.parent.mkdir(parents=True, exist_ok=True)

output.write_text(
    json.dumps(records, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

print("\nPRODUCT PAGES:", len(records))
print("SAVED:", output)
