import argparse
import json
import urllib.request
import urllib.error

parser = argparse.ArgumentParser()
parser.add_argument("--api", required=True)
parser.add_argument("--confirm-demo", action="store_true")
args = parser.parse_args()

if not args.confirm_demo:
    parser.error("Use --confirm-demo only on a separate local demo installation.")

BASE = args.api.rstrip("/") + "/api"
PASSWORD = "DemoTest123!"

def request(method, path, data=None, token=None):
    headers = {"Content-Type": "application/json"}

    if token:
        headers["Authorization"] = "Bearer " + token

    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(data).encode() if data is not None else None,
        headers=headers,
        method=method
    )

    with urllib.request.urlopen(req, timeout=30) as response:
        return json.loads(response.read())

def account(email, role, first_name, last_name, name=""):
    try:
        result = request("POST", "/register", {
            "email": email,
            "password": PASSWORD,
            "role": role,
            "first_name": first_name,
            "last_name": last_name,
            "name": name
        })
        print("Created:", email)
    except urllib.error.HTTPError as error:
        if error.code != 409:
            raise

        result = request("POST", "/login", {
            "email": email,
            "password": PASSWORD
        })
        print("Existing account:", email)

    if result["role"] != role:
        raise RuntimeError("Unexpected account role")

    return result["token"]

def main():
    request("GET", "/health")

    account(
        "buyer@example.test",
        "buyer",
        "Demo",
        "Buyer"
    )

    seller = account(
        "seller@example.test",
        "seller",
        "Demo",
        "Seller",
        "Demo Kuyumculuk"
    )

    profile = request("GET", "/seller", token=seller)

    if not profile["offers"]:
        catalog = request("GET", "/catalog")

        product = next(
            (p for p in catalog if p["category"] == "Gram Altın"),
            None
        )

        if product:
            request("PUT", "/seller/offer", {
                "product_id": product["id"],
                "price": 6000,
                "active": False
            }, seller)
            print("Inactive demo offer created.")
        else:
            print("No gram gold product available. Offer creation skipped.")
    else:
        print("Existing seller offers preserved.")

    print()
    print("Demo buyer: buyer@example.test")
    print("Demo seller: seller@example.test")
    print("Password:", PASSWORD)
    print("Use these accounts only in a separate local demo installation.")

if __name__ == "__main__":
    main()
