import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Users,
  CalendarDays,
  ChartNoAxesCombined,
  Settings,
  Bell,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  Menu,
  LogOut,
} from "lucide-react";
import { NavLink,useNavigate  } from "react-router-dom";

import { getIncome } from "../services/income";
import { getExpenses } from "../services/expenses";
import { getBudgets } from "../services/budgets";
import { formatETB } from "../utils/currency";
import { getPlannedExpenses } from "../services/plannedExpenses";

import { useAuth } from "../context/AuthContext";
import "./Dashboard.css";

const navigationItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Transactions", icon: ArrowLeftRight, path: "/transactions" },
  { label: "Budgets", icon: Wallet, path: "/budgets" },
  { label: "People & Money", icon: Users, path: "/people-money" },
  { label: "Planned Expenses", icon: CalendarDays, path: "/planned-expenses" },
  { label: "Reports", icon: ChartNoAxesCombined, path: "/reports" },
];

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";

  return "Good evening";
}

// Our original SpendWise mascot illustration
function SpendWiseMascot() {
  return (
    <svg
      viewBox="0 0 220 190"
      role="img"
      aria-label="A friendly illustrated green character waving"
      className="mascot"
    >
      {/* Decorative elements */}
      <path
        d="M34 45 Q20 30 35 22"
        stroke="#116B62"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />

      <path
        d="M184 40 Q200 25 190 15"
        stroke="#116B62"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />

      <circle cx="30" cy="75" r="5" fill="#F2A65A" />
      <circle cx="191" cy="85" r="5" fill="#F2A65A" />

      {/* Body */}
      <path
        d="M65 102 Q55 160 83 171 Q110 184 137 171 Q165 155 151 102Z"
        fill="#116B62"
      />

      {/* Face */}
      <ellipse cx="108" cy="76" rx="57" ry="52" fill="#DDF3EC" />

      {/* Eyes */}
      <ellipse cx="88" cy="72" rx="5" ry="7" fill="#202C2A" />
      <ellipse cx="128" cy="72" rx="5" ry="7" fill="#202C2A" />

      {/* Smile */}
      <path
        d="M94 91 Q108 105 123 91"
        stroke="#202C2A"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />

      {/* Cheeks */}
      <ellipse cx="75" cy="88" rx="9" ry="5" fill="#F2A65A" opacity=".6" />
      <ellipse cx="142" cy="88" rx="9" ry="5" fill="#F2A65A" opacity=".6" />

      {/* Waving arm */}
      <path
        d="M148 119 Q175 100 174 66"
        stroke="#116B62"
        strokeWidth="13"
        fill="none"
        strokeLinecap="round"
      />

      {/* Hand */}
      <circle cx="175" cy="61" r="10" fill="#DDF3EC" />

      {/* Feet */}
      <ellipse cx="87" cy="172" rx="18" ry="7" fill="#0B4943" />
      <ellipse cx="135" cy="172" rx="18" ry="7" fill="#0B4943" />

      {/* Small leaf */}
      <path
        d="M105 27 Q115 5 137 17 Q130 35 105 27Z"
        fill="#75B99B"
      />
    </svg>
  );
}

function Sidebar() {
  const navigate = useNavigate();
  const { handleLogout } = useAuth();

  function logout() {
    handleLogout();
    navigate("/login", { replace: true });
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Wallet size={23} />
        </div>

        <span>SpendWise</span>
      </div>

      <p className="nav-heading">MENU</p>

      <nav className="navigation">

  {navigationItems.map((item) => {

    const Icon = item.icon;

    return (

      <NavLink
        to={item.path}
        key={item.label}
        className={({ isActive }) =>
          `nav-item ${isActive ? "active" : ""}`
        }
      >

        <Icon size={19} />

        <span>{item.label}</span>

      </NavLink>

    );

  })}

</nav>

      <div className="sidebar-bottom">
  <a href="#settings" className="nav-item">
    <Settings size={19} />
    <span>Settings</span>
  </a>

  <button
    type="button"
    className="nav-item logout-button"
    onClick={logout}
  >
    <LogOut size={19} />
    <span>Logout</span>
  </button>

  <div className="sidebar-note">
    <Sparkles size={19} />
    <p>Your journey to financial peace starts here.</p>
  </div>
</div>
    </aside>
  );
}

