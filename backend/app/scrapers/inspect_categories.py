import json
import time
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sources = {
    "tugrul_kuyumcu": [
        "https://tugrulkuyumcu.com/gram-altin",
        "https://tugrulkuyumcu.com/ceyrek-altin",
        "https://tugrulkuyumcu.com/yarim-altin",
        "https://tugrulkuyumcu.com/tam-altin"
    ],
    "tugrul_altin": [
        "https://www.tugrulaltin.com/ziynet-ve-kulce-altin/kulce-altin/24-ayar-kulce-altin/",
        "https://www.tugrulaltin.com/ziynet-ve-kulce-altin/ziynet-altin/ceyrek-altn/",
        "https://www.tugrulaltin.com/ziynet-ve-kulce-altin/ziynet-altin/yarm-altn/",
        "https://www.tugrulaltin.com/ziynet-ve-kulce-altin/ziynet-altin/tam-altn/"
    ],
    "sanal_kuyumculuk": [
        "https://www.sanalkuyumculuk.com/kategori/yatirimlik-altin-gumus/gram-altin/",
        "https://www.sanalkuyumculuk.com/kategori/yatirimlik-altin-gumus/ziynet-altin/ceyrek-altin/",
        "https://www.sanalkuyumculuk.com/kategori/yatirimlik-altin-gumus/ziynet-altin/yarim-altin/",
        "https://www.sanalkuyumculuk.com/kategori/yatirimlik-altin-gumus/ziynet-altin/tam-altin/"
    ]
}

agent = "EKuyumcuAcademicResearch/1.0"
headers = {"User-Agent": agent}

def inspect_source(item):
    name, urls = item
    results = []

    try:
        with requests.Session() as session:
            session.headers.update(headers)

            robots = session.get(
                urljoin(urls[0], "/robots.txt"),
                timeout=15
            )

            if robots.status_code != 200:
                return name, results

            parser = RobotFileParser()
            parser.parse(robots.text.splitlines())

            delay = max(2, parser.crawl_delay(agent) or 0)

            for url in urls:
                if not parser.can_fetch(agent, url):
                    print(name, "DISALLOWED", url)
                    continue

                time.sleep(delay)

                response = session.get(url, timeout=20)
                print(name, response.status_code, url)

                if response.status_code in (403, 429):
                    break

                if response.status_code != 200:
                    continue

                soup = BeautifulSoup(
                    response.content,
                    "html.parser"
                )

                links = {}

                for a in soup.select("a[href]"):
                    href = urljoin(response.url, a["href"])
                    label = a.get_text(" ", strip=True)

                    if urlparse(href).netloc != urlparse(response.url).netloc:
                        continue

                    if label and parser.can_fetch(agent, href):
                        links[href] = label

                structured = []

                for script in soup.select(
                    'script[type="application/ld+json"]'
                ):
                    try:
                        structured.append(
                            json.loads(script.get_text())
                        )
                    except ValueError:
                        pass

                results.append({
                    "url": url,
                    "links": links,
                    "structured_data": structured
                })

    except requests.RequestException as error:
        print(name, str(error))

    return name, results

with ThreadPoolExecutor(max_workers=3) as executor:
    results = dict(executor.map(
        inspect_source,
        sources.items()
    ))

output = Path("data/raw/category_inspection.json")
output.write_text(
    json.dumps(results, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

for name, pages in results.items():
    print("\nSOURCE:", name)

    for page in pages:
        print("PAGE:", page["url"])
        print("LINKS:", len(page["links"]))
        print("JSON-LD:", len(page["structured_data"]))

        for url, label in page["links"].items():
            if any(word in label.lower() for word in [
                "gram", "çeyrek", "yarım", "ziynet", "tam altın"
            ]):
                print(" ", label[:100], "|", url)

print("\nSaved:", output)
