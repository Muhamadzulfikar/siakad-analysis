from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from routers import (
    dosen,
)

app = FastAPI(title="Sync PDDKTI")

app.include_router(dosen.router)

FRONTEND_DIR = Path(__file__).resolve().parent / "frontend"
app.mount("/app", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")

@app.get("/")
def root():
    return {"message": "Connected Successfully"}