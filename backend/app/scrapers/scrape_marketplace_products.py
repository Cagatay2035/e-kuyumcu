import json
import time
import re
import requests
from pathlib import Path
from bs4 import BeautifulSoup
from datetime import datetime, timezone
from urllib.parse import urljoin
from urllib.robotparser import RobotFileParser
from concurrent.futures import ThreadPoolExecutor

candidates = json.loads(
    Path("data/processed/marketplace_candidates.json")
    .read_text(encoding="utf-8-sig")
)

agent = "EKuyumcuAcademicResearch/1.0"

def find_products(value):
    results = []

    if isinstance(value, dict):
        types = value.get("@type", [])

        if isinstance(types, str):
            types = [types]

        if "Product" in types:
            results.append(value)

        for item in value.values():
            results.extend(find_products(item))

    elif isinstance(value, list):
        for item in value:
            results.extend(find_products(item))

    return results

def scrape(source):
    records = []
    items = [c for c in candidates if c["source"] == source]

    if not items:
        return records

    with requests.Session() as session:
        session.headers["User-Agent"] = agent

        robots = session.get(
            urljoin(items[0]["source_url"], "/robots.txt"),
            timeout=15
        )

        if robots.status_code != 200:
            print(source, "ROBOTS REVIEW")
            return records

        parser = RobotFileParser()
        parser.parse(robots.text.splitlines())

        delay = max(3, parser.crawl_delay(agent) or 0)

        for item in items:
            url = item["source_url"]

            if not parser.can_fetch(agent, url):
                print(source, "DISALLOWED", url)
                continue

            time.sleep(delay)

            try:
                response = session.get(
                    url,
                    timeout=25,
                    allow_redirects=False
                )

                if response.status_code in (403, 429):
                    print(source, "STOPPED", response.status_code)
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

                    if any(word in key.lower() for word in [
                        "price", "currency", "availability"
                    ]):
                        metadata[key] = meta["content"]

                seller_candidates = []

                for element in soup.select(
                    '[class*="merchant" i],'
                    '[class*="seller" i],'
                    '[class*="magaza" i],'
                    '[class*="store-name" i]'
                ):
                    text = element.get_text(" ", strip=True)

                    if text and len(text) <= 150:
                        if text not in seller_candidates:
                            seller_candidates.append(text)

                specification_candidates = []

                for element in soup.select(
                    "li, tr, dd, p, span"
                ):
                    text = element.get_text(" ", strip=True)

                    if not text or len(text) > 250:
                        continue

                    if re.search(
                        r"995|999[.,]9|milyem|safl[ıi]k|24\s*ayar",
                        text,
                        re.I
                    ):
                        if text not in specification_candidates:
                            specification_candidates.append(text)

                h1 = soup.find("h1")

                record = {
                    **item,
                    "name": h1.get_text(" ", strip=True) if h1 else None,
                    "structured_products": products,
                    "price_metadata": metadata,
                    "seller_candidates": seller_candidates[:20],
                    "specification_candidates": specification_candidates[:30],
                    "observed_at": datetime.now(timezone.utc).isoformat(),
                    "synthetic": False
                }

                records.append(record)

                print("\nSOURCE:", source)
                print("NAME:", record["name"])
                print("MERCHANT ID:", item["merchant_id"])
                print("OFFERS:", [
                    p.get("offers") for p in products
                ])
                print("META:", metadata)
                print("SELLERS:", seller_candidates[:5])
                print("SPECS:", specification_candidates[:5])

            except requests.RequestException as error:
                print(source, str(error))

    return records

with ThreadPoolExecutor(max_workers=2) as executor:
    batches = list(executor.map(
        scrape,
        ["n11", "trendyol"]
    ))

records = [
    record
    for batch in batches
    for record in batch
]

output = Path("data/raw/marketplace_products.json")

output.write_text(
    json.dumps(records, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

print("\nTOTAL PRODUCT PAGES:", len(records))
print("SAVED:", output)
