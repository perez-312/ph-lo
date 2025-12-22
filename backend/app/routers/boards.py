from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..db import get_db
from .. import crud, schemas

router = APIRouter(prefix="/boards", tags=["boards"])


@router.post("/", response_model=schemas.BoardOut)
def create_board(board: schemas.BoardCreate, db: Session = Depends(get_db)):
    return crud.create_board(db, board)


@router.get("/", response_model=list[schemas.BoardOut])
def get_boards(db: Session = Depends(get_db)):
    return crud.list_boards(db)

@router.delete("/{board_id}", status_code=204)
def delete_board(board_id: int, db: Session = Depends(get_db)):
    deleted = crud.delete_board(db, board_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="board_not_found")