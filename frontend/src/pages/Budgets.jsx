import { useEffect, useState } from "react";
import {
  Wallet,
  Plus, 
  TrendingUp,
  TrendingDown,
  CalendarDays,
  Target,
  Trash2,
  AlertTriangle,
  Pencil,
} from "lucide-react";

import { Sidebar } from "./Dashboard";
import {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
} from "../services/budgets";
import { getExpenses } from "../services/expenses";
import { getCategories } from "../services/categories";
import { formatETB } from "../utils/currency";

import "./Budgets.css";

function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
const [saving, setSaving] = useState(false);
const [formError, setFormError] = useState("");
const [toast, setToast] = useState({
  message: "",
  type: "",
});
const [budgetToDelete, setBudgetToDelete] = useState(null);
const [deleting, setDeleting] = useState(false);
const today = new Date();

const firstDay = new Date(
  today.getFullYear(),
  today.getMonth(),
  1
).toLocaleDateString("en-CA");

const lastDay = new Date(
  today.getFullYear(),
  today.getMonth() + 1,
  0
).toLocaleDateString("en-CA");

const [formData, setFormData] = useState({
  category_id: "",
  amount: "",
  start_date: firstDay,
  end_date: lastDay,
});

  // Load budgets, expenses, and categories from the backend
  useEffect(() => {
    async function loadBudgetData() {
      try {
        setLoading(true);
        setError("");

        const [budgetData, expenseData, categoryData] =
          await Promise.all([
            getBudgets(),
            getExpenses(),
            getCategories(),
          ]);

        setBudgets(budgetData);
        setExpenses(expenseData);
        setCategories(categoryData);
      } catch (err) {
        setError(err.message || "Failed to load budget information.");
      } finally {
        setLoading(false);
      }
    }

    loadBudgetData();
  }, []);

  // Calculate spending for an individual budget
  function getBudgetSpent(budget) {
    return expenses
      .filter((expense) => {
        const isWithinDateRange =
          expense.date_spent >= budget.start_date &&
          expense.date_spent <= budget.end_date;

        const matchesCategory =
          budget.category_id === null ||
          expense.category_id === budget.category_id;

        return isWithinDateRange && matchesCategory;
      })
      .reduce((total, expense) => total + expense.amount_minor, 0);
  }

  // Find a category name using its ID
  function getCategoryName(categoryId) {
    if (categoryId === null) {
      return "Overall Budget";
    }

    const category = categories.find(
      (item) => item.id === categoryId
    );

    return category?.name || "Unknown Category";
  }

  // Calculate overall summary values
  const totalBudget = budgets.reduce(
    (total, budget) => total + budget.amount_minor,
    0
  );

  const totalSpent = budgets.reduce(
    (total, budget) => total + getBudgetSpent(budget),
    0
  );

  const totalRemaining = totalBudget - totalSpent;
  function showToast(message, type = "success") {
  setToast({ message, type });

  setTimeout(() => {
    setToast({ message: "", type: "" });
  }, 3000);
}
function handleEditBudget(budget) {
  setEditingBudget(budget);

  setFormData({
    category_id: budget.category_id ?? "",
    amount: (budget.amount_minor / 100).toString(),
    start_date: budget.start_date,
    end_date: budget.end_date,
  });

  setFormError("");
  setShowForm(true);
}
function closeBudgetForm() {
  if (saving) {
    return;
  }

  setShowForm(false);
  setEditingBudget(null);
  setFormError("");

  setFormData({
    category_id: "",
    amount: "",
    start_date: firstDay,
    end_date: lastDay,
  });
}
  async function handleCreateBudget(event) {
  event.preventDefault();
  // Validate budget amount
const amountValue = formData.amount.trim();

if (!/^\d+(\.\d{1,2})?$/.test(amountValue)) {
  setFormError(
    "Enter a valid amount with no more than two decimal places."
  );
  return;
}

if (Number(amountValue) <= 0) {
  setFormError("Budget amount must be greater than zero.");
  return;
}

  // Validate budget dates
if (!formData.start_date || !formData.end_date) {
  setFormError("Please select both a start date and an end date.");
  return;
}

if (
  formData.end_date < formData.start_date
) {
  setFormError("End date cannot be earlier than start date.");
  return;
}

  try {
    setSaving(true);
    setFormError("");

    const budgetData = {
      category_id: formData.category_id
        ? Number(formData.category_id)
        : null,

      amount_minor: Math.round(
        Number(formData.amount) * 100
      ),

      period: "monthly",

      start_date: formData.start_date,
      end_date: formData.end_date,
    };
    // Check for overlapping budgets in the same category
const overlappingBudget = budgets.find((budget) => {
  // Exclude the budget currently being edited
  if (editingBudget && budget.id === editingBudget.id) {
    return false;
  }

  // Check whether both budgets belong to the same category
  const sameCategory =
    (budget.category_id ?? null) === budgetData.category_id;

  // Check whether their date ranges overlap
  const datesOverlap =
    budget.start_date <= budgetData.end_date &&
    budget.end_date >= budgetData.start_date;

  return sameCategory && datesOverlap;
});

if (overlappingBudget) {
  setFormError(
    "A budget already exists for this category during the selected dates. Please edit the existing budget or choose a different date range."
  );
  return;
}

    if (editingBudget) {
      // Update an existing budget
      const updatedBudget = await updateBudget(
        editingBudget.id,
        budgetData
      );

      setBudgets((previousBudgets) =>
        previousBudgets.map((budget) =>
          budget.id === editingBudget.id
            ? updatedBudget
            : budget
        )
      );

      showToast("Budget updated successfully!");
    } else {
      // Create a new budget
      const newBudget = await createBudget(budgetData);

      setBudgets((previousBudgets) => [
        newBudget,
        ...previousBudgets,
      ]);

      showToast("Budget created successfully!");
    }

    setFormData({
      category_id: "",
      amount: "",
      start_date: firstDay,
      end_date: lastDay,
    });

    setEditingBudget(null);
    setShowForm(false);

  } catch (error) {
    setFormError(
      error.message || "Failed to save budget."
    );
  } finally {
    setSaving(false);
  }
}
// Open the confirmation dialog
function handleDeleteBudget(budget) {
  setBudgetToDelete(budget);
}