function SummaryCard({ item }) {
  const Icon = item.icon;

  return (
    <article className={`summary-card ${item.type}`}>
      <div className="summary-top">
        <span>{item.title}</span>

        <div className="summary-icon">
          <Icon size={20} />
        </div>
      </div>

      <h2>
  {item.amount === null ? "Not set" : formatETB(item.amount)}
</h2>

      <p className="summary-change">{item.change}</p>
      <p className="summary-description">{item.description}</p>
    </article>
  );
}

function Dashboard() {
  const today = new Date();
    // Store financial records retrieved from the backend
  const [incomeRecords, setIncomeRecords] = useState([]);
  const [expenseRecords, setExpenseRecords] = useState([]);
  const [budgetRecords, setBudgetRecords] = useState([]);
  const [plannedExpenseRecords, setPlannedExpenseRecords] = useState([]);
  // Track loading and errors
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
    useEffect(() => {
    async function fetchDashboardData() {
      try {
        setIsLoading(true);
        setDashboardError("");

        const [
  incomeData,
  expenseData,
  budgetData,
  plannedExpenseData,
] = await Promise.all([
  getIncome(),
  getExpenses(),
  getBudgets(),
  getPlannedExpenses(),
]);

        setIncomeRecords(incomeData);
        setExpenseRecords(expenseData);
        setBudgetRecords(budgetData);
        setPlannedExpenseRecords(plannedExpenseData);
      } catch (error) {
        console.error("Failed to load dashboard data:", error);

        setDashboardError(
          error.message || "Unable to load financial information."
        );
      } finally {
        setIsLoading(false);
      }
    }

    fetchDashboardData();
  }, []);
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();

  const monthStart = new Date(
    currentYear,
    currentMonth,
    1
  );

  const monthEnd = new Date(
    currentYear,
    currentMonth + 1,
    0
  );

  const isDateInCurrentMonth = (dateValue) => {
    const date = new Date(`${dateValue}T00:00:00`);

    return (
      date.getFullYear() === currentYear &&
      date.getMonth() === currentMonth
    );
  };

  // Calculate current month's income
  const totalIncomeMinor = incomeRecords
    .filter((record) =>
      isDateInCurrentMonth(record.date_received)
    )
    .reduce(
      (total, record) => total + record.amount_minor,
      0
    );

  // Calculate current month's expenses
  const totalExpensesMinor = expenseRecords
    .filter((record) =>
      isDateInCurrentMonth(record.date_spent)
    )
    .reduce(
      (total, record) => total + record.amount_minor,
      0
    );

  // Calculate available balance
  const availableBalanceMinor =
    totalIncomeMinor - totalExpensesMinor;

  // Find budgets that overlap the current month
  const activeBudgets = budgetRecords.filter((budget) => {
    const budgetStart = new Date(
      `${budget.start_date}T00:00:00`
    );

    const budgetEnd = new Date(
      `${budget.end_date}T00:00:00`
    );

    return budgetStart <= monthEnd && budgetEnd >= monthStart;
  });

  // Prefer the overall budget when one exists
  const overallBudgets = activeBudgets.filter(
    (budget) => budget.category_id === null
  );

  const selectedBudgets =
    overallBudgets.length > 0
      ? overallBudgets
      : activeBudgets;

  const totalBudgetMinor = selectedBudgets.reduce(
    (total, budget) => total + budget.amount_minor,
    0
  );

  // Calculate remaining budget
  const hasActiveBudget = selectedBudgets.length > 0;

  const budgetRemainingMinor = hasActiveBudget
    ? totalBudgetMinor - totalExpensesMinor
    : null;
    // Calculate the percentage of the budget already used
const budgetUsedPercentage =
  hasActiveBudget && totalBudgetMinor > 0
    ? Math.round(
        (totalExpensesMinor / totalBudgetMinor) * 100
      )
    : 0;

// Prevent the progress bar from exceeding 100%
const progressWidth = Math.min(budgetUsedPercentage, 100);
    // Financial summary cards using real backend data
  const financialData = [
    {
      title: "Total Income",
      amount: totalIncomeMinor,
      change: "This month",
      description: "Based on recorded income",
      icon: ArrowDownRight,
      type: "income",
    },
    {
      title: "Total Expenses",
      amount: totalExpensesMinor,
      change: "This month",
      description: "Based on recorded expenses",
      icon: ArrowUpRight,
      type: "expense",
    },
    {
      title: "Available Balance",
      amount: availableBalanceMinor,
      change: "Current balance",
      description: "Income minus expenses this month",
      icon: Wallet,
      type: "balance",
    },
    {
      title: "Budget Remaining",
      amount: budgetRemainingMinor,
      change: hasActiveBudget
        ? "Current month"
        : "No active budget",
      description: hasActiveBudget
        ? "Remaining from your monthly budget"
        : "Create a budget to track your spending",
      icon: ChartNoAxesCombined,
      type: "budget",
    },
  ];
  const recentTransactions = [
  ...incomeRecords.map((record) => ({
    id: `income-${record.id}`,
    title: record.source || "Income",
    description: record.description || "Income received",
    amount: record.amount_minor,
    date: record.date_received,
    type: "income",
  })),

  ...expenseRecords.map((record) => ({
    id: `expense-${record.id}`,
    title: record.description || "Expense",
    description: "Expense recorded",
    amount: record.amount_minor,
    date: record.date_spent,
    type: "expense",
  })),
]
 .sort((a, b) => new Date(b.date) - new Date(a.date))
  .slice(0, 5);


// Add upcomingExpenses here
const upcomingExpenses = plannedExpenseRecords
  .filter((expense) => {
    const plannedDate = new Date(
      `${expense.planned_date}T00:00:00`
    );

    const todayStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );

    return (
      expense.status === "planned" &&
      plannedDate >= todayStart
    );
  })
  .sort(
    (a, b) =>
      new Date(a.planned_date) - new Date(b.planned_date)
  )
  .slice(0, 4);
  const { user, handleLogout } = useAuth();
  console.log("Logged-in user:", user);
  const username = user?.username || "User";

  return (
    <div className="dashboard-layout" id="dashboard">
      <Sidebar />

      <main className="dashboard-main">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Open navigation">
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            My Space <span>/</span> Dashboard
          </div>

          <div className="topbar-actions">
            <button className="notification-button" aria-label="Notifications">
              <Bell size={20} />
              <span className="notification-dot"></span>
            </button>

            <div className="profile-avatar">
  {user?.username?.trim()?.charAt(0).toUpperCase() || "U"}
</div>
          </div>
        </header>

        <div className="dashboard-content">
          {/* Welcome section */}
          <section className="welcome-section">
            <div className="welcome-text">
              <p className="welcome-date">
                {today.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>

              <h1>{getGreeting()}, {username}!</h1>

              <p className="welcome-message">
               Let's make today a good day for your money.
              </p>
              <button className="primary-button">
                <Plus size={18} />
                Add transaction
              </button>
            </div>

            <div className="welcome-illustration">
              <SpendWiseMascot />
              <div className="mascot-message">
                <Sparkles size={15} />
                Small steps make a big difference!
              </div>
            </div>
          </section>

          {/* Financial summary */}
          <section className="section">
            <div className="section-heading">
              <div>
                <h2>Your financial overview</h2>
                <p>Here's how your money is doing this month.</p>
              </div>

              <span className="period-label">
  {today.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })}
