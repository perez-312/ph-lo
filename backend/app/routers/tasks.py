from fastapi import APIRouter, Depends, HTTPException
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

@router.patch("/tasks/{task_id}/move", response_model=schemas.TaskOut)
def move_task(task_id: int, body: schemas.TaskMove, db: Session = Depends(get_db)):
    updated = crud.move_task(db, task_id=task_id, to_column_id=body.to_column_id)
    if not updated:
        raise HTTPException(status_code=404, detail="Task not found")
    return updated

@router.get("/columns/{column_id}/tasks/", response_model=list[schemas.TaskOut])
def list_tasks_for_column(column_id: int, db: Session = Depends(get_db)):
    return crud.list_tasks_for_column(db, column_id)