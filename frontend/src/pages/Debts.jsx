import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import {
  getDebts,
  createDebt,
  updateDebt,
  deleteDebt,
  getDebtRepayments,
  createRepayment,
  updateRepayment,
  deleteRepayment,
} from "../services/debts";
import { formatETB } from "../utils/currency";
import "./Dashboard.css";
import "./Debts.css";

function Debts() {
  const [debts, setDebts] = useState([]);
  const [outstandingBalances, setOutstandingBalances] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingDebtId, setEditingDebtId] = useState(null);
  const [showDeleteDebtConfirm, setShowDeleteDebtConfirm] = useState(false);
  const [debtToDelete, setDebtToDelete] = useState(null);
  const [selectedDebtId, setSelectedDebtId] = useState(null);
  const [repaymentHistory, setRepaymentHistory] = useState([]);
  const [showRepaymentForm, setShowRepaymentForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [editingRepaymentId, setEditingRepaymentId] = useState(null);
  const [showDeleteRepaymentConfirm, setShowDeleteRepaymentConfirm] = useState(false);
  const [repaymentToDelete, setRepaymentToDelete] = useState(null);

const [repaymentData, setRepaymentData] = useState({
  amount: "",
  repayment_date: new Date().toISOString().split("T")[0],
  description: "",
});
const [formData, setFormData] = useState({
  person_name: "",
  direction: "borrowed",
  amount: "",
  description: "",
  date_recorded: new Date().toISOString().split("T")[0],
  due_date: "",
});

  useEffect(() => {
    loadDebts();
  }, []);

  async function loadDebts() {
    try {
      setLoading(true);
      setError("");

      const data = await getDebts();
setDebts(data);

// Calculate the outstanding balance for each debt
const balances = {};

await Promise.all(
  data.map(async (debt) => {
    const repayments = await getDebtRepayments(debt.id);

    const totalRepaid = repayments.reduce(
      (total, repayment) => total + repayment.amount_minor,
      0
    );

    balances[debt.id] = Math.max(
      0,
      debt.amount_minor - totalRepaid
    );
  })
);

setOutstandingBalances(balances);
    } catch (err) {
      setError(err.message || "Failed to load debts.");
    } finally {
      setLoading(false);
    }
  }
  function handleEditDebt(debt) {
  setEditingDebtId(debt.id);

  setFormData({
    person_name: debt.person_name,
    direction: debt.direction,
    amount: (debt.amount_minor / 100).toString(),
    description: debt.description || "",
    date_recorded: debt.date_recorded,
    due_date: debt.due_date || "",
  });

  setShowForm(true);
}
function handleDeleteDebt(debtId) {
  setDebtToDelete(debtId);
  setShowDeleteDebtConfirm(true);
}

async function confirmDeleteDebt() {
  try {
    await deleteDebt(debtToDelete);

    setShowDeleteDebtConfirm(false);
    setDebtToDelete(null);

    await loadDebts();
  } catch (err) {
    setError(err.message || "Failed to delete debt.");
  }
}
 async function handleSubmitDebt(e) {
  e.preventDefault();

  try {
    const debtData = {
      person_name: formData.person_name,
      direction: formData.direction,
      amount_minor: Math.round(Number(formData.amount) * 100),
      description: formData.description || null,
      date_recorded: formData.date_recorded,
      due_date: formData.due_date || null,
    };

    if (editingDebtId) {
  await updateDebt(editingDebtId, debtData);
} else {
  await createDebt(debtData);
}

setEditingDebtId(null);

    setFormData({
      person_name: "",
      direction: "borrowed",
      amount: "",
      description: "",
      date_recorded: new Date().toISOString().split("T")[0],
      due_date: "",
    });

    setShowForm(false);
    await loadDebts();
  } catch (err) {
    setError(err.message || "Failed to create debt.");
  }
}
function handleOpenRepaymentForm(debt) {
  setSelectedDebtId(debt.id);
  setShowRepaymentForm(true);
  setShowHistory(false);

  setRepaymentData({
    amount: "",
    repayment_date: new Date().toISOString().split("T")[0],
    description: "",
  });
}
function handleEditRepayment(repayment) {
  setEditingRepaymentId(repayment.id);

  setRepaymentData({
    amount: (repayment.amount_minor / 100).toString(),
    repayment_date: repayment.repayment_date,
    description: repayment.description || "",
  });

  setShowHistory(false);
  setShowRepaymentForm(true);
}
async function handleSubmitRepayment(e) {
  e.preventDefault();

  try {
    const repaymentPayload = {
      amount_minor: Math.round(Number(repaymentData.amount) * 100),
      repayment_date: repaymentData.repayment_date,
      description: repaymentData.description || null,
    };

    const debtId = selectedDebtId;

    if (editingRepaymentId) {
      await updateRepayment(editingRepaymentId, repaymentPayload);
    } else {
      await createRepayment(debtId, repaymentPayload);
    }

    setShowRepaymentForm(false);
    setEditingRepaymentId(null);

    await loadDebts();

    const updatedHistory = await getDebtRepayments(debtId);
    setRepaymentHistory(updatedHistory);
    setShowHistory(true);

  } catch (err) {
    setError(err.message || "Failed to save repayment.");
  }
}
function handleDeleteRepayment(repaymentId) {
  setRepaymentToDelete(repaymentId);
  setShowDeleteRepaymentConfirm(true);
}

async function confirmDeleteRepayment() {
  try {
    await deleteRepayment(repaymentToDelete);

    setShowDeleteRepaymentConfirm(false);
    setRepaymentToDelete(null);

    await loadDebts();

    const updatedHistory = await getDebtRepayments(selectedDebtId);
    setRepaymentHistory(updatedHistory);
  } catch (err) {
    setError(err.message || "Failed to delete repayment.");
  }
}
  const totalBorrowed = debts
  .filter((debt) => debt.direction === "borrowed")
  .reduce(
    (total, debt) =>
      total + (outstandingBalances[debt.id] ?? debt.amount_minor),
    0
  );

  const totalLent = debts
  .filter((debt) => debt.direction === "lent")
  .reduce(
    (total, debt) =>
      total + (outstandingBalances[debt.id] ?? debt.amount_minor),
    0
  );

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <header className="topbar">
          <div className="breadcrumb">
            My Space <span>/</span> Debts
          </div>
        </header>

        <div className="dashboard-content">
          <section className="section debts-section">
            <div className="debts-heading">
  <div>
    <h2>Debt Management</h2>
    <p>
      Track money you borrow and money you lend to others.
    </p>
  </div>

  <button
    className="add-debt-button"
    onClick={() => setShowForm(!showForm)}
  >
    + Add Debt
  </button>
</div>

{showForm && (
  <form className="debt-form" onSubmit={handleSubmitDebt}>
    <h3>{editingDebtId ? "Edit Debt" : "Add New Debt"}</h3>

    <label>Person's Name</label>
    <input
      type="text"
      value={formData.person_name}
      onChange={(e) =>
        setFormData({ ...formData, person_name: e.target.value })
      }
      placeholder="Enter person's name"
      required
    />

    <label>Debt Type</label>
    <select
      value={formData.direction}
      onChange={(e) =>
        setFormData({ ...formData, direction: e.target.value })
      }
    >
      <option value="borrowed">Borrowed (I owe someone)</option>
      <option value="lent">Lent (Someone owes me)</option>
    </select>

    <label>Amount (ETB)</label>
    <input
      type="number"
      min="0.01"
      step="0.01"
      value={formData.amount}
      onChange={(e) =>
        setFormData({ ...formData, amount: e.target.value })
      }
      placeholder="Enter amount"
      required
    />

    <label>Description</label>
    <textarea
      value={formData.description}
      onChange={(e) =>
        setFormData({ ...formData, description: e.target.value })
      }
      placeholder="What is this debt for?"
    />

    <label>Date Recorded</label>
    <input
      type="date"
      value={formData.date_recorded}
      onChange={(e) =>
        setFormData({ ...formData, date_recorded: e.target.value })
      }
      required
    />

    <label>Due Date (Optional)</label>
    <input
      type="date"
      value={formData.due_date}
      min={formData.date_recorded}
      onChange={(e) =>
        setFormData({ ...formData, due_date: e.target.value })
      }
    />

    <div className="debt-form-actions">
      <button type="button" onClick={() => {
  setShowForm(false);
  setEditingDebtId(null);
}}>
        Cancel
      </button>

      <button type="submit">Save Debt</button>
    </div>
  </form>
)}

            {/* Debt Summary */}
            <div className="debt-summary">
              <div className="debt-summary-card">
                <h4>Outstanding Borrowed</h4>
                <h2>{formatETB(totalBorrowed)}</h2>
              </div>

              <div className="debt-summary-card">
                <h4>Outstanding Lent</h4>
                <h2>{formatETB(totalLent)}</h2>
              </div>

              <div className="debt-summary-card">
                <h4>Total Records</h4>
                <h2>{debts.length}</h2>
              </div>
            </div>
            {showRepaymentForm && (
  <form className="debt-form" onSubmit={handleSubmitRepayment}>
    <h3>{editingRepaymentId ? "Edit Repayment" : "Record Repayment"}</h3>

    <label>Amount (ETB)</label>
    <input
      type="number"
      min="0.01"
      step="0.01"
      value={repaymentData.amount}
      onChange={(e) =>
        setRepaymentData({
          ...repaymentData,
          amount: e.target.value,
        })
      }
      placeholder="Enter repayment amount"
      required
    />

    <label>Repayment Date</label>
    <input
      type="date"
      value={repaymentData.repayment_date}
      onChange={(e) =>
        setRepaymentData({
          ...repaymentData,
          repayment_date: e.target.value,
        })
      }
      required
    />

    <label>Description (Optional)</label>
    <textarea
      value={repaymentData.description}
      onChange={(e) =>
        setRepaymentData({
          ...repaymentData,
          description: e.target.value,
        })
      }
      placeholder="Enter repayment details"
    />

    <div className="debt-form-actions">
  <button
    type="button"
    onClick={() => {
      setShowRepaymentForm(false);
      setEditingRepaymentId(null);
    }}
  >
    Cancel
  </button>

  <button type="submit">
    {editingRepaymentId ? "Update Repayment" : "Save Repayment"}
  </button>
</div>
  </form>
)}
            {/* Debt List */}
            <div className="debt-list-section">
              <h3>My Debts</h3>

              {loading && <p>Loading debts...</p>}

              {error && <p className="debt-error">{error}</p>}

              {!loading && !error && debts.length === 0 && (
                <p className="empty-debts">
                  You haven't recorded any debts yet.
                </p>
              )}

              {!loading && debts.length > 0 && (
                <div className="debt-table-wrapper">
                  <table className="debt-table">
                    <thead>
                      <tr>
                        <th>Person</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Outstanding Balance</th>
                        <th>Date Recorded</th>
                        <th>Due Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {debts.map((debt) => (
                        <tr key={debt.id}>
                          <td>{debt.person_name}</td>

                          <td>
                            {debt.direction === "borrowed"
                              ? "Borrowed"
                              : "Lent"}
                          </td>

                          <td>{formatETB(debt.amount_minor)}</td>
                          <td>
  {formatETB(
    outstandingBalances[debt.id] ?? debt.amount_minor
  )}
</td>

                          <td>{debt.date_recorded}</td>

                          <td>{debt.due_date || "Not specified"}</td>

                          <td>
  <span className={`debt-status ${debt.status}`}>
    {debt.status.replace("_", " ")}
  </span>
</td>
                          <td>
  <button
    type="button"
    onClick={() => handleEditDebt(debt)}
    className="edit-debt-button"
  >
    Edit
  </button>

  <button
    type="button"
    onClick={() => handleDeleteDebt(debt.id)}
    className="delete-debt-button"
  >
    Delete
  </button>

  <button
    type="button"
    onClick={() => handleOpenRepaymentForm(debt)}
    className="repayment-button"
    disabled={debt.status === "settled"}
  >
    Record Payment
  </button>

  <button
    type="button"
    onClick={async () => {
      try {
        const data = await getDebtRepayments(debt.id);
        setRepaymentHistory(data);
        setSelectedDebtId(debt.id);
        setShowHistory(true);
        setShowRepaymentForm(false);
      } catch (err) {
        setError(err.message || "Failed to load repayment history.");
      }
    }}
    className="history-button"
  >
    History
  </button>
</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            {/* Delete Debt Confirmation */}
{showDeleteDebtConfirm && (
  <div className="delete-modal-overlay">
    <div className="delete-modal">
      <h3>Delete Debt?</h3>

      <p>
        Are you sure you want to delete this debt?
        All associated repayment records will also be deleted.
        This action cannot be undone.
      </p>

      <div className="delete-modal-actions">
        <button
          type="button"
          onClick={() => {
            setShowDeleteDebtConfirm(false);
            setDebtToDelete(null);
          }}
        >
          Keep Debt
        </button>

        <button
          type="button"
          onClick={confirmDeleteDebt}
        >
          Yes, Delete
        </button>
      </div>
    </div>
  </div>
)}
            {showHistory && (
  <div className="debt-list-section">
    <h3>Repayment History</h3>

    {repaymentHistory.length === 0 ? (
      <p>No repayments recorded yet.</p>
    ) : (
      <div className="debt-table-wrapper">
        <table className="debt-table">
          <thead>
            <tr>
              <th>Amount</th>
              <th>Date</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {repaymentHistory.map((repayment) => (
              <tr key={repayment.id}>
                <td>{formatETB(repayment.amount_minor)}</td>
<td>{repayment.repayment_date}</td>
<td>{repayment.description || "—"}</td>
<td>
  <button
    type="button"
    onClick={() => handleEditRepayment(repayment)}
    className="edit-debt-button"
  >
    Edit
  </button>

  <button
    type="button"
    onClick={() => handleDeleteRepayment(repayment.id)}
    className="delete-debt-button"
  >
    Delete
  </button>
</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
{showDeleteRepaymentConfirm && (
  <div className="delete-modal-overlay">
    <div className="delete-modal">
      <h3>Delete Repayment?</h3>

      <p>
        Are you sure you want to delete this repayment?
        This action cannot be undone.
      </p>

      <div className="delete-modal-actions">
        <button
          type="button"
          onClick={() => {
            setShowDeleteRepaymentConfirm(false);
            setRepaymentToDelete(null);
          }}
        >
          Keep Repayment
        </button>

        <button
          type="button"
          onClick={confirmDeleteRepayment}
        >
          Yes, Delete
        </button>
      </div>
    </div>
  </div>
)}
    <button
      type="button"
      onClick={() => {
        setShowHistory(false);
        setSelectedDebtId(null);
      }}
    >
      Close History
    </button>
  </div>
)}
          </section>
        </div>
      </main>
    </div>
  );
}

export default Debts;