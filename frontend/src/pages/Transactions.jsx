import { useEffect, useState } from "react";

import {
  ArrowLeftRight,
  ArrowDownRight,
  ArrowUpRight,
  Plus,
  Search,
  Filter,
  CalendarDays,
  MoreHorizontal,
  Trash2
} from "lucide-react";

import { NavLink, useLocation, useNavigate } from "react-router-dom";

import { Sidebar } from "./Dashboard";

import {
  getIncome,
  createIncome,
  updateIncome,
  deleteIncome,
} from "../services/income";

import {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "../services/expenses";
import {
  getCategories,
  createCategory,
} from "../services/categories";

import { formatETB } from "../utils/currency";
import { formatDate } from "../utils/date";

import { useAuth } from "../context/AuthContext";

import "./Dashboard.css";
import "./Transactions.css";

// Main Transactions page
function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  // Categories retrieved from the backend
const [categories, setCategories] = useState([]);

// Add transaction form visibility
const [showForm, setShowForm] = useState(false);
const [editingTransaction, setEditingTransaction] = useState(null);

// Transaction form data
const [formData, setFormData] = useState({
  type: "income",
  category_id: "",
  amount: "",
  source: "",
  description: "",
  date: new Date().toLocaleDateString("en-CA"),
});

// Form submission state
const [saving, setSaving] = useState(false);
const [formError, setFormError] = useState("");
// Add category form states
const [showCategoryInput, setShowCategoryInput] = useState(false);
const [newCategoryName, setNewCategoryName] = useState("");
const [categorySaving, setCategorySaving] = useState(false);
const [categoryError, setCategoryError] = useState("");
const [showDeleteDialog, setShowDeleteDialog] = useState(false);
const [transactionToDelete, setTransactionToDelete] = useState(null);
const [deleting, setDeleting] = useState(false);
const [toast, setToast] = useState(null);
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Load financial records from the backend
  useEffect(() => {
    async function loadTransactions() {
      try {
        setLoading(true);
        setError("");

        const [incomeRecords, expenseRecords, categoryRecords] =
  await Promise.all([
    getIncome(),
    getExpenses(),
    getCategories(),
  ]);

setCategories(categoryRecords);

        // Create a lookup for category names
        const categoryMap = new Map(
  categoryRecords.map((category) => [
    category.id,
    category.name,
  ])
);

        // Convert income records into a common transaction format
        const incomeTransactions = incomeRecords.map((income) => ({
          id: `income-${income.id}`,
          title: income.source,
          category:
            categoryMap.get(income.category_id) || "Uncategorized",
          date: income.date_received,
          amount: income.amount_minor,
          type: "income",
          backendId: income.id,
          category_id: income.category_id,
          source: income.source,
          description: income.description,
        }));

        // Convert expense records into a common transaction format
        const expenseTransactions = expenseRecords.map((expense) => ({
          id: `expense-${expense.id}`,
          title: expense.description || "Expense",
          category:
            categoryMap.get(expense.category_id) || "Uncategorized",
          date: expense.date_spent,
          amount: expense.amount_minor,
          type: "expense",
          backendId: expense.id,
          category_id: expense.category_id,
          source: "",
          description: expense.description,
        }));

        // Combine and sort transactions by date
        const allTransactions = [
          ...incomeTransactions,
          ...expenseTransactions,
        ].sort((a, b) => {
          return new Date(b.date) - new Date(a.date);
        });

        setTransactions(allTransactions);
      } catch (err) {
        console.error("Failed to load transactions:", err);
        setError(err.message || "Unable to load transactions.");
      } finally {
        setLoading(false);
      }
    }

    loadTransactions();
  }, []);
  // Open the transaction form when requested from another page
useEffect(() => {
  if (location.state?.openForm) {
    setFormError("");
    setShowForm(true);

    // Clear navigation state so the form does not reopen on refresh
    navigate(location.pathname, {
      replace: true,
      state: null,
    });
  }
}, [location.state, location.pathname, navigate]);
  async function handleAddTransaction(event) {
  event.preventDefault();

  setFormError("");

  const amount = Number(formData.amount);

  if (!formData.category_id) {
    setFormError("Please select a category.");
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    setFormError("Please enter a valid amount greater than zero.");
    return;
  }

  if (
    formData.type === "income" &&
    !formData.source.trim()
  ) {
    setFormError("Please enter the income source.");
    return;
  }

  try {
    setSaving(true);

    const amountMinor = Math.round(amount * 100);

    const category =
      categories.find(
        (item) => item.id === Number(formData.category_id)
      )?.name || "Uncategorized";

    let savedTransaction;

    if (formData.type === "income") {
      const incomeData = {
        category_id: Number(formData.category_id),
        amount_minor: amountMinor,
        source: formData.source.trim(),
        description: formData.description.trim() || null,
        date_received: formData.date,
      };

      if (editingTransaction) {
        savedTransaction = await updateIncome(
          editingTransaction.backendId,
          incomeData
        );
      } else {
        savedTransaction = await createIncome(incomeData);
      }

      const updatedRecord = {
        id: `income-${savedTransaction.id}`,
        backendId: savedTransaction.id,
        category_id: savedTransaction.category_id,
        title: savedTransaction.source,
        source: savedTransaction.source,
        description: savedTransaction.description,
        category,
        date: savedTransaction.date_received,
        amount: savedTransaction.amount_minor,
        type: "income",
      };

      setTransactions((previous) =>
        editingTransaction
          ? previous.map((item) =>
              item.id === editingTransaction.id
                ? updatedRecord
                : item
            )
          : [updatedRecord, ...previous]
      );
    } else {
      const expenseData = {
        category_id: Number(formData.category_id),
        amount_minor: amountMinor,
        description: formData.description.trim() || null,
        date_spent: formData.date,
      };

      if (editingTransaction) {
        savedTransaction = await updateExpense(
          editingTransaction.backendId,
          expenseData
        );
      } else {
        savedTransaction = await createExpense(expenseData);
      }

      const updatedRecord = {
        id: `expense-${savedTransaction.id}`,
        backendId: savedTransaction.id,
        category_id: savedTransaction.category_id,
        title: savedTransaction.description || "Expense",
        source: "",
        description: savedTransaction.description,
        category,
        date: savedTransaction.date_spent,
        amount: savedTransaction.amount_minor,
        type: "expense",
      };

      setTransactions((previous) =>
        editingTransaction
          ? previous.map((item) =>
              item.id === editingTransaction.id
                ? updatedRecord
                : item
            )
          : [updatedRecord, ...previous]
      );
    }

    setFormData({
      type: "income",
      category_id: "",
      amount: "",
      source: "",
      description: "",
      date: new Date().toLocaleDateString("en-CA"),
    });

    setEditingTransaction(null);
    setShowForm(false);
  } catch (err) {
    console.error("Failed to save transaction:", err);
    setFormError(err.message || "Unable to save transaction.");
  } finally {
    setSaving(false);
  }
}
async function handleAddCategory(event) {
  event.preventDefault();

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
      type: formData.type,
    });

    // Add the new category to the existing category list
    setCategories((previous) => [
      ...previous,
      createdCategory,
    ]);

    // Automatically select the newly created category
    setFormData((previous) => ({
      ...previous,
      category_id: String(createdCategory.id),
    }));

    setNewCategoryName("");
    setShowCategoryInput(false);
  } catch (err) {
    console.error("Failed to create category:", err);
    setCategoryError(
      err.message || "Unable to create category."
    );
  } finally {
    setCategorySaving(false);
  }
}
function handleEditTransaction(transaction) {
  setEditingTransaction(transaction);

  setFormError("");
  setCategoryError("");
  setShowCategoryInput(false);

  setFormData({
    type: transaction.type,
    category_id: String(transaction.category_id),
    amount: (transaction.amount / 100).toFixed(2),
    source: transaction.source || "",
    description: transaction.description || "",
    date: transaction.date,
  });

  setShowForm(true);

  // Bring the form into view
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}
function showToast(type, message) {
  setToast({ type, message });

  setTimeout(() => {
    setToast(null);
  }, 3000);
}
// Open the confirmation dialog
function handleDeleteTransaction(transaction) {
  setTransactionToDelete(transaction);
  setShowDeleteDialog(true);
}

