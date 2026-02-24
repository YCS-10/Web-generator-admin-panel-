import re
import requests
from urllib.parse import urlparse, urljoin
from decimal import Decimal, InvalidOperation

PRICE_CLEAN_RE = re.compile(r"[^\d.,]")

def to_absolute_url(base_url: str, href: str) -> str:
    if not href:
        return ""
    return urljoin(base_url, href)

def same_domain(url_a: str, url_b: str) -> bool:
    try:
        return urlparse(url_a).netloc == urlparse(url_b).netloc
    except Exception:
        return False

def normalize_whitespace(text: str) -> str:
    if not text:
        return ""
    return " ".join(text.split()).strip()

def parse_price(value: str):
    if value is None:
        return None
    s = str(value).strip()
    if not s:
        return None
    
    # Remove common artifacts
    s = s.replace("?", "").strip()
    
    # If multiple numbers exist (e.g., "Was $100 Now $80"), 
    # we want to try and find the most relevant one (usually the last/current price).
    # We find all groups of digits with optional decimals
    matches = re.findall(r"[\d.,]+", s)
    if not matches:
        return None
    
    # Use the last match as it's often the 'current' price if both 'was/now' are present
    s = matches[-1]
    
    # Standardize separator (ensure we only have digits and one decimal point)
    s = s.replace(",", "")
    if s.count(".") > 1:
        # Malformed price with multiple dots, try to take only up to the first two decimal places
        parts = s.split(".")
        s = f"{parts[0]}.{parts[1][:2]}"
        
    try:
        d = Decimal(s)
        return d.quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        return None

def pick_first(*vals):
    for v in vals:
        if v is None:
            continue
        if isinstance(v, str) and not v.strip():
            continue
        return v
    return None

def check_url_accessibility(url: str) -> bool:
    if not url:
        return False
    try:
        response = requests.head(url, timeout=5, allow_redirects=True)
        return response.status_code == 200
    except Exception:
        try:
            # Fallback to GET if HEAD fails
            response = requests.get(url, timeout=5, allow_redirects=True, stream=True)
            return response.status_code == 200
        except Exception:
            return False
