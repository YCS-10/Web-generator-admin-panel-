from collections import deque
from bs4 import BeautifulSoup
from urllib.parse import urlparse
from tenacity import retry, stop_after_attempt, wait_exponential
from .utils import to_absolute_url, same_domain

PRODUCT_HINTS = ["/product", "/item", "/p/", "/sku"]
NON_PRODUCT_HINTS = ["cart", "checkout", "login", "account", "register", "search", "archive", "blogs", "news", "about-us", "contact"]
LISTING_HINTS = ["category", "collections", "shop", "men", "women", "kids", "catalog", "all", "products", "items"]

def looks_like_product_url(url: str) -> bool:
    u = url.lower()
    return any(h in u for h in PRODUCT_HINTS) and not any(x in u for x in NON_PRODUCT_HINTS)

def looks_like_listing_url(url: str) -> bool:
    u = url.lower()
    return any(h in u for h in LISTING_HINTS) and not any(x in u for x in NON_PRODUCT_HINTS)

@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=1, max=8))
def _get_html(page, url: str) -> str:
    page.goto(url, wait_until="domcontentloaded", timeout=30000)
    page.wait_for_timeout(500)
    return page.content()

def crawl_product_urls(browser, base_url: str, max_pages: int = 80, max_products: int = 300):
    base_domain = urlparse(base_url).netloc
    q = deque([base_url])
    seen_pages = set()
    product_urls = set()
    page = browser.new_page()
    while q and len(seen_pages) < max_pages and len(product_urls) < max_products:
        url = q.popleft()
        if url in seen_pages: continue
        if urlparse(url).netloc and urlparse(url).netloc != base_domain: continue
        seen_pages.add(url)
        try:
            html = _get_html(page, url)
        except Exception: continue
        soup = BeautifulSoup(html, "lxml")
        all_links = soup.select("a[href]")
        for a in all_links:
            href = a.get("href")
            abs_url = to_absolute_url(url, href)
            if not abs_url or not same_domain(base_url, abs_url): continue
            if looks_like_product_url(abs_url):
                product_urls.add(abs_url)
                if len(product_urls) >= max_products: break
            elif looks_like_listing_url(abs_url) and abs_url not in seen_pages:
                q.append(abs_url)
    page.close()
    return sorted(list(product_urls))
