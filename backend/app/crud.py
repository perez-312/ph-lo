from sqlalchemy.orm import Session

from . import models, schemas


def create_board(db: Session, board: schemas.BoardCreate) -> models.Board:
    db_board = models.Board(name=board.name)
    db.add(db_board)
    db.commit()
    db.refresh(db_board)
    return db_board


def list_boards(db: Session) -> list[models.Board]:
    return db.query(models.Board).order_by(models.Board.id.desc()).all()