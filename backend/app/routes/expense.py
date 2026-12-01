from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import get_current_user
from app.models.expense import Expense
from app.models.category import Category
from app.models.user import User
from app.schemas.expense import ExpenseCreate, ExpenseUpdate, ExpenseResponse


router = APIRouter(
    prefix="/expenses",
    tags=["Expenses"],
)


# Create a new expense record
@router.post(
    "/",
    response_model=ExpenseResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_expense(
    expense_data: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Find an expense category belonging to the user
    # or a shared expense category
    category = db.query(Category).filter(
        Category.id == expense_data.category_id,
        Category.type == "expense",
        (
            (Category.user_id == current_user.id)
            | (Category.user_id.is_(None))
        ),
    ).first()

    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense category not found.",
        )

    # Create the expense record
    new_expense = Expense(
        user_id=current_user.id,
        category_id=expense_data.category_id,
        amount_minor=expense_data.amount_minor,
        description=expense_data.description,
        date_spent=expense_data.date_spent,
    )

    db.add(new_expense)
    db.commit()
    db.refresh(new_expense)

    return new_expense


# Retrieve all expense records belonging to the authenticated user
@router.get(
    "/",
    response_model=list[ExpenseResponse],
)
def get_expense_records(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense_records = db.query(Expense).filter(
        Expense.user_id == current_user.id
    ).order_by(
        Expense.date_spent.desc(),
        Expense.id.desc(),
    ).all()

    return expense_records


# Retrieve one expense record
@router.get(
    "/{expense_id}",
    response_model=ExpenseResponse,
)
def get_expense_record(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense_record = db.query(Expense).filter(
        Expense.id == expense_id,
        Expense.user_id == current_user.id,
    ).first()

    if expense_record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense record not found.",
        )

    return expense_record


# Update an existing expense record
@router.put(
    "/{expense_id}",
    response_model=ExpenseResponse,
)
def update_expense(
    expense_id: int,
    expense_data: ExpenseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Find an expense record belonging to the authenticated user
    expense_record = db.query(Expense).filter(
        Expense.id == expense_id,
        Expense.user_id == current_user.id,
    ).first()

    if expense_record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense record not found.",
        )

    # Verify that the selected category is valid
    category = db.query(Category).filter(
        Category.id == expense_data.category_id,
        Category.type == "expense",
        (
            (Category.user_id == current_user.id)
            | (Category.user_id.is_(None))
        ),
    ).first()

    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense category not found.",
        )

    # Update the expense information
    expense_record.category_id = expense_data.category_id
    expense_record.amount_minor = expense_data.amount_minor
    expense_record.description = expense_data.description
    expense_record.date_spent = expense_data.date_spent

    db.commit()
    db.refresh(expense_record)

    return expense_record


# Delete an existing expense record
@router.delete(
    "/{expense_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Find an expense record belonging to the authenticated user
    expense_record = db.query(Expense).filter(
        Expense.id == expense_id,
        Expense.user_id == current_user.id,
    ).first()

    if expense_record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Expense record not found.",
        )

    db.delete(expense_record)
    db.commit()

    return None