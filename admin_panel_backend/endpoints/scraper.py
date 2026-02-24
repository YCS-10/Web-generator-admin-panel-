from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from typing import List, Optional
import os
import sys
import io
import asyncio
import pandas as pd
from playwright.sync_api import sync_playwright

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ecom_scrapper_tool.scraper.crawler import crawl_product_urls
from ecom_scrapper_tool.scraper.extractor import extract_raw_product
from ecom_scrapper_tool.scraper.normalizer import map_raw_to_csv_row
from ecom_scrapper_tool.scraper.utils import check_url_accessibility
from db import get_db_connection

router = APIRouter()


# ─────────────────────────────────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────────────────────────────────

def get_or_create_category(cur, conn, name: str) -> int:
    """Return category id, creating it if it doesn't exist."""
    cur.execute("SELECT id FROM categories WHERE name = %s", (name,))
    row = cur.fetchone()
    if row:
        return row[0]
    cur.execute("INSERT INTO categories (name) VALUES (%s)", (name,))
    conn.commit()
    return cur.lastrowid


def get_or_create_subcategory(cur, conn, name: str, category_id: int) -> int:
    """Return subcategory id, creating it if it doesn't exist."""
    cur.execute(
        "SELECT id FROM sub_categories WHERE name = %s AND category_id = %s",
        (name, category_id)
    )
    row = cur.fetchone()
    if row:
        return row[0]
    cur.execute(
        "INSERT INTO sub_categories (name, category_id) VALUES (%s, %s)",
        (name, category_id)
    )
    conn.commit()
    return cur.lastrowid


def is_product_duplicate(cur, product_reference: str) -> bool:
    """Check if a product with the same reference already exists."""
    cur.execute("SELECT id FROM products WHERE product_reference = %s", (product_reference,))
    return cur.fetchone() is not None


def save_product_to_db(cur, conn, product: dict, subcategory_id: int, product_reference: str):
    """Insert one product into the products table."""
    cur.execute("""
        INSERT INTO products
            (sub_category_id, name, title, description,
             mrp, special_price, stock_count, stock_status,
             image_url, product_reference)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
    """, (
        subcategory_id,
        product.get('name', 'Unknown')[:255],
        product.get('title', 'Unknown')[:255],
        product.get('description', ''),
        float(product.get('mrp', 0.0)),
        float(product.get('special_price') or product.get('mrp', 0.0)),
        product.get('stock_count', 10),
        product.get('stock_status', 'In Stock'),
        (product.get('image_url') or '')[:500],
        product_reference[:500] if product_reference else None
    ))
    conn.commit()


# ─────────────────────────────────────────────────────────────────────────
# SYNC SCRAPING FUNCTIONS (run in a thread to avoid blocking FastAPI)
# ─────────────────────────────────────────────────────────────────────────

def _run_scrape_sync(url: str, max_pages: int, max_products: int):
    """Sync function that does the actual Playwright scraping."""
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            urls = crawl_product_urls(browser, url.strip(), max_pages, max_products)
            print(f"Found {len(urls)} product URLs")
            if not urls:
                return results

            for i, product_url in enumerate(urls):
                try:
                    print(f"Extracting {i+1}/{len(urls)}: {product_url}")
                    raw = extract_raw_product(browser, product_url)
                    if not raw.get("is_valid_product", True):
                        print(f"Skipping invalid product: {product_url}")
                        continue
                    row = map_raw_to_csv_row(raw)
                    
                    # ── Filters ───────────────────────────────────────
                    if row.get("mrp", 0) == 0:
                        print(f"Skipping product with 0 MRP: {product_url}")
                        continue
                    
                    img_url = row.get("image_url")
                    if not img_url or not img_url.startswith("http"):
                        print(f"Skipping product with invalid image URL: {img_url}")
                        continue

                    # Note: We don't check for DB duplicates here as this is just the 'run' endpoint
                    # that returns results without saving to DB directly (the 'save' endpoint does that).
                    # However, the batch scraper does save directly, so we'll check there.

                    row["product_reference"] = product_url
                    results.append(row)
                except Exception as e:
                    print(f"Error extracting {product_url}: {e}")
        finally:
            browser.close()
    return results


