import json
from pathlib import Path
from decimal import Decimal

raw = Path("data/raw")
records = json.loads(
    (raw / "product_inspection.json").read_text(encoding="utf-8-sig")
)

sellers = {
    "tugrul_kuyumcu": "Tuğrul Kuyumcu",
    "tugrul_altin": "Tuğrul Altın",
    "sanal_kuyumculuk": "Sanal Kuyumculuk"
}

def category_of(name):
    name = name.lower()

    if "çeyrek" in name:
        return "Çeyrek Altın"
    if "yarım" in name:
        return "Yarım Altın"
    if "tam altın" in name:
        return "Tam Altın"
    if "gram" in name:
        return "Gram Altın"

    return None

results = []

for record in records:
    source = record["source"]
    name = record["name"] or ""
    category = category_of(name)

    if not category:
        continue

    price = None
    currency = None
    availability = None
    payment_type = "unknown"
    extraction_method = None

    if source == "tugrul_altin":
        meta = record["price_metadata"]
        price = meta.get("price")
        currency = meta.get("priceCurrency")
        extraction_method = "metadata"
        payment_type = "regular"

    else:
        for product in record["structured_products"]:
            offers = product.get("offers", [])

            if isinstance(offers, dict):
                offers = [offers]

            for offer in offers:
                if offer.get("price") is not None:
                    price = offer["price"]
                    currency = offer.get("priceCurrency")
                    availability = offer.get("availability")
                    extraction_method = "json_ld"
                    break

            if price is not None:
                break

        if source == "sanal_kuyumculuk":
            payment_type = "bank_transfer"

    if price is None or currency != "TRY":
        continue

    price = Decimal(str(price))

    if not price.is_finite() or price <= 0:
        continue

    results.append({
        "source": source,
        "seller": sellers[source],
        "name": name,
        "category": category,
        "price": float(price),
        "currency": currency,
        "payment_type": payment_type,
        "availability": availability,
        "extraction_method": extraction_method,
        "source_url": record["source_url"],
        "observed_at": record["observed_at"],
        "synthetic": False,
        "validation_status": "pending"
    })

ahlatci = json.loads(
    (raw / "ahlatci_products.json").read_text(encoding="utf-8-sig")
)

for product in ahlatci:
    results.append({
        **product,
        "category": "Gram Altın",
        "payment_type": "regular",
        "extraction_method": "embedded_json",
        "validation_status": "pending"
    })

output = Path("data/processed/real_offer_candidates.json")
output.parent.mkdir(parents=True, exist_ok=True)

output.write_text(
    json.dumps(results, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

print(f"{'SELLER':22} {'CATEGORY':18} {'PRICE':>12} PAYMENT")
print("-" * 75)

for item in results:
    print(
        f"{item['seller']:22} "
        f"{item['category']:18} "
        f"{item['price']:12.2f} "
        f"{item['payment_type']}"
    )

print("\nTOTAL RECORDS:", len(results))
print("TOTAL SOURCES:", len(set(r["source"] for r in results)))
print("SAVED:", output)
