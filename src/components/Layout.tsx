import { useContext, useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  Menu,
  Moon,
  Sun,
  Zap,
  UserCircle,
  ChevronDown,
} from "lucide-react";
import { useTheme } from "../theme";
import type { Role } from "../types";
import { AuthContext, clearSession } from "../features/auth/session";
import API from "../services/http";
import { message } from "../features/auth/session";
import { Bell as NotificationBell } from "../features/workspace/Account";
const menus: Record<Role, { label: string; path: string }[]> = {
  user: [
    { label: "Dashboard", path: "/user/dashboard" },
    { label: "Bills & Payments", path: "/user/bills" },
    { label: "Meter Data", path: "/user/meter-data" },
    { label: "Alerts", path: "/user/alerts" },
  ],
  zone: [
    { label: "Dashboard", path: "/zone/dashboard" },
    { label: "Meter Management", path: "/zone/meters" },
    { label: "User Management", path: "/zone/users" },
    { label: "Reports & Analytics", path: "/zone/reports" },
    { label: "Alerts", path: "/zone/alerts" },
    { label: "Settings", path: "/zone/settings" },
  ],
  enterprise: [
    { label: "Dashboard", path: "/enterprise/dashboard" },
    { label: "Zone Management", path: "/enterprise/zones" },
    { label: "Meter Management", path: "/enterprise/meters" },
    { label: "User & Role Management", path: "/enterprise/users" },
    { label: "Reports & Analytics", path: "/enterprise/reports" },
    { label: "Alerts", path: "/enterprise/alerts" },
    { label: "Audit Logs", path: "/enterprise/audit-logs" },
    { label: "Settings", path: "/enterprise/settings" },
  ],
};
export default function Layout() {
  const loc = useLocation(),
    nav = useNavigate(),
    [open, setOpen] = useState(false),
    [profile, setProfile] = useState(false);
  const { dark, toggle } = useTheme();
  const user = useContext(AuthContext)!;
  const role = user.area;
  const title = useMemo(
    () =>
      menus[role].find((m) => m.path === loc.pathname)?.label ??
      (loc.pathname === "/profile" ? "Profile & Settings" : "MDMS"),
    [role, loc.pathname],
  );
  return (
    <div className="shell">
      <aside className={`sidebar ${open ? "show" : ""}`}>
        <div className="brand">
          <span className="brand-icon">
            <Zap size={19} />
          </span>
          <span>MDMS</span>
        </div>
        <div className="role-label">
          {role === "user"
            ? "CUSTOMER PORTAL"
            : role === "zone"
              ? "ZONE ADMIN"
              : "ENTERPRISE"}
        </div>
        <nav>
          {menus[role].map((m) => (
            <NavLink
              key={m.path}
              to={m.path}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                isActive ? "nav-item active" : "nav-item"
              }
            >
              {m.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          Meter Data Management
          <br />
          <small>Phase 2</small>
        </div>
      </aside>
      {open && (
        <button
          className="scrim"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        />
      )}
      <section className="main-area">
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            onClick={() => setOpen(!open)}
          >
            <Menu />
          </button>
          <div>
            <div className="eyebrow">METER DATA MANAGEMENT SYSTEM</div>
            <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <NotificationBell />
            <button className="icon-btn" onClick={toggle} title="Toggle theme">
              {dark ? <Sun /> : <Moon />}
            </button>
            <select aria-label="Language" className="language">
              <option>English</option>
              <option>Hindi (demo)</option>
            </select>
            <div className="profile-wrap">
              <button
                className="profile-btn"
                onClick={() => setProfile(!profile)}
              >
                <UserCircle /> <span>{user.name}</span>
                <ChevronDown size={15} />
              </button>
              {profile && (
                <div className="profile-menu">
                  <button
                    onClick={() => {
                      nav("/profile");
                      setProfile(false);
                    }}
                  >
                    Profile & Settings
                  </button>
                  <button
                    onClick={async () => {
                      let authError: string | undefined;
                      try {
                        await API.post("/auth/logout");
                      } catch (error) {
                        authError = message(error);
                      } finally {
                        clearSession();
                        nav("/login", {
                          replace: true,
                          state: authError ? { authError } : null,
                        });
                      }
                    }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </section>
    </div>
  );
}
