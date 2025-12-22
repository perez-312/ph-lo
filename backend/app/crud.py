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

def list_tasks_for_column(db: Session, column_id: int) -> list[models.Task]:
    return (
        db.query(models.Task)
        .filter(models.Task.column_id == column_id)
        .order_by(models.Task.position.asc())
        .all()
    )


def move_task(db: Session, task_id: int, to_column_id: int) -> tuple[models.Task | None, str | None]:
    # 1) Find the task
    db_task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if db_task is None:
        return None, "task_not_found"

    # 2) Destination column must exist
    dest_col = (
        db.query(models.KanbanColumn)
        .filter(models.KanbanColumn.id == to_column_id)
        .first()
    )
    if dest_col is None:
        return None, "dest_column_not_found"

    # 3) Task's current column must exist, and both columns must belong to same board
    src_col = (
        db.query(models.KanbanColumn)
        .filter(models.KanbanColumn.id == db_task.column_id)  # type: ignore[attr-defined]
        .first()
    )
    if src_col is None:
        return None, "src_column_not_found"

    if src_col.board_id != dest_col.board_id:  # type: ignore[attr-defined]
        # Prevent moving a task across different boards
        return None, "board_mismatch"

    # 4) Place task at end of destination column
    max_pos = (
        db.query(models.Task.position)
        .filter(models.Task.column_id == to_column_id)
        .order_by(models.Task.position.desc())
        .first()
    )
    next_pos = (max_pos[0] + 1) if max_pos else 0

    db_task.column_id = to_column_id  # type: ignore[attr-defined]
    db_task.position = next_pos  # type: ignore[attr-defined]

    db.commit()
    db.refresh(db_task)
    return db_task, None

def delete_task(db: Session, task_id: int) -> bool:
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        return False

    db.delete(task)
    db.commit()
    return True

def delete_board(db: Session, board_id: int) -> bool:
    board = db.query(models.Board).filter(models.Board.id == board_id).first()
    if not board:
        return False

    # safest approach: delete tasks + columns first (no reliance on cascade config)
    cols = db.query(models.KanbanColumn).filter(models.KanbanColumn.board_id == board_id).all()
    col_ids = [c.id for c in cols]

    if col_ids:
        db.query(models.Task).filter(models.Task.column_id.in_(col_ids)).delete(synchronize_session=False)

    db.query(models.KanbanColumn).filter(models.KanbanColumn.board_id == board_id).delete(synchronize_session=False)
    db.delete(board)
    db.commit()
    return True