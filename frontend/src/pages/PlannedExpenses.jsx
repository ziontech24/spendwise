import Sidebar from "../components/Sidebar";
import "./Dashboard.css";
import { useEffect, useState } from "react";
import { formatETB } from "../utils/currency";
import { formatDate } from "../utils/date";
import {
  getPlannedExpenses,
  createPlannedExpense,
  updatePlannedExpense,
  deletePlannedExpense,
  markPlannedExpensePaid,
} from "../services/plannedExpenses";
import "./PlannedExpenses.css";
import {
  getCategories,
  createCategory,
} from "../services/categories";
function PlannedExpenses() {
  const [plannedExpenses, setPlannedExpenses] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [showCategoryInput, setShowCategoryInput] = useState(false);
const [newCategoryName, setNewCategoryName] = useState("");
const [categorySaving, setCategorySaving] = useState(false);
const [categoryError, setCategoryError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [formData, setFormData] = useState({
  category_id: "",
  title: "",
  amount: "",
  planned_date: "",
  description: "",
});

  useEffect(() => {
    async function fetchPlannedExpenses() {
      try {
        setIsLoading(true);
        setError("");

        const [plannedData, categoryData] = await Promise.all([
  getPlannedExpenses(),
  getCategories(),
]);

setPlannedExpenses(plannedData);

setExpenseCategories(
  categoryData.filter((category) => category.type === "expense")
);
      } catch (err) {
        setError(err.message || "Failed to load planned expenses.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchPlannedExpenses();
  }, []);
  async function handleAddCategory(e) {
  e.preventDefault();

  setCategoryError("");

  const categoryName = newCategoryName.trim();

  if (!categoryName) {
    setCategoryError("Please enter a category name.");
    return;
  }

  try {
    setCategorySaving(true);

    const createdCategory = await createCategory({
      name: categoryName,
      type: "expense",
    });

    setExpenseCategories((previous) => [
      ...previous,
      createdCategory,
    ]);

    setFormData((previous) => ({
      ...previous,
      category_id: String(createdCategory.id),
    }));

    setNewCategoryName("");
    setShowCategoryInput(false);

  } catch (err) {
    setCategoryError(
      err.message || "Unable to create category."
    );
  } finally {
    setCategorySaving(false);
  }
}
async function handleSaveExpense(e) {
  e.preventDefault();

  try {
    const expenseData = {
  category_id: Number(formData.category_id),
  title: formData.title,
  amount_minor: Math.round(Number(formData.amount) * 100),
  planned_date: formData.planned_date,
  description: formData.description || null,
  status: "planned",
};

    if (editingId) {
      const updatedExpense = await updatePlannedExpense(
        editingId,
        expenseData
      );

      setPlannedExpenses((previous) =>
        previous.map((expense) =>
          expense.id === editingId ? updatedExpense : expense
        )
      );
    } else {
      const newExpense = await createPlannedExpense(expenseData);

      setPlannedExpenses((previous) => [...previous, newExpense]);
    }

    setFormData({
      category_id: "",
      title: "",
      amount: "",
      planned_date: "",
      description: "",
    });

    setEditingId(null);
    setShowForm(false);
    setError("");
  } catch (err) {
    setError(err.message || "Failed to save planned expense.");
  }
}
async function handleStatusChange(expense, newStatus) {
  try {
    let updatedExpense;

    if (newStatus === "paid") {
      // Create an actual expense and mark the planned expense as paid
      updatedExpense = await markPlannedExpensePaid(expense.id);
    } else {
      // Cancel the planned expense
      updatedExpense = await updatePlannedExpense(expense.id, {
        category_id: expense.category_id,
        title: expense.title,
        amount_minor: expense.amount_minor,
        planned_date: expense.planned_date,
        description: expense.description,
        status: newStatus,
      });
    }

    setPlannedExpenses((previous) =>
      previous.map((item) =>
        item.id === expense.id ? updatedExpense : item
      )
    );

    setError("");
  } catch (err) {
    setError(err.message || "Failed to update expense status.");
  }
}
async function handleDeleteExpense(expenseId) {
  try {
    await deletePlannedExpense(expenseId);

    setPlannedExpenses((previous) =>
      previous.filter((expense) => expense.id !== expenseId)
    );

    setError("");
    setShowDeleteConfirm(false);
    setDeletingId(null);
  } catch (err) {
    setError(err.message || "Failed to delete planned expense.");
  }
}
  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <header className="topbar">
          <div className="breadcrumb">
            My Space <span>/</span> Planned Expenses
          </div>
        </header>

        <div className="dashboard-content">
          <section className="section planned-expenses-section">
            <div className="planned-expenses-heading">
              <div>
                <h2>Planned Expenses</h2>
                <p>
                  Manage your upcoming payments and financial commitments.
                </p>
              </div>
            </div>
        <button
  type="button"
  className="add-expense-button"
  onClick={() => setShowForm(!showForm)}
>
  {showForm ? "Cancel" : "+ Add Planned Expense"}
</button>

{showForm && (
  <form className="planned-expense-form" onSubmit={handleSaveExpense}>
  <h3>Add New Planned Expense</h3>
  <select
  value={formData.category_id}
  onChange={(e) =>
    setFormData({ ...formData, category_id: e.target.value })
  }
  required
>
  <option value="">Select expense category</option>

  {expenseCategories.map((category) => (
    <option key={category.id} value={category.id}>
      {category.name}
    </option>
  ))}
</select>
{!showCategoryInput && (
  <button
    type="button"
    className="add-category-button"
    onClick={() => {
      setCategoryError("");
      setShowCategoryInput(true);
    }}
  >
    + Add New Category
  </button>
)}

{showCategoryInput && (
  <div className="new-category-form">
    <input
      type="text"
      placeholder="Enter category name"
      value={newCategoryName}
      onChange={(e) => setNewCategoryName(e.target.value)}
    />

    <button
      type="button"
      onClick={handleAddCategory}
      disabled={categorySaving}
    >
      {categorySaving ? "Saving..." : "Save Category"}
    </button>

    <button
      type="button"
      onClick={() => {
        setShowCategoryInput(false);
        setNewCategoryName("");
        setCategoryError("");
      }}
    >
      Cancel
    </button>

    {categoryError && <p>{categoryError}</p>}
  </div>
)}
    <input
      type="text"
      placeholder="Expense title"
      value={formData.title}
      onChange={(e) =>
        setFormData({ ...formData, title: e.target.value })
      }
      required
    />

    <input
      type="number"
      placeholder="Amount (ETB)"
      min="0.01"
      step="0.01"
      value={formData.amount}
      onChange={(e) =>
        setFormData({ ...formData, amount: e.target.value })
      }
      required
    />

    <input
      type="date"
      value={formData.planned_date}
      onChange={(e) =>
        setFormData({ ...formData, planned_date: e.target.value })
      }
      required
    />

    <textarea
      placeholder="Description (optional)"
      value={formData.description}
      onChange={(e) =>
        setFormData({ ...formData, description: e.target.value })
      }
    />

    <button type="submit" className="save-expense-button">
  {editingId ? "Update Expense" : "Save Expense"}
</button>
  </form>
)}

            {isLoading && <p>Loading planned expenses...</p>}

            {error && <p>{error}</p>}

            {!isLoading && !error && plannedExpenses.length === 0 && (
              <div className=" planned-expenses-empty">
  <p>You haven't added any planned expenses yet.</p>
  <p>Start planning your future payments by adding an expense.</p>
</div>
            )}

            {!isLoading && !error && plannedExpenses.length > 0 && (
  <div className="planned-expenses-list">
    {plannedExpenses.map((expense) => (
      <div className="planned-expense-card" key={expense.id}>
        <h3>{expense.title}</h3>

        <p className="planned-expense-date">
          {formatDate(expense.planned_date)}
        </p>

        <p className="planned-expense-amount">
          {formatETB(expense.amount_minor)}
        </p>

        <span className="planned-expense-status">
          {expense.status}
        </span>
        <button
  type="button"
  onClick={() => {
    setEditingId(expense.id);

    setFormData({
      category_id: expense.category_id?.toString() || "",
      title: expense.title,
      amount: (expense.amount_minor / 100).toString(),
      planned_date: expense.planned_date,
      description: expense.description || "",
    });

    setShowForm(true);
  }}
>
  Edit
</button>
<button
  type="button"
  className="delete-expense-button"
  onClick={() => {
    setDeletingId(expense.id);
    setShowDeleteConfirm(true);
  }}
>
  Delete
</button>
{expense.status === "planned" && (
  <div className="expense-actions">
    <button
      type="button"
      onClick={() => handleStatusChange(expense, "paid")}
    >
      Mark as Paid
    </button>

    <button
      type="button"
      onClick={() => handleStatusChange(expense, "cancelled")}
    >
      Cancel Expense
    </button>
  </div>
)}
      </div>
    ))}
  </div>
)}

{showDeleteConfirm && (
  <div className="delete-modal-overlay">
    <div className="delete-modal">
      <div className="delete-modal-icon">!</div>

      <h3>Delete Planned Expense?</h3>

      <p>
        Are you sure you want to delete this expense?
        This action cannot be undone.
      </p>

      <div className="delete-modal-actions">
        <button
          type="button"
          className="keep-expense-button"
          onClick={() => {
            setShowDeleteConfirm(false);
            setDeletingId(null);
          }}
        >
          Keep Expense
        </button>

        <button
          type="button"
          className="confirm-delete-button"
          onClick={() => handleDeleteExpense(deletingId)}
        >
          Yes, Delete
        </button>
      </div>
    </div>
  </div>
)}
          </section>
        </div>
      </main>
    </div>
  );
}
export default PlannedExpenses;