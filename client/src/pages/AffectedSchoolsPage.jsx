import { ChevronRight, School } from "lucide-react";
import { Button } from "../components/CommonUI";
import { getShortIssueTitle } from "../utils/helpers";

function formatSchoolTitle(name = "") {
  return String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      if (word.toUpperCase() === word && word.length <= 5) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

export function AffectedSchoolsPage({ drill, setDrill, go }) {
  const { issue, schools } = drill || {};
  if (!issue || !schools) return null;

  return (
    <section className="drill-page">
      <div className="drill-header">
        <div>
          <p className="crumb">SCHOOL ISSUES / AFFECTED SCHOOLS</p>
          <h2>{getShortIssueTitle(issue)}</h2>
          <p>
            {schools.length} affected school{schools.length === 1 ? "" : "s"} ·{" "}
            {issue.students || 0} students · {issue.block}
          </p>
        </div>
        <Button kind="outline" onClick={() => go("create-order")}>
          Create action order
        </Button>
      </div>
      <h3>Affected schools</h3>
      <p className="drill-sub">
        Tap a school to view full complaints and photo proof.
      </p>
      <div className="school-list">
        {schools.map((s) => (
          <button
            type="button"
            className="school-row"
            onClick={() => {
              setDrill({ ...drill, selectedSchool: s.id });
              go("school-detail");
            }}
            key={s.id}
          >
            <span className="school-avatar">
              <School size={18} />
            </span>
            <div className="school-info">
              <b>{formatSchoolTitle(s.name)}</b>
              <span>
                {s.reports} report{s.reports > 1 ? "s" : ""} · {s.block}
              </span>
            </div>
            <div className="school-meta">
              <span className="chip">{s.students} students</span>
              <span className={`chip ${s.daysPending > 3 ? "warn" : "ok"}`}>
                {s.daysPending} days pending
              </span>
            </div>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </section>
  );
}