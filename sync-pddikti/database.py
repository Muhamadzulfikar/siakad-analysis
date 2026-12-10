import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()

class Base(DeclarativeBase):
    pass

def _build_db_url(db_env: str) -> URL:
    return URL.create(
        "mysql+pymysql",
        username=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        host=os.getenv("DB_HOST"),
        port=int(os.getenv("DB_PORT") or 3306),
        database=os.getenv(db_env),
    )

engine_pddikti = create_engine(_build_db_url("DB_PDDIKTI"), pool_pre_ping=True)
engine_siakad = create_engine(_build_db_url("DB_SIAKAD"), pool_pre_ping=True)

SessionPddikti = sessionmaker(bind=engine_pddikti, expire_on_commit=False)
SessionSiakad = sessionmaker(bind=engine_siakad, expire_on_commit=False)

def get_pddikti_db():
    session = SessionPddikti()
    try:
        yield session
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()

def get_siakad_db():
    session = SessionSiakad()
    try:
        yield session
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
