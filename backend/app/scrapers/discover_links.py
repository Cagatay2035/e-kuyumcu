import json
import re
import requests
from bs4 import BeautifulSoup
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin, urlparse
from urllib.robotparser import RobotFileParser
from pathlib import Path

sources = {
    "tugrul_kuyumcu": "https://tugrulkuyumcu.com/",
    "tugrul_altin": "https://www.tugrulaltin.com/",
    "sanal_kuyumculuk": "https://www.sanalkuyumculuk.com/",
    "ssy_kuyumculuk": "https://sykuyumculuk.com/",
    "rns_gold": "https://www.rnsgold.com/",
    "trendyol": "https://www.trendyol.com/",
    "n11": "https://www.n11.com/",
    "akakce": "https://www.akakce.com/"
}

agent = "EKuyumcuAcademicResearch/1.0"
headers = {"User-Agent": agent}

pattern = re.compile(
    r"gram.alt[ıi]n|gram-altin|kulce|külçe|"
    r"ceyrek|çeyrek|yarim|yarım|tam.alt[ıi]n|"
    r"ziynet|sarrafiye|bilezik|24.ayar|22.ayar",
    re.I
)

def discover(item):
    name, url = item
    try:
        robots = requests.get(
            urljoin(url, "/robots.txt"),
            headers=headers,
            timeout=15
        )

        if robots.status_code != 200:
            return name, []

        parser = RobotFileParser()
        parser.parse(robots.text.splitlines())

        if not parser.can_fetch(agent, url):
            return name, []

        response = requests.get(url, headers=headers, timeout=20)
        response.raise_for_status()

        soup = BeautifulSoup(response.content, "html.parser")
        found = {}

        for link in soup.select("a[href]"):
            href = urljoin(response.url, link["href"])
            label = link.get_text(" ", strip=True)

            if urlparse(href).netloc != urlparse(response.url).netloc:
                continue

            if not pattern.search(href + " " + label):
                continue

            if not parser.can_fetch(agent, href):
                continue

            found[href] = {
                "url": href,
                "label": label
            }

        return name, list(found.values())

    except Exception as error:
        print(name, str(error))
        return name, []

with ThreadPoolExecutor(max_workers=4) as executor:
    results = dict(executor.map(discover, sources.items()))

output = Path("data/raw/discovered_links.json")
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(
    json.dumps(results, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

for name, links in results.items():
    print(f"\n{name}: {len(links)} links")
    for link in links[:15]:
        print(" ", link["label"], "|", link["url"])

print("\nTOTAL:", sum(len(x) for x in results.values()))
print("Saved:", output)