</span>
            </div>

            <div className="summary-grid">
              {financialData.map((item) => (
                <SummaryCard key={item.title} item={item} />
              ))}
            </div>
          </section>

          {/* Budget guidance */}
          <section className="guidance-section">
            <div className="guidance-icon">
              <Sparkles size={24} />
            </div>

            <div className="guidance-content">
              <h3>A little spending guidance</h3>

              <p>
  {hasActiveBudget
    ? budgetRemainingMinor >= 0
      ? `You have ${formatETB(budgetRemainingMinor)} remaining in your monthly budget. Keep an eye on your spending and remember to leave room for upcoming expenses.`
      : `You have exceeded your monthly budget by ${formatETB(Math.abs(budgetRemainingMinor))}. Consider reviewing your spending.`
    : "You don't have an active budget for this month yet. Create a budget to start tracking your spending."}
</p>

              <div className="budget-progress">
                <div className="progress-track">
                  <div
  className="progress-fill"
  style={{ width: `${progressWidth}%` }}
></div>
                </div>

                <span>
  {hasActiveBudget
    ? `${budgetUsedPercentage}% of budget used`
    : "No active budget"}
</span>
              </div>
            </div>
          </section>

          {/* Lower dashboard sections */}
          <section className="bottom-grid">
            <article className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <h2>Recent transactions</h2>
                  <p>Your latest money activities.</p>
                </div>

                <button className="text-button">View all</button>
              </div>

              {isLoading ? (
  <div className="empty-state">
    <p>Loading transactions...</p>
  </div>
) : dashboardError ? (
  <div className="empty-state">
    <p>{dashboardError}</p>
  </div>
) : recentTransactions.length === 0 ? (
  <div className="empty-state">
    <ArrowLeftRight size={28} />

    <h3>Your transactions will appear here</h3>

    <p>
      Once you record your income and expenses,
      you can track them here.
    </p>
  </div>
) : (
  <div className="recent-transactions-list">
    {recentTransactions.map((transaction) => (
      <div className="recent-transaction-item" key={transaction.id}>
        <div className="transaction-info">
          <div
            className={`transaction-icon ${transaction.type}`}
          >
            {transaction.type === "income" ? (
              <ArrowDownRight size={20} />
            ) : (
              <ArrowUpRight size={20} />
            )}
          </div>

          <div>
            <h3>{transaction.title}</h3>
            <p>
              {transaction.type === "income" ? "Income" : "Expense"} ·{" "}
              {new Date(`${transaction.date}T00:00:00`).toLocaleDateString(
                "en-US",
                {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }
              )}
            </p>
          </div>
        </div>

        <strong className={transaction.type}>
          {transaction.type === "income" ? "+" : "-"}
          {formatETB(transaction.amount)}
        </strong>
      </div>
    ))}
  </div>
)}
            </article>

            <article className="dashboard-panel">
              <div className="panel-heading">
                <div>
                  <h2>Upcoming expenses</h2>
                  <p>Things you are planning for.</p>
                </div>

                <CalendarDays size={21} />
              </div>

              {isLoading ? (
  <div className="empty-state">
    <p>Loading upcoming expenses...</p>
  </div>
) : dashboardError ? (
  <div className="empty-state">
    <p>{dashboardError}</p>
  </div>
) : upcomingExpenses.length === 0 ? (
  <div className="empty-state">
    <CalendarDays size={28} />

    <h3>Nothing planned yet</h3>

    <p>
      Add a planned expense to prepare for
      upcoming payments.
    </p>
  </div>
) : (
  <div className="upcoming-expenses-list">
    {upcomingExpenses.map((expense) => (
      <div className="upcoming-expense-item" key={expense.id}>
        <div className="upcoming-expense-info">
          <div className="upcoming-expense-icon">
            <CalendarDays size={20} />
          </div>

          <div>
            <h3>{expense.title}</h3>

            <p>
              {new Date(
                `${expense.planned_date}T00:00:00`
              ).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
        </div>

        <strong>{formatETB(expense.amount_minor)}</strong>
      </div>
    ))}
  </div>
)}
            </article>
          </section>

          <footer className="dashboard-footer">
            Made for your financial peace of mind. 💚
          </footer>
        </div>
      </main>
    </div>
  );
}

export { Sidebar };
export default Dashboard;