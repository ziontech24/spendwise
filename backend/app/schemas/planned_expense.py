from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints


# Text validation
PlannedExpenseTitle = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1),
]

PlannedExpenseDescription = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1),
]


# Schema for creating a planned expense
class PlannedExpenseCreate(BaseModel):
    category_id: int | None = Field(default=None, gt=0)
    title: PlannedExpenseTitle
    amount_minor: int = Field(gt=0)
    planned_date: date
    description: PlannedExpenseDescription | None = None


# Schema for updating a planned expense
class PlannedExpenseUpdate(BaseModel):
    category_id: int | None = Field(default=None, gt=0)
    title: PlannedExpenseTitle
    amount_minor: int = Field(gt=0)
    planned_date: date
    description: PlannedExpenseDescription | None = None
    status: Literal["planned", "paid", "cancelled"]


# Schema for returning planned expense information
class PlannedExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    category_id: int | None
    title: str
    amount_minor: int
    planned_date: date
    description: str | None
    status: str
    created_at: datetime