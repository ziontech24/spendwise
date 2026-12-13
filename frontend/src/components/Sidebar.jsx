import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Users,
  CalendarDays,
  ChartNoAxesCombined,
  Settings,
  Sparkles,
  LogOut,
  HandCoins,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navigationItems = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Transactions", icon: ArrowLeftRight, path: "/transactions" },
  { label: "Budgets", icon: Wallet, path: "/budgets" },
  { label: "Debt Management", icon: HandCoins, path: "/debts" },
  { label: "People & Money", icon: Users, path: "/people-money" },
  { label: "Planned Expenses", icon: CalendarDays, path: "/planned-expenses" },
  { label: "Reports", icon: ChartNoAxesCombined, path: "/reports" },
];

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

export default Sidebar;