import json
import re
from bs4 import BeautifulSoup
from tenacity import retry, stop_after_attempt, wait_exponential
from .utils import normalize_whitespace

_BLOCK_TYPES = {"image", "media", "font", "stylesheet"}

def _enable_fast_mode(page):
    try:
        page.unroute("**/*")
    except Exception: pass
    page.route("**/*", lambda route, request: route.abort() if request.resource_type in _BLOCK_TYPES else route.continue_())

@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=1, max=8))
def _get_html(page, url: str) -> str:
    page.goto(url, wait_until="domcontentloaded", timeout=30000)
    return page.content()

def extract_jsonld_product(soup: BeautifulSoup):
    scripts = soup.select('script[type="application/ld+json"]')
    for s in scripts:
        txt = (s.get_text() or "").strip()
        if not txt: continue
        try:
            data = json.loads(txt)
        except Exception: continue
        candidates = data if isinstance(data, list) else [data]
        for obj in candidates:
            if not isinstance(obj, dict): continue
            if "@graph" in obj and isinstance(obj["@graph"], list):
                for g in obj["@graph"]:
                    if str(g.get("@type", "")).lower() == "product": return g
            t = obj.get("@type")
            if isinstance(t, list):
                if any(str(x).lower() == "product" for x in t): return obj
            elif str(t).lower() == "product": return obj
    return None

def _find_price_fallback(soup: BeautifulSoup):
    selectors = [
        '.price', '.product-price', '.amount', '.money', '[itemprop="price"]',
        '.current-price', '.special-price', '#priceblock_ourprice', '#priceblock_dealprice',
        '.price-item--sale', '.price__regular', '.product-single__price',
        '[data-price]', '[data-product-price]', '.offer-price', '.sale-price',
        '.pdp-price', '.product-info-price', '.price-value'
    ]
    for selector in selectors:
        element = soup.select_one(selector)
        if element:
            # Some sites put price in data attributes
            price_text = element.get("data-price") or element.get("data-product-price") or element.get("content")
            if not price_text:
                price_text = normalize_whitespace(element.get_text())
            if price_text: return price_text
    return None

def extract_raw_product(browser, product_url: str) -> dict:
    page = browser.new_page()
    try:
        page.goto(product_url, wait_until="networkidle", timeout=30000)
        # Wait for JS frameworks to finish rendering dynamic content (prices, images)
        page.wait_for_timeout(2000)
        html = page.content()
    except Exception:
        # Fallback: try domcontentloaded if networkidle times out
        try:
            page.goto(product_url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(3000)
            html = page.content()
        except Exception:
            page.close()
            raise
    finally:
        try:
            page.close()
        except Exception:
            pass
    soup = BeautifulSoup(html, "lxml")
    jsonld_product = extract_jsonld_product(soup)
    fallback_price = _find_price_fallback(soup)
    is_valid = (jsonld_product is not None) or (fallback_price is not None)

    # Try to find price in meta tags if JSON-LD and fallback fail
    if not is_valid:
        meta_price = (
            soup.select_one('meta[property="product:price:amount"]') or
            soup.select_one('meta[name="twitter:data1"]') or
            soup.select_one('meta[property="og:price:amount"]')
        )
        if meta_price:
            fallback_price = meta_price.get("content")
            is_valid = True

    images = []
    seen_images = set()
    for img in soup.select("img"):
        src = img.get("src") or img.get("data-src") or img.get("srcset")
        if src and "data:image" not in src:
            if " " in src and "," in src:
                src = src.split(",")[0].strip().split(" ")[0].strip()
            
            # Basic normalization for uniqueness check
            clean_src = src.split("?")[0].split("#")[0]
            if clean_src not in seen_images:
                images.append(src)
                seen_images.add(clean_src)

    return {
        "product_url": product_url,
        "is_valid_product": is_valid,
        "fallback_price": fallback_price,
        "page_title": normalize_whitespace((soup.title.get_text() if soup.title else "")),
        "h1": normalize_whitespace(soup.select_one("h1").get_text() if soup.select_one("h1") else ""),
        "meta": {
            "og:title": soup.select_one('meta[property="og:title"]').get("content") if soup.select_one('meta[property="og:title"]') else None,
            "og:image": soup.select_one('meta[property="og:image"]').get("content") if soup.select_one('meta[property="og:image"]') else None,
            "og:description": soup.select_one('meta[property="og:description"]').get("content") if soup.select_one('meta[property="og:description"]') else None,
        },
        "jsonld_product": jsonld_product,
        "images": images[:50],
    }
