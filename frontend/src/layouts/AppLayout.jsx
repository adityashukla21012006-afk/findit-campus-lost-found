import React from "react";
import { LogOut, Plus, ScanLine, Search, ShieldCheck, FileText, ClipboardCheck } from "lucide-react";

const VIEW_LABELS = {
  browse: "Browse items",
  reports: "My reports",
  report: "Report an item",
  edit: "Edit report",
  details: "Item details",
  claims: "My claims",
  "admin-claims": "Review claims",
  admin: "Administration",
  login: "Sign in",
  register: "Register",
};

export function AppLayout({ view, user, onNavigate, onSignOut, children }) {
  const navClass = (target) => (view === target ? "nav-item active" : "nav-item");

  return (
    <div className="layout">
      <aside className="sidebar">
        <button type="button" className="brand" onClick={() => onNavigate("browse")}>
          <span className="brand-icon">
            <ScanLine size={20} />
          </span>
          FindIt.
        </button>
        <small className="brand-tagline">YOUR CAMPUS, CONNECTED</small>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          <button type="button" className={navClass("browse")} onClick={() => onNavigate("browse")}>
            <Search size={17} />
            Browse items
          </button>
          <button
            type="button"
            className={navClass("report")}
            onClick={() => onNavigate(user ? "report" : "login")}
          >
            <Plus size={17} />
            Report an item
          </button>
          <button
            type="button"
            className={navClass("reports")}
            onClick={() => onNavigate(user ? "reports" : "login")}
          >
            <FileText size={17} />
            My reports
          </button>
          <button
            type="button"
            className={navClass("claims")}
            onClick={() => onNavigate(user ? "claims" : "login")}
          >
            <ClipboardCheck size={17} />
            My claims
          </button>
          {user?.role === "admin" && (
            <button
              type="button"
              className={view === "admin" || view === "admin-claims" ? "nav-item active" : "nav-item"}
              onClick={() => onNavigate("admin")}
            >
              <ShieldCheck size={17} />
              Administrator
            </button>
          )}
        </nav>

        <p className="sidebar-note">
          FastAPI + PostgreSQL
          <br />
          Contact details and claims stay private to authorized users.
        </p>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <span className="breadcrumb">Workspace / {VIEW_LABELS[view] || view}</span>
          {user ? (
            <button type="button" className="topbar-btn" onClick={onSignOut}>
              <LogOut size={16} />
              {user.display_name} · Sign out
            </button>
          ) : (
            <button type="button" className="topbar-btn" onClick={() => onNavigate("login")}>
              Sign in
            </button>
          )}
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
