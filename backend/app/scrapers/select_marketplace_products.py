import json
import re
from pathlib import Path
from urllib.parse import urlparse, parse_qs

data = json.loads(
    Path("data/raw/marketplace_inspection.json")
    .read_text(encoding="utf-8-sig")
)

results = {}

excluded = re.compile(
    r"kolye|bileklik|kupe|küpe|yuzuk|yüzük|"
    r"gumus|gümüş|bakir|bakır|"
    r"altinli|altınlı|"
    r"\d+[- ]adet|"
    r"\d+[- ]x[- ]\d+",
    re.I
)

one_gram = re.compile(
    r"(?<!\d)1[- ]*(?:gram|gr|g)(?=[-\s/]|$)",
    re.I
)

for source, pages in data.items():
    for page in pages:
        for url, label in page["links"].items():
            parsed = urlparse(url)
            path = parsed.path.lower()

            if source == "n11" and "/urun/" not in path:
                continue

            if source == "trendyol" and not re.search(
                r"-p-\d+", path
            ):
                continue

            if source not in ("n11", "trendyol"):
                continue

            if excluded.search(path):
                continue

            if not one_gram.search(path):
                continue

            if not any(x in path for x in [
                "altin", "altın"
            ]):
                continue

            if not any(x in path for x in [
                "24-ayar", "995", "999"
            ]):
                continue

            merchant_id = parse_qs(
                parsed.query
            ).get("merchantId", [None])[0]

            purity = None

            if re.search(r"999[-.]9", path):
                purity = 0.9999
            elif re.search(r"(?<!\d)995(?!\d)", path):
                purity = 0.995

            results[url] = {
                "source": source,
                "source_url": url,
                "listing_text": label,
                "merchant_id": merchant_id,
                "category": "Gram Altın",
                "weight": 1,
                "carat": 24,
                "purity_candidate": purity,
                "validation_status": "pending"
            }

records = list(results.values())

output = Path("data/processed/marketplace_candidates.json")

output.write_text(
    json.dumps(records, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

for record in records:
    print(
        record["source"],
        "| merchant:", record["merchant_id"],
        "| purity:", record["purity_candidate"],
        "|", record["source_url"]
    )

print("\nTOTAL:", len(records))

for source in ("n11", "trendyol"):
    print(
        source,
        sum(r["source"] == source for r in records)
    )

print("SAVED:", output)
