from fastapi import FastAPI
from routers import (
    dosen
)

app = FastAPI(title="Sync PDDKTI")

# Daftarkan router
app.include_router(dosen.router)

@app.get("/")
def root():
    return {"message": "Connected Successfully"}