def _run_batch_scrape_sync(rows, max_pages, max_products, conn, cur):
    """Sync function that scrapes multiple URLs from a batch CSV."""
    summary = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        try:
            for row in rows:
                cat_name   = row["category"]
                sub_name   = row["sub_category"]
                target_url = row["url"]

                row_result = {
                    "category":       cat_name,
                    "sub_category":   sub_name,
                    "url":            target_url,
                    "status":         "pending",
                    "products_saved": 0,
                    "errors":         []
                }

                # ── Get / create hierarchy ─────────────────────────
                try:
                    cat_id = get_or_create_category(cur, conn, cat_name)
                    sub_id = get_or_create_subcategory(cur, conn, sub_name, cat_id)
                except Exception as e:
                    row_result["status"] = "error"
                    row_result["errors"].append(f"DB hierarchy error: {e}")
                    summary.append(row_result)
                    continue

                # ── Crawl product URLs ─────────────────────────────
                try:
                    product_urls = crawl_product_urls(
                        browser, target_url, max_pages, max_products
                    )
                except Exception as e:
                    row_result["status"] = "error"
                    row_result["errors"].append(f"Crawler error: {e}")
                    summary.append(row_result)
                    continue

                if not product_urls:
                    row_result["status"] = "no_products"
                    summary.append(row_result)
                    continue

                # ── Extract & save each product ────────────────────
                saved = 0
                for purl in product_urls:
                    try:
                        raw = extract_raw_product(browser, purl)
                        if not raw.get("is_valid_product", True):
                            continue
                        product = map_raw_to_csv_row(raw)
                        
                        # ── Filters ───────────────────────────────────
                        if product.get("mrp", 0) == 0:
                            print(f"Skipping product with 0 MRP: {purl}")
                            continue
                        
                        img_url = product.get("image_url")
                        if not img_url or not img_url.startswith("http"):
                            print(f"Skipping product with invalid image URL: {img_url}")
                            continue

                        if is_product_duplicate(cur, purl):
                            print(f"Skipping duplicate product: {purl}")
                            continue

                        save_product_to_db(cur, conn, product, sub_id, purl)
                        saved += 1
                    except Exception as e:
                        row_result["errors"].append(f"{purl}: {e}")

                row_result["status"] = "done"
                row_result["products_saved"] = saved
                summary.append(row_result)

        finally:
            browser.close()

    return summary


# ─────────────────────────────────────────────────────────────────────────
# SINGLE URL SCRAPER
# ─────────────────────────────────────────────────────────────────────────

class ScrapeRequest(BaseModel):
    url: str
    max_pages: int = 3
    max_products: int = 20
    subcategory_id: int


@router.post("/scraper/run")
async def run_scraper(request: ScrapeRequest):
    print(f"Scraper started for URL: {request.url}")
    try:
        # Run sync Playwright in a thread so it doesn't block FastAPI
        results = await asyncio.to_thread(
            _run_scrape_sync, request.url, request.max_pages, request.max_products
        )
        print(f"Scraping complete. Found {len(results)} valid products.")
        return {"message": "Scraping complete", "products": results}
    except Exception as e:
        print(f"Scraper error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


class SaveScrapedRequest(BaseModel):
    subcategory_id: int
    products: List[dict]


@router.post("/scraper/save")
def save_scraped_data(request: SaveScrapedRequest):
    conn = get_db_connection()
    cur = conn.cursor()
    count = 0
    errors = []
    try:
        for product in request.products:
            try:
                ref = product.get('product_reference', '')
                save_product_to_db(cur, conn, product, request.subcategory_id, ref)
                count += 1
            except Exception as e:
                errors.append(str(e))
        conn.commit()
        return {"message": f"Saved {count} products", "errors": errors}
    finally:
        cur.close()
        conn.close()


# ─────────────────────────────────────────────────────────────────────────
# BATCH CSV SCRAPER
# ─────────────────────────────────────────────────────────────────────────

@router.post("/scraper/batch")
async def batch_scrape(
    file: UploadFile = File(...),
    max_pages: int = Form(1),
    max_products: int = Form(10)
):
    """
    Upload a CSV with columns: Category, Sub_category, URL
    The system will:
      1. Preprocess (strip whitespace from all cells)
      2. Find or create category + subcategory in DB
      3. Scrape each URL with Playwright
      4. Save products with product_reference = scraped product page URL
      5. Return a per-row summary
    """
    # ── Read & preprocess CSV ──────────────────────────────────────────
    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {e}")

    # Normalise column names — strip & lower
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]

    required = {"category", "sub_category", "url"}
    missing = required - set(df.columns)
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Missing CSV columns: {', '.join(missing)}. Expected: Category, Sub_category, URL"
        )

    # Strip whitespace from every string cell
    df = df.map(lambda v: v.strip() if isinstance(v, str) else v)
    # Drop rows where any required column is empty
    df = df.dropna(subset=["category", "sub_category", "url"])
    df = df[df["url"].str.startswith("http")]   # basic URL sanity check

    if df.empty:
        raise HTTPException(status_code=400, detail="CSV has no valid rows after preprocessing.")

    # ── Determine unique (category, sub_category, url) rows ───────────
    rows = df[["category", "sub_category", "url"]].drop_duplicates().to_dict("records")

    conn = get_db_connection()
    cur = conn.cursor()

    try:
        # Run sync Playwright in a thread so it doesn't block FastAPI
        summary = await asyncio.to_thread(
            _run_batch_scrape_sync, rows, max_pages, max_products, conn, cur
        )
    finally:
        cur.close()
        conn.close()

    total_saved = sum(r["products_saved"] for r in summary)
    return {
        "message": f"Batch complete. Total products saved: {total_saved}",
        "total_saved": total_saved,
        "results": summary
    }