// Confirm and perform deletion
async function confirmDeleteTransaction() {
  if (!transactionToDelete) return;

  try {
    setDeleting(true);

    if (transactionToDelete.type === "income") {
      await deleteIncome(transactionToDelete.backendId);
    } else {
      await deleteExpense(transactionToDelete.backendId);
    }

    setTransactions((previousTransactions) =>
      previousTransactions.filter(
        (item) => item.id !== transactionToDelete.id
      )
    );

    setShowDeleteDialog(false);
    setTransactionToDelete(null);
    showToast("success", "Transaction deleted successfully!");
  } catch (error) {
  showToast(
    "error",
    error.message || "Failed to delete transaction."
  );
} finally {
    setDeleting(false);
  }
}
  // Calculate total income
  const totalIncome = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);

  // Calculate total expenses
  const totalExpenses = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);

  // Calculate the difference
  const netAmount = totalIncome - totalExpenses;
  // Apply search and type filters
const filteredTransactions = transactions.filter((transaction) => {
  const searchTerm = searchQuery.toLowerCase().trim();

  const matchesSearch =
    transaction.title.toLowerCase().includes(searchTerm) ||
    transaction.category.toLowerCase().includes(searchTerm);

  const matchesType =
    filterType === "all" || transaction.type === filterType;

  return matchesSearch && matchesType;
});

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        {/* Top navigation */}
        <header className="topbar">
          <div className="breadcrumb">
            <NavLink to="/dashboard" className="dashboard-link">
              Dashboard
            </NavLink>

            <span>/</span>

            Transactions
          </div>

          <div className="topbar-actions">
            <div className="profile-avatar">
              {user?.username?.trim()?.charAt(0).toUpperCase() || "U"}
            </div>
          </div>
        </header>

        <div className="dashboard-content transactions-content">
          {/* Page heading */}
          <section className="transactions-heading">
            <div>
              <span className="transactions-eyebrow">
                YOUR MONEY ACTIVITY
              </span>

              <h1>Transactions</h1>

              <p>
                Every little detail matters. Here's where your money
                comes and goes.
              </p>
            </div>

            <button
  className="primary-button"
  onClick={() => {
    setFormError("");
    setShowForm(true);
  }}
