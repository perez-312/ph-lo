from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from .. import crud, schemas

router = APIRouter(tags=["tasks"])


@router.post("/tasks/", response_model=schemas.TaskOut)
def create_task(task: schemas.TaskCreate, db: Session = Depends(get_db)):
    return crud.create_task(db, task)


@router.get("/boards/{board_id}/tasks/", response_model=list[schemas.TaskOut])
def list_tasks(board_id: int, db: Session = Depends(get_db)):
    return crud.list_tasks_for_board(db, board_id)