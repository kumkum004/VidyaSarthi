import { useState } from "react";
import {
  ArrowLeft,
  ClipboardList,
  LogOut,
  Menu,
  Plus,
  Users,
  X,
} from "lucide-react";
import { LogoMark } from "../components/CommonUI";
import { RaiseIssue } from "../pages/RaiseIssue";
import { Tracker } from "../pages/Tracker";
import { CitizenProfile } from "../pages/CitizenProfile";

const NAV_ITEMS = [
  { id: "raise", label: "Report issue", Icon: Plus },
  { id: "tracker", label: "My complaints", Icon: ClipboardList },
  { id: "profile", label: "My profile", Icon: Users },
];

function NavButtons({ page, onSelect }) {
  return (
    <nav>
      {NAV_ITEMS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className={page === id ? "active" : ""}
          onClick={() => onSelect(id)}
        >
          <Icon /> {label}
        </button>
      ))}
    </nav>
  );
}

export function CitizenLayout({
  page,
  go,
  back,
  issues,
  setIssues,
  setSelectedIssue,
  notice,
  user,
  signOut,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const displayName = (user && user.name) || "Citizen User";
  const displayRole = (user && user.role) || "Student / Parent / Teacher";

  const pickPage = (target) => {
    setMenuOpen(false);
    go(target);
  };

  return (
    <div className="app-shell citizen-shell">
      <aside className="citizen-side">
        <div className="community-brand">
          <LogoMark size={24} />
          <span>
            VIDYA SARTHI
            <br />
            <b>COMMUNITY</b>
          </span>
        </div>

        <NavButtons page={page} onSelect={pickPage} />

        <div className="citizen-account">
          <span>{displayRole}</span>
          <b>{displayName}</b>
          <button type="button" className="signout" onClick={signOut}>
            <LogOut /> Sign out
          </button>
        </div>

        <button
          type="button"
          className="menu-toggle"
          aria-label="Open menu"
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
          <div className="community-brand" style={{ margin: 0 }}>
            <LogoMark size={24} />
            <span>
              VIDYA SARTHI
              <br />
              <b>COMMUNITY</b>
            </span>
          </div>
          <button
            type="button"
            className="drawer-close"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <NavButtons page={page} onSelect={pickPage} />

        <div className="officer">
          <span>{displayRole}</span>
          <b>{displayName}</b>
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

      <main className="content citizen-content">
        <button
          type="button"
          className="app-back"
          onClick={() => back("landing")}
        >
          <ArrowLeft size={15} /> Back
        </button>

        {page === "raise" ? (
          <RaiseIssue
            go={go}
            setIssues={setIssues}
            setSelectedIssue={setSelectedIssue}
            notice={notice}
            issues={issues}
            user={user}
          />
        ) : page === "profile" ? (
          <CitizenProfile notice={notice} user={user} />
        ) : (
          <Tracker
            issues={issues}
            setIssues={setIssues}
            notice={notice}
            go={go}
            user={user}
          />
        )}
      </main>
    </div>
  );
}