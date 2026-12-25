from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import get_current_user
from app.models.planned_expense import PlannedExpense
from app.models.category import Category
from app.models.expense import Expense
from app.models.user import User
from app.schemas.planned_expense import (
    PlannedExpenseCreate,
    PlannedExpenseUpdate,
    PlannedExpenseResponse,
)


router = APIRouter(
    prefix="/planned-expenses",
    tags=["Planned Expenses"],
)


# Validate an optional expense category
def validate_category(category_id, current_user, db):
    if category_id is None:
        return

    category = db.query(Category).filter(
        Category.id == category_id,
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
    
# Create a planned expense
@router.post(
    "/",
    response_model=PlannedExpenseResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_planned_expense(
    expense_data: PlannedExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    validate_category(
        expense_data.category_id,
        current_user,
        db,
    )

    new_expense = PlannedExpense(
        user_id=current_user.id,
        category_id=expense_data.category_id,
        title=expense_data.title,
        amount_minor=expense_data.amount_minor,
        planned_date=expense_data.planned_date,
        description=expense_data.description,
    )

    db.add(new_expense)
    db.commit()
    db.refresh(new_expense)

    return new_expense


# Retrieve all planned expenses belonging to the authenticated user
@router.get(
    "/",
    response_model=list[PlannedExpenseResponse],
)
def get_planned_expenses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expenses = db.query(PlannedExpense).filter(
        PlannedExpense.user_id == current_user.id
    ).order_by(
        PlannedExpense.planned_date.asc(),
        PlannedExpense.id.desc(),
    ).all()

    return expenses


# Retrieve one planned expense
@router.get(
    "/{expense_id}",
    response_model=PlannedExpenseResponse,
)
def get_planned_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = db.query(PlannedExpense).filter(
        PlannedExpense.id == expense_id,
        PlannedExpense.user_id == current_user.id,
    ).first()

    if expense is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Planned expense not found.",
        )

    return expense


# Update an existing planned expense
@router.put(
    "/{expense_id}",
    response_model=PlannedExpenseResponse,
)
def update_planned_expense(
    expense_id: int,
    expense_data: PlannedExpenseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = db.query(PlannedExpense).filter(
        PlannedExpense.id == expense_id,
        PlannedExpense.user_id == current_user.id,
    ).first()

    if expense is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Planned expense not found.",
        )
    if expense.status == "paid":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Paid planned expenses cannot be edited.",
        )

    validate_category(
        expense_data.category_id,
        current_user,
        db,
    )

    expense.category_id = expense_data.category_id
    expense.title = expense_data.title
    expense.amount_minor = expense_data.amount_minor
    expense.planned_date = expense_data.planned_date
    expense.description = expense_data.description
    expense.status = expense_data.status

    db.commit()
    db.refresh(expense)

    return expense

# Mark a planned expense as paid and create an actual expense
@router.post(
    "/{expense_id}/mark-paid",
    response_model=PlannedExpenseResponse,
)
def mark_planned_expense_as_paid(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    planned_expense = db.query(PlannedExpense).filter(
        PlannedExpense.id == expense_id,
        PlannedExpense.user_id == current_user.id,
    ).first()

    if planned_expense is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Planned expense not found.",
        )

    # Prevent duplicate actual expenses
    existing_expense = db.query(Expense).filter(
        Expense.planned_expense_id == planned_expense.id,
        Expense.user_id == current_user.id,
    ).first()

    if existing_expense is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An actual expense has already been created.",
        )

    if planned_expense.status != "planned":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only planned expenses can be marked as paid.",
        )

    if planned_expense.category_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please assign an expense category before marking this expense as paid.",
        )

    validate_category(
        planned_expense.category_id,
        current_user,
        db,
    )

    # Create the actual expense
    description = planned_expense.title

    if planned_expense.description:
        description += f" - {planned_expense.description}"

    actual_expense = Expense(
        user_id=current_user.id,
        category_id=planned_expense.category_id,
        planned_expense_id=planned_expense.id,
        amount_minor=planned_expense.amount_minor,
        description=description,
        date_spent=planned_expense.planned_date,
    )

    try:
        db.add(actual_expense)

        planned_expense.status = "paid"

        db.commit()
        db.refresh(planned_expense)

    except Exception:
        db.rollback()
        raise

    return planned_expense


# Delete an existing planned expense
@router.delete(
    "/{expense_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_planned_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    expense = db.query(PlannedExpense).filter(
        PlannedExpense.id == expense_id,
        PlannedExpense.user_id == current_user.id,
    ).first()

    if expense is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Planned expense not found.",
        )

    db.delete(expense)
    db.commit()

    return None