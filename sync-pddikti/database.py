import os
import mysql.connector
from mysql.connector import Error
from fastapi import HTTPException
from dotenv import load_dotenv

load_dotenv()

def get_pddikti_db():
    conn = None
    try:
        conn = mysql.connector.connect(
            host=os.getenv("DB_HOST"),
            user=os.getenv("DB_USER",),
            password=os.getenv("DB_PASSWORD"),
            database=os.getenv("DB_PDDIKTI")
        )
        yield conn
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Database Connection Failed: {e}")
    finally:
        if conn and conn.is_connected():
            conn.close()

def get_siakad_db():
    conn = None
    try:
        conn = mysql.connector.connect(
            host=os.getenv("DB_HOST"),
            user=os.getenv("DB_USER",),
            password=os.getenv("DB_PASSWORD"),
            database=os.getenv("DB_SIAKAD")
        )
        yield conn
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Database Connection Failed: {e}")
    finally:
        if conn and conn.is_connected():
            conn.close()