// Delete the budget after confirmation
async function confirmDeleteBudget() {
  if (!budgetToDelete) {
    return;
  }

  try {
    setDeleting(true);
    setError("");

    await deleteBudget(budgetToDelete.id);

    setBudgets((previousBudgets) =>
      previousBudgets.filter(
        (budget) => budget.id !== budgetToDelete.id
      )
    );

    setBudgetToDelete(null);
    showToast("Budget deleted successfully!");

  } catch (error) {
    setError(error.message || "Failed to delete budget.");
  } finally {
    setDeleting(false);
  }
}
  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <header className="topbar">
          <div className="breadcrumb">
            My Space <span>/</span> Budgets
          </div>
        </header>

        <div className="budgets-content">
            {toast.message && (
  <div
    className={`budget-toast ${
      toast.type === "success" ? "success-toast" : "error-toast"
    }`}
    role="status"
  >
    {toast.message}
  </div>
)}
          {/* Page heading */}
          <section className="budgets-heading">
            <div>
              <p className="budgets-subtitle">PLAN YOUR SPENDING</p>
              <h1>My Budgets</h1>
              <p>
                Set spending limits and stay in control of your money.
              </p>
            </div>

            <button className="primary-button"
  onClick={() => {
    setFormError("");
    setShowForm(true);
  }}
>
  <Plus size={18} />
  Create budget
