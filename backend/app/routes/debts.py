from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database.connection import get_db
from app.core.dependencies import get_current_user

from app.models.debt import Debt
from app.models.repayment import Repayment
from app.models.user import User

from app.schemas.debt import (
    DebtCreate,
    DebtUpdate,
    DebtResponse,
)


router = APIRouter(
    prefix="/debts",
    tags=["Debts"],
)


# Calculate debt status based on repayment records
def update_debt_status(db: Session, debt: Debt):
    total_repaid = (
        db.query(func.coalesce(func.sum(Repayment.amount_minor), 0))
        .filter(Repayment.debt_id == debt.id)
        .scalar()
    )

    if total_repaid == 0:
        debt.status = "pending"

    elif total_repaid < debt.amount_minor:
        debt.status = "partially_paid"

    else:
        debt.status = "settled"


# Create a debt
@router.post(
    "/",
    response_model=DebtResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_debt(
    debt_data: DebtCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    new_debt = Debt(
        user_id=current_user.id,
        person_name=debt_data.person_name,
        direction=debt_data.direction,
        amount_minor=debt_data.amount_minor,
        description=debt_data.description,
        date_recorded=debt_data.date_recorded,
        due_date=debt_data.due_date,
        status="pending",
    )

    db.add(new_debt)
    db.commit()
    db.refresh(new_debt)

    return new_debt


# Get all debts belonging to the current user
@router.get(
    "/",
    response_model=list[DebtResponse],
)
def get_debts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    debts = (
        db.query(Debt)
        .filter(Debt.user_id == current_user.id)
        .order_by(Debt.date_recorded.desc(), Debt.id.desc())
        .all()
    )

    return debts


# Get a specific debt
@router.get(
    "/{debt_id}",
    response_model=DebtResponse,
)
def get_debt(
    debt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    debt = (
        db.query(Debt)
        .filter(
            Debt.id == debt_id,
            Debt.user_id == current_user.id,
        )
        .first()
    )

    if not debt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Debt not found.",
        )

    return debt


# Update a debt
@router.put(
    "/{debt_id}",
    response_model=DebtResponse,
)
def update_debt(
    debt_id: int,
    debt_data: DebtUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    debt = (
        db.query(Debt)
        .filter(
            Debt.id == debt_id,
            Debt.user_id == current_user.id,
        )
        .first()
    )

    if not debt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Debt not found.",
        )

    # Calculate the amount already repaid
    total_repaid = (
        db.query(func.coalesce(func.sum(Repayment.amount_minor), 0))
        .filter(Repayment.debt_id == debt.id)
        .scalar()
    )

    # Do not allow the debt amount to become smaller
    # than the amount already repaid
    if debt_data.amount_minor < total_repaid:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Debt amount cannot be less than the total amount already repaid.",
        )

    debt.person_name = debt_data.person_name
    debt.direction = debt_data.direction
    debt.amount_minor = debt_data.amount_minor
    debt.description = debt_data.description
    debt.date_recorded = debt_data.date_recorded
    debt.due_date = debt_data.due_date

    update_debt_status(db, debt)

    db.commit()
    db.refresh(debt)

    return debt


# Delete a debt
@router.delete(
    "/{debt_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_debt(
    debt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    debt = (
        db.query(Debt)
        .filter(
            Debt.id == debt_id,
            Debt.user_id == current_user.id,
        )
        .first()
    )

    if not debt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Debt not found.",
        )

    db.delete(debt)
    db.commit()

    return None