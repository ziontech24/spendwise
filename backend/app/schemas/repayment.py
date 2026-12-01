from datetime import date, datetime
from typing import Annotated

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
)


# Text validation
RepaymentDescription = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1),
]


# Schema for creating a repayment
class RepaymentCreate(BaseModel):
    amount_minor: int = Field(gt=0)
    repayment_date: date
    description: RepaymentDescription | None = None


# Schema for updating a repayment
class RepaymentUpdate(BaseModel):
    amount_minor: int = Field(gt=0)
    repayment_date: date
    description: RepaymentDescription | None = None


# Schema for returning repayment information
class RepaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    debt_id: int
    amount_minor: int
    repayment_date: date
    description: str | None
    created_at: datetime