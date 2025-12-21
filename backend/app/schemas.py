from pydantic import BaseModel


class BoardCreate(BaseModel):
    name: str


from typing import List

class BoardOut(BaseModel):
    id: int
    name: str
    columns: List["KanbanColumnOut"] = []

    class Config:
        from_attributes = True

class KanbanColumnOut(BaseModel):
    id: int
    board_id: int
    name: str
    position: int

    class Config:
        from_attributes = True

class TaskCreate(BaseModel):
    column_id: int
    title: str


class TaskOut(BaseModel):
    id: int
    column_id: int
    title: str
    position: int

    class Config:
        from_attributes = True

class TaskMove(BaseModel):
    to_column_id: int