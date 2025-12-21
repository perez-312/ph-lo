from pydantic import BaseModel


class BoardCreate(BaseModel):
    name: str


class BoardOut(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True  # allows returning SQLAlchemy objects