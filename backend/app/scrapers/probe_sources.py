import requests
from bs4 import BeautifulSoup
from concurrent.futures import ThreadPoolExecutor
from urllib.robotparser import RobotFileParser
from urllib.parse import urljoin

sources = {
    "Ahlatci": "https://www.ahlatcistore.com.tr/",
    "Tugrul Kuyumcu": "https://tugrulkuyumcu.com/",
    "Tugrul Altin": "https://www.tugrulaltin.com/",
    "Sanal Kuyumculuk": "https://www.sanalkuyumculuk.com/",
    "SSY Kuyumculuk": "https://sykuyumculuk.com/",
    "RNS Gold": "https://www.rnsgold.com/",
    "Trendyol": "https://www.trendyol.com/",
    "Hepsiburada": "https://www.hepsiburada.com/",
    "n11": "https://www.n11.com/",
    "PttAVM": "https://www.pttavm.com/",
    "Akakce": "https://www.akakce.com/",
    "Cimri": "https://www.cimri.com/"
}

agent = "EKuyumcuAcademicResearch/1.0"
headers = {"User-Agent": agent}

def probe(item):
    name, url = item
    try:
        robots_url = urljoin(url, "/robots.txt")
        robots = requests.get(robots_url, headers=headers, timeout=12)
        if robots.status_code != 200:
            return name, "ROBOTS_REVIEW", robots.status_code, 0, 0

        parser = RobotFileParser()
        parser.parse(robots.text.splitlines())

        if not parser.can_fetch(agent, url):
            return name, "DISALLOWED", "-", 0, 0

        response = requests.get(url, headers=headers, timeout=15)
        soup = BeautifulSoup(response.content, "html.parser")
        jsonld = len(soup.select('script[type="application/ld+json"]'))
        links = len(soup.select("a[href]"))

        return name, "REVIEW", response.status_code, jsonld, links

    except Exception as error:
        return name, type(error).__name__, "-", 0, 0

print(f"{'SOURCE':22} {'STATUS':22} {'HTTP':6} {'JSON-LD':9} LINKS")
print("-" * 75)

with ThreadPoolExecutor(max_workers=6) as executor:
    for name, status, http, jsonld, links in executor.map(probe, sources.items()):
        print(f"{name:22} {status:22} {str(http):6} {jsonld:<9} {links}")

