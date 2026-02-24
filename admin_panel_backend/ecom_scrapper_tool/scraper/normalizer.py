from .utils import pick_first, parse_price, normalize_whitespace

def map_raw_to_csv_row(raw: dict) -> dict:
    jsonld = raw.get("jsonld_product") or {}

    # ── Name ──────────────────────────────────────────────────────────
    name = pick_first(
        jsonld.get("name"),
        raw.get("h1"),
        raw.get("meta", {}).get("og:title"),
        raw.get("page_title")
    )
    name = normalize_whitespace(name or "")

    # ── Image ─────────────────────────────────────────────────────────
    jsonld_image = jsonld.get("image")
    if isinstance(jsonld_image, list):
        jsonld_image = jsonld_image[0] if jsonld_image else None
    image_url = pick_first(
        jsonld_image,
        raw.get("meta", {}).get("og:image"),
        (raw.get("images") or [None])[0]
    )

    # ── Description — 4-level priority chain ──────────────────────────
    # 1. JSON-LD structured data description (most reliable)
    # 2. HTML body (product description div/section scraped from DOM)
    # 3. og:description meta tag
    # 4. Standard meta description tag (already embedded in html_description fallback)
    raw_desc = pick_first(
        jsonld.get("description"),
        raw.get("html_description"),          # <── NEW
        raw.get("meta", {}).get("og:description")
    )
    description = normalize_whitespace(raw_desc or "")

    # ── Price ─────────────────────────────────────────────────────────
    special = None
    offers = jsonld.get("offers")
    if isinstance(offers, list) and offers:
        offers = offers[0]
    if isinstance(offers, dict):
        special = parse_price(offers.get("price"))
    
    # If JSON-LD price not found, try the fallback price from CSS/meta extraction
    if special is None and raw.get("fallback_price"):
        special = parse_price(raw["fallback_price"])
    
    mrp = special if special is not None else 0.00

    return {
        "name":          name[:255],
        "title":         name[:255],
        "mrp":           float(mrp),
        "special_price": float(special) if special is not None else None,
        "stock_count":   10,
        "stock_status":  "In Stock",
        "image_url":     (image_url[:500] if isinstance(image_url, str) else None),
        "description":   description,
    }
