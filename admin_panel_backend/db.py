import os
from dotenv import load_dotenv
import mysql.connector
from mysql.connector import pooling

# Load environment variables
load_dotenv()

# Database configuration
db_config = {
    "host": os.getenv("DB_HOST", "127.0.0.1"),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", "Password@123"),
    "database": os.getenv("DB_NAME", "master_product"),
    "port": int(os.getenv("DB_PORT", "3306")),
}

# Initialize connection_pool variable
connection_pool = None

try:
    connection_pool = pooling.MySQLConnectionPool(
        pool_name="mypool",
        pool_size=5,
        pool_reset_session=True,
        **db_config
    )
    print("✅ MySQL Connection Pool created successfully")

except mysql.connector.Error as err:
    print(f"❌ Error creating connection pool: {err}")
    raise SystemExit("Database connection failed. Stopping application.")


def get_db_connection():
    """
    Returns a database connection from the pool.
    """
    if connection_pool is None:
        raise Exception("Connection pool is not initialized.")

    try:
        return connection_pool.get_connection()
    except mysql.connector.Error as err:
        raise Exception(f"Error getting connection from pool: {err}")