from fastapi import APIRouter, Depends
from db import get_db_connection
from typing import Dict

router = APIRouter()

@router.get("/stats")
def get_stats():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("SELECT COUNT(*) FROM categories")
        total_categories = cur.fetchone()[0]

        cur.execute("SELECT COUNT(*) FROM sub_categories")
        total_subcategories = cur.fetchone()[0]

        cur.execute("SELECT COUNT(*) FROM products")
        total_products = cur.fetchone()[0]

        # Fetch distribution for graphs
        cur.execute("""
            SELECT c.name, COUNT(p.id) as count 
            FROM categories c 
            LEFT JOIN sub_categories sc ON c.id = sc.category_id 
            LEFT JOIN products p ON sc.id = p.sub_category_id 
            GROUP BY c.id
        """)
        distribution = cur.fetchall()
        chart_data = [{"name": row[0], "value": row[1]} for row in distribution]

        return {
            "categories": total_categories,
            "subcategories": total_subcategories,
            "products": total_products,
            "category_distribution": chart_data,
            "active_sites": 14 
        }
    finally:
        cur.close()
        conn.close()
