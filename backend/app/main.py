from fastapi import FastAPI

from .db import Base, engine
from . import models
from .routers import boards, columns, tasks

app = FastAPI(title="phLO API", version="0.1.0")

Base.metadata.create_all(bind=engine)

@app.get("/health")
def health():
    return {"status": "ok"}

app.include_router(boards.router)
app.include_router(columns.router)
app.include_router(tasks.router)