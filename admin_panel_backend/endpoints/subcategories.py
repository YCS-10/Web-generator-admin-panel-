from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List
from db import get_db_connection
import mysql.connector

router = APIRouter()

class SubcategoryBase(BaseModel):
    name: str
    category_id: int

@router.get("/subcategories", response_model=List[dict])
def get_subcategories(category_id: int = None):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    try:
        if category_id:
            cur.execute("""
                SELECT sc.id, sc.name, c.name AS category_name, sc.category_id,
                       CAST(sc.created_at AS CHAR) as created_at,
                       COUNT(p.id) AS product_count
                FROM sub_categories sc
                JOIN categories c ON sc.category_id = c.id
                LEFT JOIN products p ON p.sub_category_id = sc.id
                WHERE sc.category_id = %s
                GROUP BY sc.id, sc.name, c.name, sc.category_id, sc.created_at
                ORDER BY sc.id DESC
            """, (category_id,))
        else:
            cur.execute("""
                SELECT sc.id, sc.name, c.name AS category_name, sc.category_id,
                       CAST(sc.created_at AS CHAR) as created_at,
                       COUNT(p.id) AS product_count
                FROM sub_categories sc
                JOIN categories c ON sc.category_id = c.id
                LEFT JOIN products p ON p.sub_category_id = sc.id
                GROUP BY sc.id, sc.name, c.name, sc.category_id, sc.created_at
                ORDER BY sc.id DESC
            """)
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()

@router.post("/subcategories")
def add_subcategory(subcat: SubcategoryBase):
    if not subcat.name.strip():
        raise HTTPException(status_code=400, detail="Subcategory name cannot be empty")
        
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            "INSERT INTO sub_categories (name, category_id) VALUES (%s, %s)",
            (subcat.name, subcat.category_id)
        )
        conn.commit()
        return {"message": f"Subcategory '{subcat.name}' added successfully", "id": cur.lastrowid}
    except mysql.connector.Error as err:
        raise HTTPException(status_code=500, detail=str(err))
    finally:
        cur.close()
        conn.close()

@router.delete("/subcategories/{subcategory_id}")
def delete_subcategory(subcategory_id: int):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("DELETE FROM sub_categories WHERE id=%s", (subcategory_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Subcategory not found")
        conn.commit()
        return {"message": "Subcategory deleted successfully"}
    finally:
        cur.close()
        conn.close()

@router.post("/subcategories/bulk-delete")
def bulk_delete_subcategories(ids: List[int]):
    if not ids:
        raise HTTPException(status_code=400, detail="No IDs provided")
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        placeholders = ",".join(["%s"] * len(ids))
        cur.execute(f"DELETE FROM sub_categories WHERE id IN ({placeholders})", tuple(ids))
        conn.commit()
        return {"message": f"Deleted {cur.rowcount} subcategories"}
    finally:
        cur.close()
        conn.close()

from typing import Optional
