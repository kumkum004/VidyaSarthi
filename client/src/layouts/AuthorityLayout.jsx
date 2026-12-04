import { useState } from "react";
import { ArrowLeft, LogOut, Menu, X } from "lucide-react";
import { Brand } from "../components/CommonUI";
import { navs } from "../utils/helpers";

export function AuthorityLayout({ page, go, back, children, user, signOut }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const officerName = (user && user.name) || "Authority Officer";
  const officerRole = (user && user.role) || "BEO";
  const districtLabel =
    user && user.district
      ? `${officerRole} · ${user.district}`.toUpperCase()
      : `${officerRole} PORTAL`.toUpperCase();

  const navItems = Array.isArray(navs) ? navs : [];

  const pickPage = (target) => {
    setMenuOpen(false);
    go(target);
  };

  return (
    <div className="app-shell">
      <aside className="authority-side">
        <Brand compact />
        <p className="district">{districtLabel}</p>
        <nav>
          {navItems.map((n) => (
            <button
              key={n.key}
              type="button"
              className={page === n.key ? "active" : ""}
              onClick={() => pickPage(n.key)}
            >
              {n.label}
            </button>
          ))}
        </nav>
        <div className="officer">
          <span>{officerRole}</span>
          <b>{officerName}</b>
          <small>Your workspace</small>
          <button type="button" onClick={signOut}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
        <button
          type="button"
          className="menu-toggle"
          aria-label="Open navigation menu"
          onClick={() => setMenuOpen(true)}
        >
          <Menu size={20} />
        </button>
      </aside>

      <div
        className={`drawer-backdrop ${menuOpen ? "open" : ""}`}
        onClick={() => setMenuOpen(false)}
      />
      <aside className={`mobile-drawer ${menuOpen ? "open" : ""}`}>
        <div className="drawer-top">
          <Brand compact />
          <button
            type="button"
            className="drawer-close"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <p className="district drawer-district">{districtLabel}</p>
        <nav>
          {navItems.map((n) => (
            <button
              key={n.key}
              type="button"
              className={page === n.key ? "active" : ""}
              onClick={() => pickPage(n.key)}
            >
              {n.label}
            </button>
          ))}
        </nav>
        <div className="officer">
          <span>{officerRole}</span>
          <b>{officerName}</b>
          <small>Your workspace</small>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              signOut();
            }}
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <button
            type="button"
            className="app-back"
            onClick={() => back("landing")}
          >
            <ArrowLeft size={15} /> Back
          </button>
          <span>
            {page === "dashboard"
              ? "HOME / SCHOOL ISSUES"
              : page === "orders"
                ? "HOME / ORDERS"
                : page === "resolved"
                  ? "HOME / RESOLVED"
                  : "OPERATIONS / " + page.replaceAll("-", " ").toUpperCase()}
          </span>
          <span>{officerName}</span>
        </header>
        {children}
      </main>
    </div>
  );
}