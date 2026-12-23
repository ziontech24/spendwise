import { useEffect, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
  PieChart,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import { getIncome } from "../services/income";
import { getExpenses } from "../services/expenses";
import {
  getDebts,
  getDebtRepayments,
} from "../services/debts";
import { getCategories } from "../services/categories";
import { formatETB } from "../utils/currency";

import "./Reports.css";

function Reports() {
  const [income, setIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [debtSummary, setDebtSummary] = useState({
  totalBorrowed: 0,
  totalLent: 0,
  repaidBorrowed: 0,
  repaidLent: 0,
  outstandingBorrowed: 0,
  outstandingLent: 0,
  totalRecords: 0,
});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadReports() {
      try {
        setLoading(true);
        setError("");

        const [incomeData, expenseData, categoryData, debtData] =
  await Promise.all([
    getIncome(),
    getExpenses(),
    getCategories(),
    getDebts(),
  ]);

setIncome(incomeData);
setExpenses(expenseData);
setCategories(categoryData);

// Load repayment history for every debt
const debtDetails = await Promise.all(
  debtData.map(async (debt) => {
    const repayments = await getDebtRepayments(debt.id);

    const totalRepaid = repayments.reduce(
      (total, repayment) => total + repayment.amount_minor,
      0
    );

    const outstanding = Math.max(
      0,
      debt.amount_minor - totalRepaid
    );

    return {
      ...debt,
      totalRepaid,
      outstanding,
    };
  })
);

// Calculate debt summary
const summary = debtDetails.reduce(
  (result, debt) => {
    if (debt.direction === "borrowed") {
      result.totalBorrowed += debt.amount_minor;
      result.repaidBorrowed += debt.totalRepaid;
      result.outstandingBorrowed += debt.outstanding;
    } else if (debt.direction === "lent") {
      result.totalLent += debt.amount_minor;
      result.repaidLent += debt.totalRepaid;
      result.outstandingLent += debt.outstanding;
    }

    return result;
  },
  {
    totalBorrowed: 0,
    totalLent: 0,
    repaidBorrowed: 0,
    repaidLent: 0,
    outstandingBorrowed: 0,
    outstandingLent: 0,
  }
);

setDebtSummary({
  ...summary,
  totalRecords: debtData.length,
});

        setIncome(incomeData);
        setExpenses(expenseData);
        setCategories(categoryData);
      } catch (err) {
        setError(err.message || "Failed to load financial reports.");
      } finally {
        setLoading(false);
      }
    }

    loadReports();
  }, []);

  // Calculate financial totals
  const totalIncomeMinor = income.reduce(
    (total, item) => total + item.amount_minor,
    0
  );

  const totalExpensesMinor = expenses.reduce(
    (total, item) => total + item.amount_minor,
    0
  );

  const netBalanceMinor = totalIncomeMinor - totalExpensesMinor;

  const totalTransactions = income.length + expenses.length;

  // Group expenses by category
  const expenseBreakdown = expenses.reduce((result, expense) => {
    const category = categories.find(
      (item) => item.id === expense.category_id
    );

    const categoryName = category?.name || "Uncategorized";

    if (!result[categoryName]) {
      result[categoryName] = 0;
    }

    result[categoryName] += expense.amount_minor;

    return result;
  }, {});

  const expenseCategories = Object.entries(expenseBreakdown)
    .map(([name, amount]) => ({
      name,
      amount,
      percentage:
        totalExpensesMinor > 0
          ? (amount / totalExpensesMinor) * 100
          : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
    // Calculate income and expenses for the last six months
const today = new Date();

const monthlyTrends = Array.from({ length: 6 }, (_, index) => {
  const monthDate = new Date(
    today.getFullYear(),
    today.getMonth() - (5 - index),
    1
  );

  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();

  const monthlyIncome = income
    .filter((item) => {
      const date = new Date(`${item.date_received}T00:00:00`);

      return (
        date.getFullYear() === year &&
        date.getMonth() === month
      );
    })
    .reduce((total, item) => total + item.amount_minor, 0);

  const monthlyExpenses = expenses
    .filter((item) => {
      const date = new Date(`${item.date_spent}T00:00:00`);

      return (
        date.getFullYear() === year &&
        date.getMonth() === month
      );
    })
    .reduce((total, item) => total + item.amount_minor, 0);

  return {
    label: monthDate.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    }),
    income: monthlyIncome,
    expenses: monthlyExpenses,
  };
});

const maxMonthlyAmount = Math.max(
  ...monthlyTrends.map((item) =>
    Math.max(item.income, item.expenses)
  ),
  1
);

  const summaryCards = [
    {
      title: "Total Income",
      amount: totalIncomeMinor,
      icon: TrendingUp,
      type: "income",
      description: "Your recorded income",
    },
    {
      title: "Total Expenses",
      amount: totalExpensesMinor,
      icon: TrendingDown,
      type: "expenses",
      description: "Your recorded spending",
    },
    {
      title: "Net Balance",
      amount: netBalanceMinor,
      icon: Wallet,
      type: "balance",
      description: "Income minus expenses",
    },
    {
      title: "Total Transactions",
      amount: totalTransactions,
      icon: ArrowLeftRight,
      type: "transactions",
      description: "Income and expense records",
      isCount: true,
    },
  ];

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <header className="topbar">
          <div className="breadcrumb">
            My Space <span>/</span> Reports
          </div>
        </header>

        <div className="dashboard-content reports-content">
          <div className="reports-heading">
            <p className="reports-subtitle">FINANCIAL OVERVIEW</p>
            <h1>Financial Reports</h1>
            <p>
              Understand your income, spending habits, and overall
              financial position.
            </p>
          </div>

          {loading ? (
            <div className="reports-state">
              Loading your financial reports...
            </div>
          ) : error ? (
            <div className="reports-error">{error}</div>
          ) : (
            <>
              {/* Financial Summary */}
              <section className="reports-section">
                <h2>Financial Summary</h2>

                <div className="reports-summary-grid">
                  {summaryCards.map((item) => {
                    const Icon = item.icon;

                    return (
                      <article
                        className={`reports-summary-card ${item.type}`}
                        key={item.title}
                      >
                        <div className="reports-card-top">
                          <div className="reports-card-icon">
                            <Icon size={22} />
                          </div>
                        </div>

                        <p>{item.title}</p>

                        <h3>
                          {item.isCount
                            ? item.amount
                            : formatETB(item.amount)}
                        </h3>

                        <span>{item.description}</span>
                      </article>
                    );
                  })}
                </div>
              </section>
      {/* Monthly Financial Trends */}
<section className="reports-section">
  <div className="reports-section-heading">
    <div>
      <h2>Monthly Financial Trends</h2>
      <p>
        Compare your income and expenses over the last six months.
      </p>
    </div>
  </div>

  <div className="monthly-trends">
    <div className="monthly-trends-legend">
      <span>
        <i className="legend-income"></i>
        Income
      </span>

      <span>
        <i className="legend-expenses"></i>
        Expenses
      </span>
    </div>

    <div className="monthly-chart">
      {monthlyTrends.map((item) => (
        <div className="monthly-chart-column" key={item.label}>
          <div className="monthly-bars">
            <div
              className="monthly-bar income-bar"
              style={{
                height: `${
                  (item.income / maxMonthlyAmount) * 100
                }%`,
              }}
              title={`Income: ${formatETB(item.income)}`}
            />

            <div
              className="monthly-bar expenses-bar"
              style={{
                height: `${
                  (item.expenses / maxMonthlyAmount) * 100
                }%`,
              }}
              title={`Expenses: ${formatETB(item.expenses)}`}
            />
          </div>

          <span className="monthly-chart-label">
            {item.label}
          </span>

          <div className="monthly-chart-values">
            <span>Income: {formatETB(item.income)}</span>
            <span>Expenses: {formatETB(item.expenses)}</span>
          </div>
        </div>
      ))}
    </div>
  </div>
</section>
              {/* Expense Breakdown */}
              <section className="reports-section">
                <div className="reports-section-heading">
                  <div>
                    <h2>Expense Breakdown</h2>
                    <p>
                      See how your expenses are distributed across
                      categories.
                    </p>
                  </div>

                  <PieChart size={24} />
                </div>

                {expenseCategories.length === 0 ? (
                  <div className="reports-empty">
                    <PieChart size={36} />
                    <h3>No expenses recorded yet</h3>
                    <p>
                      Your expense breakdown will appear here when
                      you start recording expenses.
                    </p>
                  </div>
                ) : (
                  <div className="expense-breakdown">
                    {expenseCategories.map((item) => (
                      <div
                        className="expense-category"
                        key={item.name}
                      >
                        <div className="expense-category-info">
                          <div>
                            <h4>{item.name}</h4>
                            <span>
                              {item.percentage.toFixed(1)}% of total
                              expenses
                            </span>
                          </div>

                          <strong>{formatETB(item.amount)}</strong>
                        </div>

                        <div className="expense-progress-track">
                          <div
                            className="expense-progress-fill"
                            style={{
                              width: `${item.percentage}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
              {/* Debt Summary */}
<section className="reports-section">
  <div className="reports-section-heading">
    <div>
      <h2>Debt Summary</h2>
      <p>
        Track the money you owe and the money others owe you.
      </p>
    </div>
  </div>

  <div className="debt-reports-grid">
    <article className="debt-report-card borrowed">
      <span>Total Borrowed</span>
      <h3>{formatETB(debtSummary.totalBorrowed)}</h3>
      <p>Original amount borrowed</p>
    </article>

    <article className="debt-report-card lent">
      <span>Total Lent</span>
      <h3>{formatETB(debtSummary.totalLent)}</h3>
      <p>Original amount lent</p>
    </article>

    <article className="debt-report-card borrowed">
      <span>Repaid Borrowed</span>
      <h3>{formatETB(debtSummary.repaidBorrowed)}</h3>
      <p>Amount you have repaid</p>
    </article>

    <article className="debt-report-card lent">
      <span>Repaid Lent</span>
      <h3>{formatETB(debtSummary.repaidLent)}</h3>
      <p>Amount received from others</p>
    </article>

    <article className="debt-report-card outstanding-borrowed">
      <span>Outstanding Borrowed</span>
      <h3>{formatETB(debtSummary.outstandingBorrowed)}</h3>
      <p>Amount you still owe</p>
    </article>

    <article className="debt-report-card outstanding-lent">
      <span>Outstanding Lent</span>
      <h3>{formatETB(debtSummary.outstandingLent)}</h3>
      <p>Amount others still owe you</p>
    </article>
  </div>

  <div className="debt-record-count">
    Total Debt Records: <strong>{debtSummary.totalRecords}</strong>
  </div>
</section>
            </>
          )}

          <footer className="dashboard-footer">
            Made for your financial peace of mind. 💚
          </footer>
        </div>
      </main>
    </div>
  );
}

export default Reports;