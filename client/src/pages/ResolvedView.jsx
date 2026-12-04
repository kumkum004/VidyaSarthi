import { Check } from "lucide-react";
import { Button, Kpi } from "../components/CommonUI";
import {
  canOfficerResolve,
  getShortIssueTitle,
  normalizeCategoryGroup,
} from "../utils/helpers";

export function ResolvedView({ issues, orders, user, onReopenIssue }) {
  const resolvedIssues = issues.filter(
    (i) => i.status === "Resolved" || i.status === "Closed",
  );
  const resolvedOrders = orders.filter((o) => o.status === "Resolved");

  return (
    <section className="resolved-page">
      <div className="page-heading">
        <div>
          <p className="crumb">HOME / RESOLVED</p>
          <h1>Resolved issues</h1>
          <p>Verified and resolved school concerns.</p>
        </div>
      </div>

      <div className="kpis">
        <Kpi value={String(resolvedIssues.length)} label="Resolved issues" />
        <Kpi value={String(resolvedOrders.length)} label="Resolved orders" />
        <Kpi
          value={String(
            resolvedIssues.reduce(
              (sum, x) => sum + (Number(x.students) || 0),
              0,
            ),
          )}
          label="Students helped"
        />
      </div>

      {resolvedIssues.length === 0 ? (
        <article className="complaint-card empty-state">
          <Check size={26} />
          <h2>No resolved issues yet</h2>
          <p>
            Verified and resolved complaints will appear here once marked
            resolved.
          </p>
        </article>
      ) : (
        resolvedIssues.map((iss, idx) => (
          <article
            className="complaint-card resolved-card"
            key={`${iss._id || iss.ticket}-${idx}`}
          >
            <div className="ticket-top">
              <span>{iss.ticket || `VS-${101 + idx}`}</span>
              <span className="badge resolved">Resolved</span>
            </div>
            <h2>{getShortIssueTitle(iss)}</h2>
            <p>
              {normalizeCategoryGroup(iss.category)} · {iss.block} ·{" "}
              {iss.students || 0} students affected
            </p>
            {(iss.resolutionNote || iss.fieldRemarks) && (
              <p className="resolution-note">
                Explanation: {iss.resolutionNote || iss.fieldRemarks}
              </p>
            )}
            {canOfficerResolve(user, iss) && (
              <div className="ticket-actions">
                <Button kind="outline" onClick={() => onReopenIssue(iss)}>
                  Re-open issue
                </Button>
              </div>
            )}
          </article>
        ))
      )}
    </section>
  );
}