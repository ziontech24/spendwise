from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.routes.users import router as users_router
from app.routes.auth import router as auth_router
from app.database.connection import get_db
from app.routes.categories import router as categories_router
from app.routes.income import router as income_router
from app.routes.expense import router as expense_router
from app.routes.budget import router as budget_router
from app.routes.debts import router as debts_router
from app.routes.repayments import router as repayments_router
from app.routes.planned_expense import router as planned_expenses_router
# Create the FastAPI application
app = FastAPI(
    title="SpendWise API",
    description="Backend API for the SpendWise personal finance application.",
    version="1.0.0"
)
# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Register API routers
app.include_router(users_router)
app.include_router(auth_router)
app.include_router(categories_router)
app.include_router(income_router)
app.include_router(expense_router)
app.include_router(budget_router)
app.include_router(debts_router)
app.include_router(repayments_router)
app.include_router(planned_expenses_router)
# Health check endpoint
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "message": "SpendWise API is running successfully."
    }


# Database connection test endpoint
@app.get("/health/database")
def database_health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected",
            "message": "SpendWise database connection is working."
        }

    except Exception:
        return {
            "status": "unhealthy",
            "database": "disconnected",
            "message": "Could not connect to the SpendWise database."
        }