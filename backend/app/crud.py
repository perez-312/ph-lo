from sqlalchemy.orm import Session

from . import models, schemas


def create_board(db: Session, board: schemas.BoardCreate) -> models.Board:
    db_board = models.Board(name=board.name)
    db.add(db_board)
    db.commit()
    db.refresh(db_board)

    defaults = [
        ("Todo", 0),
        ("In Progress", 1),
        ("Done", 2),
    ]

    for name, pos in defaults:
        db.add(models.KanbanColumn(board_id=db_board.id, name=name, position=pos))

    db.commit()
    db.refresh(db_board)
    return db_board


def list_boards(db: Session) -> list[models.Board]:
    return db.query(models.Board).order_by(models.Board.id.desc()).all()