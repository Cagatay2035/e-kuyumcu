import json
import re
import time
import requests
from pathlib import Path
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser
from concurrent.futures import ThreadPoolExecutor

sources = {
    "n11": [
        "https://www.n11.com/altin-ve-gumus/kulce-altin"
    ],
    "trendyol": [
        "https://www.trendyol.com/1-gram-24-ayar-altin-y-s89058"
    ],
    "akakce": [
        "https://www.akakce.com/gram-altin.html",
        "https://www.akakce.com/ceyrek-altin.html"
    ]
}

agent = "EKuyumcuAcademicResearch/1.0"

pattern = re.compile(
    r"gram|kulce|külçe|ceyrek|çeyrek|"
    r"yarim|yarım|ziynet|tam.altin|tam.altın|bilezik",
    re.I
)

def inspect(item):
    source, urls = item
    results = []

    try:
        with requests.Session() as session:
            session.headers["User-Agent"] = agent

            robots = session.get(
                urljoin(urls[0], "/robots.txt"),
                timeout=15
            )

            if robots.status_code != 200:
                print(source, "ROBOTS", robots.status_code)
                return source, results

            parser = RobotFileParser()
            parser.parse(robots.text.splitlines())

            delay = max(3, parser.crawl_delay(agent) or 0)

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

                print(source, "HTTP", response.status_code, url)

                if response.status_code in (403, 429):
                    break

                if response.status_code != 200:
                    continue

                soup = BeautifulSoup(
                    response.content, "html.parser"
                )

                links = {}

                for a in soup.select("a[href]"):
                    href = urljoin(url, a["href"])
                    label = a.get_text(" ", strip=True)

                    if urlparse(href).netloc != urlparse(url).netloc:
                        continue

                    if not pattern.search(href + " " + label):
                        continue

                    if not parser.can_fetch(agent, href):
                        continue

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
        print(source, str(error))

    return source, results

with ThreadPoolExecutor(max_workers=3) as executor:
    results = dict(executor.map(inspect, sources.items()))

output = Path("data/raw/marketplace_inspection.json")

output.write_text(
    json.dumps(results, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

for source, pages in results.items():
    print("\nSOURCE:", source)

    for page in pages:
        print("PAGE:", page["url"])
        print("LINKS:", len(page["links"]))
        print("JSON-LD:", len(page["structured_data"]))

        for url, label in list(page["links"].items())[:30]:
            print(label[:100], "|", url)

print("\nSAVED:", output)
