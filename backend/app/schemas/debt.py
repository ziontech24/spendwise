from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)


# Text validation
PersonName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1),
]

DebtDescription = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1),
]


# Schema for creating a debt
class DebtCreate(BaseModel):
    person_name: PersonName
    direction: Literal["borrowed", "lent"]
    amount_minor: int = Field(gt=0)
    description: DebtDescription | None = None
    date_recorded: date
    due_date: date | None = None

    @model_validator(mode="after")
    def validate_due_date(self):
        if (
            self.due_date is not None
            and self.due_date < self.date_recorded
        ):
            raise ValueError(
                "Due date cannot be earlier than the date recorded."
            )
        return self


# Schema for updating a debt
class DebtUpdate(BaseModel):
    person_name: PersonName
    direction: Literal["borrowed", "lent"]
    amount_minor: int = Field(gt=0)
    description: DebtDescription | None = None
    date_recorded: date
    due_date: date | None = None

    @model_validator(mode="after")
    def validate_due_date(self):
        if (
            self.due_date is not None
            and self.due_date < self.date_recorded
        ):
            raise ValueError(
                "Due date cannot be earlier than the date recorded."
            )
        return self


# Schema for returning debt information
class DebtResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    person_name: str
    direction: str
    amount_minor: int
    description: str | None
    date_recorded: date
    due_date: date | None
    status: str
    created_at: datetime