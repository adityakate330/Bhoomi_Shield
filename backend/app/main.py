"""BHOOMI-SHIELD FastAPI entrypoint."""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, SessionLocal, engine
from app.routers.claims import router as claims_router
from app.services.seed_data import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="BHOOMI-SHIELD API",
    description=(
        "Geospatial Intelligence Platform for Disaster Compensation Claim Reconstruction. "
        "Decision-support only — never establishes legal ownership, eligibility, or approval."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

cors_origins = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(claims_router)


@app.get("/health")
def health():
    return {"status": "ok", "service": "bhoomi-shield-api"}
