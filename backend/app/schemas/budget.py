from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


# Schema for creating a budget
class BudgetCreate(BaseModel):
    category_id: int | None = Field(default=None, gt=0)
    amount_minor: int = Field(gt=0)
    period: Literal["monthly"] = "monthly"
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def validate_budget_dates(self):
        if self.start_date > self.end_date:
            raise ValueError("Start date cannot be after end date.")

        return self


# Schema for updating a budget
class BudgetUpdate(BaseModel):
    category_id: int | None = Field(default=None, gt=0)
    amount_minor: int = Field(gt=0)
    period: Literal["monthly"] = "monthly"
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def validate_budget_dates(self):
        if self.start_date > self.end_date:
            raise ValueError("Start date cannot be after end date.")

        return self


# Schema for returning budget information
class BudgetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    category_id: int | None
    amount_minor: int
    period: str
    start_date: date
    end_date: date
    created_at: datetime