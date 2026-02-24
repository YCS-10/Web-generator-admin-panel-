from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import auth_utils
from db import get_db_connection
import mysql.connector

app = FastAPI(title="Admin Panel API")

# Configure CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class LoginRequest(BaseModel):
    username: str
    password: str

@app.get("/")
def read_root():
    return {"message": "Admin Panel API is running"}

@app.post("/api/login")
def login(request: LoginRequest):
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    try:
        cur.execute(
            "SELECT id, username, password_hash, is_active FROM admins WHERE username=%s",
            (request.username,)
        )
        user = cur.fetchone()
        
        if not user:
            raise HTTPException(status_code=401, detail="Invalid username or password")
        
        if not user['is_active']:
            raise HTTPException(status_code=403, detail="Account disabled")
            
        if not auth_utils.verify_password(request.password, user['password_hash']):
            raise HTTPException(status_code=401, detail="Invalid username or password")
            
        # Success
        access_token = auth_utils.create_access_token(
            data={"sub": user['username'], "id": user['id']}
        )
        
        # Update last login
        cur.execute("UPDATE admins SET last_login=NOW() WHERE id=%s", (user['id'],))
        conn.commit()
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": user['id'],
                "username": user['username']
            }
        }
    finally:
        cur.close()
        conn.close()

# Include other routers
from endpoints import categories, subcategories, products, dashboard, scraper
app.include_router(categories.router, prefix="/api")
app.include_router(subcategories.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(scraper.router, prefix="/api")