>
  <Plus size={18} />
  Add transaction
</button>
          </section>
                    {/* Add transaction form */}
          {showForm && (
            <section className="add-transaction-form">
              <div className="form-heading">
                <div>
                  <h2>
  {editingTransaction ? "Edit transaction" : "Add a transaction"}
</h2>
                  <p>Record your income or expenses.</p>
                </div>

                <button
                  type="button"
                  className="text-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
              </div>

              <form onSubmit={handleAddTransaction}>
                {/* Transaction type */}
                <div className="form-group">
                  <label>Transaction type</label>

                  <select
                    value={formData.type}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        type: event.target.value,
                        category_id: "",
                      })
                    }
                  >
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>

                {/* Category */}
<div className="form-group">
  <label>Category</label>

  <select
    value={formData.category_id}
    onChange={(event) =>
      setFormData({
        ...formData,
        category_id: event.target.value,
      })
    }
    required
  >
    <option value="">Select a category</option>

    {categories
      .filter(
        (category) =>
          category.type === formData.type
      )
      .map((category) => (
        <option
          key={category.id}
          value={category.id}
        >
          {category.name}
        </option>
      ))}
  </select>

  {/* Add category button */}
  {!showCategoryInput && (
    <button
      type="button"
      className="add-category-button"
      onClick={() => {
        setCategoryError("");
        setShowCategoryInput(true);
      }}
    >
      <Plus size={15} />
      Add new category
    </button>
  )}

  {/* New category input */}
  {showCategoryInput && (
    <div className="new-category-form">
      <input
        type="text"
        placeholder="Enter category name"
        value={newCategoryName}
        onChange={(event) =>
          setNewCategoryName(event.target.value)
        }
        autoFocus
      />

      <div className="category-form-actions">
        <button
  type="button"
  className="save-category-button"
  onClick={handleAddCategory}
  disabled={categorySaving}
>
  {categorySaving ? "Saving..." : "Save"}
</button>

        <button
          type="button"
          className="cancel-category-button"
          onClick={() => {
            setShowCategoryInput(false);
            setNewCategoryName("");
            setCategoryError("");
          }}
        >
          Cancel
        </button>
      </div>

      {categoryError && (
        <p className="form-error">{categoryError}</p>
      )}
    </div>
  )}
