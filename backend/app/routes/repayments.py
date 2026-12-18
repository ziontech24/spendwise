from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, case
from datetime import date

from app.database.connection import get_db
from app.core.dependencies import get_current_user

from app.models.debt import Debt
from app.models.repayment import Repayment
from app.models.user import User

from app.schemas.repayment import (
    RepaymentCreate,
    RepaymentUpdate,
    RepaymentResponse,
)


router = APIRouter(tags=["Repayments"])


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


# Get a repayment only if its debt belongs to the current user
def get_owned_repayment(
    db: Session,
    repayment_id: int,
    current_user: User,
):
    repayment = (
        db.query(Repayment)
        .join(Debt, Repayment.debt_id == Debt.id)
        .filter(
            Repayment.id == repayment_id,
            Debt.user_id == current_user.id,
        )
        .first()
    )

    if not repayment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Repayment not found.",
        )

    return repayment


# Create a repayment
@router.post(
    "/debts/{debt_id}/repayments/",
    response_model=RepaymentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_repayment(
    debt_id: int,
    repayment_data: RepaymentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Find the debt belonging to the current user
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

    # Calculate existing repayments
    total_repaid = (
        db.query(func.coalesce(func.sum(Repayment.amount_minor), 0))
        .filter(Repayment.debt_id == debt.id)
        .scalar()
    )

    # Prevent repayments from exceeding the debt amount
    if total_repaid + repayment_data.amount_minor > debt.amount_minor:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Repayment amount exceeds the remaining debt.",
        )

    new_repayment = Repayment(
        debt_id=debt.id,
        amount_minor=repayment_data.amount_minor,
        repayment_date=repayment_data.repayment_date,
        description=repayment_data.description,
    )

    db.add(new_repayment)
    db.flush()

    update_debt_status(db, debt)

    db.commit()
    db.refresh(new_repayment)

    return new_repayment


# Get all repayments for a specific debt
@router.get(
    "/debts/{debt_id}/repayments/",
    response_model=list[RepaymentResponse],
)
def get_debt_repayments(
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

    return (
        db.query(Repayment)
        .filter(Repayment.debt_id == debt.id)
        .order_by(Repayment.repayment_date.desc(), Repayment.id.desc())
        .all()
    )

# Get monthly repayment summary for the current user
@router.get("/repayments/summary")
def get_repayment_summary(
    start_date: date,
    end_date: date,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    repayments = (
        db.query(
            func.coalesce(
                func.sum(
                    case(
                        (Debt.direction == "lent", Repayment.amount_minor),
                        else_=0,
                    )
                ),
                0,
            ).label("received_minor"),
            func.coalesce(
                func.sum(
                    case(
                        (Debt.direction == "borrowed", Repayment.amount_minor),
                        else_=0,
                    )
                ),
                0,
            ).label("made_minor"),
        )
        .join(Debt, Repayment.debt_id == Debt.id)
        .filter(
            Debt.user_id == current_user.id,
            Repayment.repayment_date >= start_date,
            Repayment.repayment_date <= end_date,
        )
        .one()
    )

    return {
        "received_minor": repayments.received_minor,
        "made_minor": repayments.made_minor,
    }
# Get a specific repayment
@router.get(
    "/repayments/{repayment_id}",
    response_model=RepaymentResponse,
)
def get_repayment(
    repayment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_owned_repayment(db, repayment_id, current_user)


# Update a repayment
@router.put(
    "/repayments/{repayment_id}",
    response_model=RepaymentResponse,
)
def update_repayment(
    repayment_id: int,
    repayment_data: RepaymentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    repayment = get_owned_repayment(db, repayment_id, current_user)
    debt = repayment.debt

    # Calculate repayments excluding the current repayment
    other_repayments = (
        db.query(func.coalesce(func.sum(Repayment.amount_minor), 0))
        .filter(
            Repayment.debt_id == debt.id,
            Repayment.id != repayment.id,
        )
        .scalar()
    )

    # Ensure the updated repayment does not exceed the debt
    if other_repayments + repayment_data.amount_minor > debt.amount_minor:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Repayment amount exceeds the remaining debt.",
        )

    repayment.amount_minor = repayment_data.amount_minor
    repayment.repayment_date = repayment_data.repayment_date
    repayment.description = repayment_data.description

    db.flush()

    update_debt_status(db, debt)

    db.commit()
    db.refresh(repayment)

    return repayment


# Delete a repayment
@router.delete(
    "/repayments/{repayment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_repayment(
    repayment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    repayment = get_owned_repayment(db, repayment_id, current_user)
    debt = repayment.debt

    db.delete(repayment)
    db.flush()

    # Recalculate the debt status after deletion
    update_debt_status(db, debt)

    db.commit()

    return None