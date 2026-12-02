import json
import re
from datetime import datetime, timezone
from pathlib import Path

import requests
from bs4 import BeautifulSoup


BASE_URL = "https://www.ahlatcistore.com.tr"


def scrape_product(slug):
    url = f"{BASE_URL}/urun/{slug}"

    response = requests.get(url, timeout=30)
    response.raise_for_status()

    soup = BeautifulSoup(response.content, "html.parser")
    decoder = json.JSONDecoder()

    for script in soup.find_all("script"):
        text = script.string or ""
        match = re.search(r"self\.__next_f\.push\((.*)\)\s*;?$", text, re.S)

        if not match:
            continue

        try:
            payload = json.loads(match.group(1))
        except json.JSONDecodeError:
            continue

        if len(payload) < 2 or not isinstance(payload[1], str):
            continue

        content = payload[1]

        for m in re.finditer(r"\{", content):
            try:
                obj, _ = decoder.raw_decode(content[m.start():])
            except json.JSONDecodeError:
                continue

            if (
                isinstance(obj, dict)
                and obj.get("slug") == slug
                and "price" in obj
                and "attributes" in obj
            ):
                attributes = obj["attributes"]

                return {
                    "source": "ahlatci",
                    "source_product_id": obj["id"],
                    "seller": "Ahlatci Store",
                    "name": obj["name"],
                    "category": obj["categoryName"],
                    "price": obj["price"],
                    "bank_transfer_price": obj.get("bankTransferPrice"),
                    "currency": "TRY",
                    "weight": attributes.get("A\u011f\u0131rl\u0131k"),
                    "carat": attributes.get("Ayar"),
                    "purity": attributes.get("Safl\u0131k"),
                    "in_stock": obj.get("inStock"),
                    "source_url": url,
                    "observed_at": datetime.now(timezone.utc).isoformat(),
                    "synthetic": False
                }

    raise ValueError(f"Product data not found: {slug}")


if __name__ == "__main__":
    product = scrape_product("24-ayar-1g-altin")

    output_dir = Path(__file__).resolve().parents[4] / "data" / "raw"
    output_dir.mkdir(parents=True, exist_ok=True)

    output_file = output_dir / "ahlatci_products.json"

    output_file.write_text(
        json.dumps([product], indent=2, ensure_ascii=False),
        encoding="utf-8"
    )

    print(json.dumps(product, indent=2, ensure_ascii=False))
    print(f"\nSaved to: {output_file}")