</div>
                {/* Amount */}
                <div className="form-group">
                  <label>Amount (ETB)</label>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 1500"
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

                {/* Income source */}
                {formData.type === "income" && (
                  <div className="form-group">
                    <label>Income source</label>

                    <input
                      type="text"
                      placeholder="e.g. Monthly salary"
                      value={formData.source}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          source: event.target.value,
                        })
                      }
                      required
                    />
                  </div>
                )}

                {/* Description */}
                <div className="form-group">
                  <label>Description (optional)</label>

                  <textarea
                    placeholder="Add a note about this transaction..."
                    value={formData.description}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        description: event.target.value,
                      })
                    }
                  />
                </div>

                {/* Date */}
                <div className="form-group">
                  <label>Date</label>

                  <input
                    type="date"
                    value={formData.date}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        date: event.target.value,
                      })
                    }
                    required
                  />
                </div>

                {/* Error message */}
                {formError && (
                  <p className="form-error">{formError}</p>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving ? "Saving...": editingTransaction ? "Update transaction" : "Save transaction"}
                </button>
              </form>
            </section>
          )}
          {/* Compact financial summary */}
          <section className="transaction-overview">
            <div className="overview-item">
              <span className="overview-label">Income</span>

              <h3 className="income-text">
                + {formatETB(totalIncome)}
              </h3>
            </div>

            <div className="overview-divider"></div>

            <div className="overview-item">
              <span className="overview-label">Expenses</span>

              <h3 className="expense-text">
                - {formatETB(totalExpenses)}
              </h3>
            </div>

            <div className="overview-divider"></div>

            <div className="overview-item">
              <span className="overview-label">Difference</span>

              <h3
                className={
                  netAmount >= 0 ? "income-text" : "expense-text"
                }
              >
                {netAmount < 0 ? "-" : "+"}{" "}
                {formatETB(Math.abs(netAmount))}
              </h3>
            </div>
          </section>

          {/* Transaction history */}
          <section className="transactions-panel">
            <div className="transactions-panel-heading">
              <div>
                <h2>Transaction history</h2>

                <p>
                  Your income and expenses, all in one place.
                </p>
              </div>

              <span className="transaction-count">
                {transactions.length} transactions
              </span>
            </div>

            {/* Search and filters */}
            <div className="transaction-toolbar">
              <div className="transaction-search">
                <Search size={18} />

                <input
                  type="text"
                  placeholder="Search transactions..."
                  aria-label="Search transactions"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>

              <div className="transaction-filters">
  <button
    className={`transaction-filter ${
      filterType === "all" ? "active" : ""
    }`}
    onClick={() => setFilterType("all")}
  >
    All
  </button>

  <button
    className={`transaction-filter ${
      filterType === "income" ? "active" : ""
    }`}
    onClick={() => setFilterType("income")}
  >
    Income
  </button>

  <button
    className={`transaction-filter ${
      filterType === "expense" ? "active" : ""
    }`}
    onClick={() => setFilterType("expense")}
  >
    Expenses
  </button>
