from datetime import date, datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints


# Text validation
ExpenseDescription = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1),
]


# Schema for creating an expense
class ExpenseCreate(BaseModel):
    category_id: int = Field(gt=0)
    amount_minor: int = Field(gt=0)
    description: ExpenseDescription | None = None
    date_spent: date


# Schema for updating an expense
class ExpenseUpdate(BaseModel):
    category_id: int = Field(gt=0)
    amount_minor: int = Field(gt=0)
    description: ExpenseDescription | None = None
    date_spent: date


# Schema for returning expense information
class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    category_id: int
    amount_minor: int
    description: str | None
    date_spent: date
    created_at: datetime