from fastapi import FastAPI

from .db import Base, engine
from . import models  # registers models with SQLAlchemy

app = FastAPI(title="phLO API", version="0.1.0")

Base.metadata.create_all(bind=engine)

@app.get("/health")
def health():
    return {"status": "ok"}