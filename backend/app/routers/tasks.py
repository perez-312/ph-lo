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
    moved = crud.move_task(db, task_id=task_id, to_column_id=body.to_column_id)

    # Support both return styles:
    # - Task | None
    # - (Task | None, error_code | None)
    if isinstance(moved, tuple):
        db_task, err = moved
    else:
        db_task, err = moved, None

    if err:
        raise HTTPException(status_code=400, detail=err)

    if not db_task:
        raise HTTPException(status_code=404, detail="task_not_found")

    return db_task

@router.get("/columns/{column_id}/tasks/", response_model=list[schemas.TaskOut])
def list_tasks_for_column(column_id: int, db: Session = Depends(get_db)):
    return crud.list_tasks_for_column(db, column_id)

@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: int, db: Session = Depends(get_db)):
    deleted = crud.delete_task(db, task_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="task_not_found")