</div>

              <button
                className="transaction-filter-button"
                aria-label="More filters"
              >
                <Filter size={18} />
                Filter
              </button>
            </div>

            {/* Transaction table */}
            <div className="transaction-table-wrapper">
              <table className="transaction-table">
                <thead>
                  <tr>
                    <th>TRANSACTION</th>
                    <th>CATEGORY</th>
                    <th>DATE</th>
                    <th>TYPE</th>
                    <th>AMOUNT</th>
                    <th></th>
                  </tr>
                </thead>

                <tbody>
                  {/* Loading state */}
                  {loading && (
                    <tr>
                      <td colSpan="6" className="transaction-empty">
                        Loading your transactions...
                      </td>
                    </tr>
                  )}

                  {/* Error state */}
                  {!loading && error && (
                    <tr>
                      <td colSpan="6" className="transaction-empty">
                        <p>{error}</p>
                        <p>Please refresh the page and try again.</p>
                      </td>
                    </tr>
                  )}

                  {/* Empty state */}
                  {!loading && !error && filteredTransactions.length === 0 && (
  <tr>
    <td colSpan="6" className="transaction-empty">
      {filteredTransactions.length === 0 ? (
        <>
          <p>No transactions yet.</p>
          <p>
            Your income and expenses will appear here
            once you add them.
          </p>
        </>
      ) : (
        <>
          <p>No matching transactions found.</p>
          <p>Try changing your search or filter.</p>
        </>
      )}
    </td>
  </tr>
)}

                  {/* Transaction records */}
                  {!loading &&
                    !error &&
                    filteredTransactions.map((transaction) => {
                      const isIncome = transaction.type === "income";

                      return (
                        <tr key={transaction.id}>
                          <td>
                            <div className="transaction-name-cell">
                              <div
                                className={`transaction-type-icon ${
                                  isIncome ? "income" : "expense"
                                }`}
                              >
                                {isIncome ? (
                                  <ArrowDownRight size={19} />
                                ) : (
                                  <ArrowUpRight size={19} />
                                )}
                              </div>

                              <div>
                                <span className="transaction-title">
                                  {transaction.title}
                                </span>

                                <span className="transaction-category-mobile">
                                  {transaction.category}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td>
                            <span className="category-badge">
                              {transaction.category}
                            </span>
                          </td>

                          <td>
                            <div className="transaction-date">
                              <CalendarDays size={15} />

                              {formatDate(transaction.date)}
                            </div>
                          </td>

                          <td>
                            <span
                              className={`transaction-type-badge ${
                                isIncome ? "income" : "expense"
                              }`}
                            >
                              {isIncome ? "Income" : "Expense"}
                            </span>
                          </td>

                          <td>
                            <span
                              className={`transaction-amount ${
                                isIncome ? "income" : "expense"
                              }`}
                            >
                              {isIncome ? "+" : "-"}{" "}
                              {formatETB(transaction.amount)}
                            </span>
                          </td>

                          <td>
                            <div className="transaction-actions">
  <button
    className="transaction-more-button"
    aria-label={`Edit ${transaction.title}`}
    title="Edit transaction"
    onClick={() => handleEditTransaction(transaction)}
  >
    <MoreHorizontal size={19} />
  </button>

  <button
    className="transaction-delete-button"
    aria-label={`Delete ${transaction.title}`}
    title="Delete transaction"
    onClick={() => handleDeleteTransaction(transaction)}
  >
    <Trash2 size={18} />
  </button>
</div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="transactions-panel-footer">
              <span>
                Showing {filteredTransactions.length} transactions
              </span>

              <button className="text-button">
                View all transactions
              </button>
            </div>
          </section>

          {/* Friendly note */}
          <div className="transactions-note">
            <div className="transactions-note-icon">
              <ArrowLeftRight size={20} />
            </div>

            <div>
              <h3>Your money, your story.</h3>

              <p>
                Every transaction helps you understand your
                financial habits and make better decisions.
              </p>
            </div>
          </div>

          <footer className="dashboard-footer">
            Made for your financial peace of mind. 💚
          </footer>
          {/* Delete confirmation dialog */}
{showDeleteDialog && transactionToDelete && (
  <div className="delete-dialog-overlay">
    <div
      className="delete-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
    >
      <div className="delete-dialog-icon">
        <Trash2 size={26} />
      </div>

      <h2 id="delete-dialog-title">Delete transaction?</h2>

      <p>
        Are you sure you want to delete{" "}
        <strong>{transactionToDelete.title}</strong>?
        This action cannot be undone.
      </p>

      <div className="delete-dialog-actions">
        <button
          className="delete-cancel-button"
          onClick={() => {
            setShowDeleteDialog(false);
            setTransactionToDelete(null);
          }}
          disabled={deleting}
        >
          Cancel
        </button>

        <button
          className="delete-confirm-button"
          onClick={confirmDeleteTransaction}
          disabled={deleting}
        >
          {deleting ? "Deleting..." : "Yes, delete"}
        </button>
      </div>
    </div>
  </div>
)}
{/* Toast notification */}
{toast && (
  <div className={`toast-notification ${toast.type}`}>
    {toast.message}
  </div>
)}
        </div>
      </main>
    </div>
  );
}

export default Transactions;