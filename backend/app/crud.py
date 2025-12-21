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

def create_task(db: Session, task: schemas.TaskCreate) -> models.Task:
    # Find the next position in the column (append to bottom)
    max_pos = (
        db.query(models.Task.position)
        .filter(models.Task.column_id == task.column_id)
        .order_by(models.Task.position.desc())
        .first()
    )
    next_pos = (max_pos[0] + 1) if max_pos else 0

    db_task = models.Task(
        column_id=task.column_id,
        title=task.title,
        position=next_pos,
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task


def list_tasks_for_board(db: Session, board_id: int) -> list[models.Task]:
    # join Task -> Column -> Board
    return (
        db.query(models.Task)
        .join(models.KanbanColumn, models.Task.column_id == models.KanbanColumn.id)
        .filter(models.KanbanColumn.board_id == board_id)
        .order_by(models.Task.column_id.asc(), models.Task.position.asc())
        .all()
    )