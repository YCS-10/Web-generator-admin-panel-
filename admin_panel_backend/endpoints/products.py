from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from pydantic import BaseModel
from typing import List, Optional
from db import get_db_connection
import mysql.connector
import pandas as pd
import io

router = APIRouter()

class ProductUpdate(BaseModel):
    stock_count: int

@router.get("/products", response_model=List[dict])
def get_products(subcategory_id: Optional[int] = None):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    try:
        if subcategory_id:
            cur.execute("""
                SELECT p.*, sc.name as subcategory_name, c.name as category_name
                FROM products p
                JOIN sub_categories sc ON p.sub_category_id = sc.id
                JOIN categories c ON sc.category_id = c.id
                WHERE p.sub_category_id = %s
                ORDER BY p.id DESC
            """, (subcategory_id,))
        else:
            cur.execute("""
                SELECT p.*, sc.name as subcategory_name, c.name as category_name
                FROM products p
                JOIN sub_categories sc ON p.sub_category_id = sc.id
                JOIN categories c ON sc.category_id = c.id
                ORDER BY p.id DESC
            """)
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()

@router.post("/products/upload")
async def upload_products(
    subcategory_id: int = Form(...),
    file: UploadFile = File(...)
):
    contents = await file.read()
    try:
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(contents))
        else:
            df = pd.read_excel(io.BytesIO(contents))
            
        required_cols = {'name', 'title', 'mrp'}
        missing_cols = required_cols - set(df.columns)
        if missing_cols:
            raise HTTPException(status_code=400, detail=f"Missing columns: {', '.join(missing_cols)}")
            
        conn = get_db_connection()
        cur = conn.cursor()
        success_count = 0
        errors = []
        
        for index, row in df.iterrows():
            try:
                # Basic validation/cleaning
                name = str(row['name'])
                title = str(row['title'])
                mrp = float(row['mrp'])
                price = float(row.get('price', mrp))
                description = str(row.get('description', ''))
                image_url = str(row.get('image_url', ''))
                
                cur.execute("""
                    INSERT INTO products (name, title, description, mrp, special_price, image_url, sub_category_id)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                """, (name, title, description, mrp, price, image_url, subcategory_id))
                success_count += 1
            except Exception as e:
                errors.append(f"Row {index+2}: {str(e)}")
                
        conn.commit()
        return {
            "message": f"Successfully uploaded {success_count} products",
            "errors": errors
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if 'conn' in locals():
            cur.close()
            conn.close()

@router.delete("/products/{product_id}")
def delete_product(product_id: int):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute("DELETE FROM products WHERE id=%s", (product_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Product not found")
        conn.commit()
        return {"message": "Product deleted successfully"}
    finally:
        cur.close()
        conn.close()

@router.post("/products/bulk-delete")
def bulk_delete_products(ids: List[int]):
    if not ids:
        raise HTTPException(status_code=400, detail="No IDs provided")
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        placeholders = ",".join(["%s"] * len(ids))
        cur.execute(f"DELETE FROM products WHERE id IN ({placeholders})", tuple(ids))
        conn.commit()
        return {"message": f"Deleted {cur.rowcount} products"}
    finally:
        cur.close()
        conn.close()

@router.put("/products/{product_id}/stock")
def update_product_stock(product_id: int, update: ProductUpdate):
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        new_status = 'In Stock' if update.stock_count > 0 else 'Out of Stock'
        cur.execute(
            "UPDATE products SET stock_count=%s, stock_status=%s WHERE id=%s",
            (update.stock_count, new_status, product_id)
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Product not found")
        conn.commit()
        return {"message": "Stock updated successfully", "stock_status": new_status}
    except mysql.connector.Error as err:
        raise HTTPException(status_code=500, detail=str(err))
    finally:
        cur.close()
        conn.close()
