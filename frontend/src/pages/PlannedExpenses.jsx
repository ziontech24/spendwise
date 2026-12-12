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
} from "../services/plannedExpenses";
import "./PlannedExpenses.css";

function PlannedExpenses() {
  const [plannedExpenses, setPlannedExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [formData, setFormData] = useState({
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

        const data = await getPlannedExpenses();
        setPlannedExpenses(data);
      } catch (err) {
        setError(err.message || "Failed to load planned expenses.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchPlannedExpenses();
  }, []);
async function handleSaveExpense(e) {
  e.preventDefault();

  try {
    const expenseData = {
  category_id: null,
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
      const newExpense = await createPlannedExpense({
        ...expenseData,
        category_id: null,
      });

      setPlannedExpenses((previous) => [...previous, newExpense]);
    }

    setFormData({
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
    const updatedExpense = await updatePlannedExpense(expense.id, {
      category_id: expense.category_id,
      title: expense.title,
      amount_minor: expense.amount_minor,
      planned_date: expense.planned_date,
      description: expense.description,
      status: newStatus,
    });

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