</button>
          </section>
{/* Create/Edit Budget Modal */}
{showForm && (
  <div
    className="budget-modal-overlay"
    onClick={(event) => {
      if (event.target === event.currentTarget) {
        closeBudgetForm();
      }
    }}
  >
    <section className="create-budget-section budget-modal">
    <h2>
  {editingBudget ? "Edit budget" : "Create a new budget"}
</h2>

<p>
  {editingBudget
    ? "Update your spending limit and budget details."
    : "Set a monthly spending limit for your money."}
</p>

    <form onSubmit={handleCreateBudget}>

      <div className="budget-form-group">
        <label>Budget category</label>

        <select
          value={formData.category_id}
          onChange={(event) =>
            setFormData({
              ...formData,
              category_id: event.target.value,
            })
          }
        >
          <option value="">Overall Budget</option>

          {categories
            .filter((category) => category.type === "expense")
            .map((category) => (
              <option
                key={category.id}
                value={category.id}
              >
                {category.name}
              </option>
            ))}
        </select>

        <small>
          Leave this as Overall Budget to include all expense categories.
        </small>
      </div>

      <div className="budget-form-group">
        <label>Budget amount (ETB)</label>

        <input
          type="number"
          min="0.01"
          step="0.01"
          placeholder="e.g. 3000"
          value={formData.amount}
          onChange={(event) =>
            setFormData({
              ...formData,
              amount: event.target.value,
            })
          }
          required
        />
      </div>

      <div className="budget-form-dates">

        <div className="budget-form-group">
          <label>Start date</label>

          <input
            type="date"
            value={formData.start_date}
            onChange={(event) =>
              setFormData({
                ...formData,
                start_date: event.target.value,
              })
            }
            required
          />
        </div>

        <div className="budget-form-group">
          <label>End date</label>

          <input
            type="date"
            value={formData.end_date}
            onChange={(event) =>
              setFormData({
                ...formData,
                end_date: event.target.value,
              })
            }
            min={formData.start_date}
            required
          />
        </div>

      </div>

      {formError && (
        <p className="budget-form-error">
          {formError}
        </p>
      )}

      <div className="budget-form-actions">
        <button
  type="button"
  className="cancel-budget-button"
  onClick={closeBudgetForm}
  disabled={saving}
>
  Cancel
</button>

        <button
          type="submit"
          className="primary-button"
          disabled={saving}
        >
          {saving
  ? editingBudget
    ? "Updating..."
    : "Creating..."
  : editingBudget
    ? "Update Budget"
    : "Save Budget"}
        </button>
      </div>

        </form>
    </section>
  </div>
)}
{/* Delete Budget Confirmation Dialog */}
{budgetToDelete && (
  <div className="budget-dialog-overlay">
    <div
      className="budget-confirm-dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-budget-title"
    >
      <div className="delete-dialog-icon">
        <AlertTriangle size={28} />
      </div>

      <h2 id="delete-budget-title">
        Delete Budget?
      </h2>

      <p>
        Are you sure you want to delete your{" "}
        <strong>
          {getCategoryName(budgetToDelete.category_id)}
        </strong>
        ? This action cannot be undone.
      </p>

      <div className="budget-dialog-actions">
        <button
          className="cancel-dialog-button"
          onClick={() => setBudgetToDelete(null)}
          disabled={deleting}
        >
          Cancel
        </button>

        <button
          className="confirm-delete-button"
          onClick={confirmDeleteBudget}
          disabled={deleting}
        >
          <Trash2 size={16} />
          {deleting ? "Deleting..." : "Delete Budget"}
        </button>
      </div>
    </div>
  </div>
)}
          {/* Budget summary */}
          <section className="budget-summary-grid">
            <article className="budget-summary-card">
              <div className="budget-summary-icon">
                <Wallet size={21} />
              </div>
              <p>Total Budget</p>
              <h2>{formatETB(totalBudget)}</h2>
            </article>

            <article className="budget-summary-card">
              <div className="budget-summary-icon spent-icon">
                <TrendingDown size={21} />
              </div>
              <p>Total Spent</p>
              <h2>{formatETB(totalSpent)}</h2>
            </article>

            <article className="budget-summary-card">
              <div className="budget-summary-icon remaining-icon">
                <TrendingUp size={21} />
              </div>
              <p>Remaining</p>
              <h2>{formatETB(totalRemaining)}</h2>
            </article>
          </section>

          {/* Budget list */}
          <section className="budgets-list-section">
            <div className="budgets-list-heading">
              <div>
                <h2>Your budgets</h2>
                <p>Monitor your spending limits and progress.</p>
              </div>

              <span>{budgets.length} budgets</span>
            </div>

            {loading ? (
              <div className="budgets-message">
                Loading your budgets...
              </div>
            ) : error ? (
              <div className="budgets-message error-message">
                {error}
              </div>
            ) : budgets.length === 0 ? (
              <div className="budgets-empty-state">
                <div className="empty-budget-icon">
                  <Target size={32} />
                </div>

                <h3>No budgets yet</h3>

                <p>
                  Create your first budget to start tracking your
                  spending and managing your money.
                </p>

                <button
  className="primary-button"
  type="button"
  onClick={() => {
    setFormError("");
    setShowForm(true);
  }}
>
  <Plus size={18} />
  Create your first budget
</button>
              </div>
            ) : (
              <div className="budget-cards-grid">
                {budgets.map((budget) => {
                  const spent = getBudgetSpent(budget);
                  const remaining = budget.amount_minor - spent;

                  const progress =
                    budget.amount_minor > 0
                      ? (spent / budget.amount_minor) * 100
                      : 0;

                  const progressWidth = Math.min(progress, 100);

                  return (
                    <article className="budget-card" key={budget.id}>
                      <div className="budget-card-top">
                        <div className="budget-category-icon">
                          <Wallet size={21} />
                        </div>

                        <span className="budget-period">
                          Monthly
                        </span>
                      </div>

                      <h3>{getCategoryName(budget.category_id)}</h3>

                      <p className="budget-amount-label">
                        Budget limit
                      </p>

                      <h2>{formatETB(budget.amount_minor)}</h2>

                      <div className="budget-progress-info">
                        <span>Spent: {formatETB(spent)}</span>
                        <span>{progress.toFixed(1)}%</span>
                      </div>

                      <div className="budget-progress-track">
                        <div
                          className={`budget-progress-fill ${
                            progress > 100 ? "over-budget" : ""
                          }`}
                          style={{ width: `${progressWidth}%` }}
                        />
                      </div>

                      <div className="budget-card-bottom">
                        <span>
                          {remaining >= 0 ? "Remaining" : "Over budget"}
                        </span>

                        <strong className={remaining < 0 ? "negative-amount" : ""}>
                          {formatETB(Math.abs(remaining))}
                        </strong>
                      </div>

                      <div className="budget-date-range">
                        <CalendarDays size={15} />
                        <span>
                          {budget.start_date} – {budget.end_date}
                        </span>
                      </div>
        <div className="budget-card-actions">
  <button
  type="button"
  className="edit-budget-button"
  onClick={() => {
    console.log("Edit button clicked:", budget);
    handleEditBudget(budget);
  }}
>
  <Pencil size={16} />
  Edit Budget
</button>

  <button
    className="delete-budget-button"
    onClick={() => handleDeleteBudget(budget)}
  >
    <Trash2 size={16} />
    Delete Budget
  </button>
</div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <footer className="dashboard-footer">
            Made for your financial peace of mind. 💚
          </footer>
        </div>
      </main>
    </div>
  );
}

export default Budgets;