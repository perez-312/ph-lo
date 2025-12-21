from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from .. import models, schemas

router = APIRouter(prefix="/boards/{board_id}/columns", tags=["columns"])


@router.get("/", response_model=list[schemas.KanbanColumnOut])
def list_columns(board_id: int, db: Session = Depends(get_db)):
    return (
        db.query(models.KanbanColumn)
        .filter(models.KanbanColumn.board_id == board_id)
        .order_by(models.KanbanColumn.position.asc())
        .all()
    )