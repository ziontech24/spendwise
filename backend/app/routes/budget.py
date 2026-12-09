from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import get_current_user
from app.models.budget import Budget
from app.models.category import Category
from app.models.user import User
from app.schemas.budget import BudgetCreate, BudgetUpdate, BudgetResponse


router = APIRouter(
    prefix="/budgets",
    tags=["Budgets"],
)


# Validate that the category is an expense category
# belonging to the user or a shared category
def validate_expense_category(
    category_id: int | None,
    current_user: User,
    db: Session,
):
    # Overall budgets do not require a category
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

# Validate that no overlapping budget exists
# for the same user and category
def validate_budget_overlap(
    category_id: int | None,
    start_date,
    end_date,
    current_user: User,
    db: Session,
    exclude_budget_id: int | None = None,
):
    query = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        Budget.start_date <= end_date,
        Budget.end_date >= start_date,
    )

    # Match the same category
    if category_id is None:
        query = query.filter(
            Budget.category_id.is_(None)
        )
    else:
        query = query.filter(
            Budget.category_id == category_id
        )

    # Exclude the budget currently being edited
    if exclude_budget_id is not None:
        query = query.filter(
            Budget.id != exclude_budget_id
        )

    overlapping_budget = query.first()

    if overlapping_budget is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "A budget already exists for this category "
                "during the selected dates. Please edit the "
                "existing budget or choose a different date range."
            ),
        )
# Create a new budget
@router.post(
    "/",
    response_model=BudgetResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_budget(
    budget_data: BudgetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    validate_expense_category(
        budget_data.category_id,
        current_user,
        db,
    )

    # Check for overlapping budgets
    validate_budget_overlap(
        category_id=budget_data.category_id,
        start_date=budget_data.start_date,
        end_date=budget_data.end_date,
        current_user=current_user,
        db=db,
    )

    new_budget = Budget(
        user_id=current_user.id,
        category_id=budget_data.category_id,
        amount_minor=budget_data.amount_minor,
        period=budget_data.period,
        start_date=budget_data.start_date,
        end_date=budget_data.end_date,
    )

    db.add(new_budget)
    db.commit()
    db.refresh(new_budget)

    return new_budget


# Retrieve all budgets belonging to the authenticated user
@router.get(
    "/",
    response_model=list[BudgetResponse],
)
def get_budgets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    budgets = db.query(Budget).filter(
        Budget.user_id == current_user.id
    ).order_by(
        Budget.start_date.desc(),
        Budget.id.desc(),
    ).all()

    return budgets


# Retrieve one budget
@router.get(
    "/{budget_id}",
    response_model=BudgetResponse,
)
def get_budget(
    budget_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    budget = db.query(Budget).filter(
        Budget.id == budget_id,
        Budget.user_id == current_user.id,
    ).first()

    if budget is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Budget not found.",
        )

    return budget


# Update an existing budget
@router.put(
    "/{budget_id}",
    response_model=BudgetResponse,
)
def update_budget(
    budget_id: int,
    budget_data: BudgetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    budget = db.query(Budget).filter(
        Budget.id == budget_id,
        Budget.user_id == current_user.id,
    ).first()

    if budget is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Budget not found.",
        )

    validate_expense_category(
        budget_data.category_id,
        current_user,
        db,
    )
    # Check for overlapping budgets, excluding the current budget
    validate_budget_overlap(
        category_id=budget_data.category_id,
        start_date=budget_data.start_date,
        end_date=budget_data.end_date,
        current_user=current_user,
        db=db,
        exclude_budget_id=budget.id,
    )

    budget.category_id = budget_data.category_id
    budget.amount_minor = budget_data.amount_minor
    budget.period = budget_data.period
    budget.start_date = budget_data.start_date
    budget.end_date = budget_data.end_date

    db.commit()
    db.refresh(budget)

    return budget


# Delete an existing budget
@router.delete(
    "/{budget_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_budget(
    budget_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    budget = db.query(Budget).filter(
        Budget.id == budget_id,
        Budget.user_id == current_user.id,
    ).first()

    if budget is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Budget not found.",
        )

    db.delete(budget)
    db.commit()

    return None