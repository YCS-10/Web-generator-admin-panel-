from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List
from db import get_db_connection
import mysql.connector

router = APIRouter()

class CategoryBase(BaseModel):
    name: str

class Category(CategoryBase):
    id: int
    created_at: str

@router.get("/categories", response_model=List[dict])
def get_categories():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    try:
        cur.execute("SELECT id, name, CAST(created_at AS CHAR) as created_at FROM categories ORDER BY id DESC")
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()

@router.post("/categories")
def add_category(category: CategoryBase):
    if not category.name.strip():
        raise HTTPException(status_code=400, detail="Category name cannot be empty")
        
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("INSERT INTO categories (name) VALUES (%s)", (category.name,))
        conn.commit()
        return {"message": f"Category '{category.name}' added successfully", "id": cur.lastrowid}
    except mysql.connector.Error as err:
        raise HTTPException(status_code=500, detail=str(err))
    finally:
        cur.close()
        conn.close()

@router.delete("/categories/{category_id}")
def delete_category(category_id: int):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("DELETE FROM categories WHERE id=%s", (category_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Category not found")
        conn.commit()
        return {"message": "Category deleted successfully"}
    finally:
        cur.close()
        conn.close()

@router.post("/categories/bulk-delete")
def bulk_delete_categories(ids: List[int]):
    if not ids:
        raise HTTPException(status_code=400, detail="No IDs provided")
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        placeholders = ",".join(["%s"] * len(ids))
        cur.execute(f"DELETE FROM categories WHERE id IN ({placeholders})", tuple(ids))
        conn.commit()
        return {"message": f"Deleted {cur.rowcount} categories"}
    finally:
        cur.close()
        conn.close()
