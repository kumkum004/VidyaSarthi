import { useState } from "react";
import { ArrowRight, Download, X } from "lucide-react";
import { Button } from "../components/CommonUI";
import {
  BLOCK_OPTIONS,
  getCleanDisplayStatus,
  getShortIssueTitle,
  isDeoUser,
  normalizeCategoryGroup,
} from "../utils/helpers";

function getReportCount(issue) {
  if (Array.isArray(issue?.schoolReports) && issue.schoolReports.length > 0) {
    const nestedTotal = issue.schoolReports.reduce(
      (sum, r) =>
        sum + (Array.isArray(r.complaints) && r.complaints.length > 0 ? r.complaints.length : 1),
      0,
    );
    return Math.max(nestedTotal, Number(issue.groupedCount) || 1);
  }
  return Math.max(1, Number(issue?.groupedCount) || Number(issue?.schools) || 1);
}

function resolveOfficerBlock(user) {
  if (!user) return "";
  const candidates = [
    user.block,
    user.assignedBlock,
    user.blockName,
    user.office,
    user.jurisdiction,
    user.role,
    user.school,
    user.district,
  ]
    .filter(Boolean)
    .map((v) => String(v).trim());

  for (const val of candidates) {
    const exact = BLOCK_OPTIONS.find(
      (b) => b.toLowerCase() === val.toLowerCase(),
    );
    if (exact) return exact;
    const partial = BLOCK_OPTIONS.find((b) =>
      val.toLowerCase().includes(b.toLowerCase()),
    );
    if (partial) return partial;
  }
  return String(user.block || user.assignedBlock || "").trim();
}

function ReportModal({
  close,
  issues = [],
  orders = [],
  totalFiledCount = 0,
  resolvedCount = 0,
  scopeTitle = "District Summary",
}) {
  const openIssues = issues.filter(
    (i) => i.status !== "Resolved" && i.status !== "Closed",
  );
  return (
    <div className="modal-back">
      <article className="monthly-modal">
        <header>
          <div>
            <h2>Live school report ({scopeTitle})</h2>
            <span>Current session summary</span>
            <small>Generated from submitted complaints and orders</small>
          </div>
          <button type="button" onClick={close}>
            <X />
          </button>
        </header>
        <div className="modal-stats">
          <div>
            <b>Complaints filed</b>
            <strong>{totalFiledCount}</strong>
            <span>Submitted in scope</span>
          </div>
          <div>
            <b>Complaints resolved</b>
            <strong>{resolvedCount}</strong>
            <span>Verified &amp; resolved</span>
          </div>
          <div>
            <b>Active orders</b>
            <strong>
              {
                orders.filter(
                  (o) => o.status !== "Draft" && o.status !== "Resolved",
                ).length
              }
            </strong>
            <span>Issued orders</span>
          </div>
        </div>
        <div className="modal-columns">
          <article>
            <h3>Open issue groups ({openIssues.length})</h3>
            <span>Awaiting resolution</span>
            {openIssues.length === 0 ? (
              <p style={{ marginTop: 12 }}>No open complaints right now.</p>
            ) : (
              openIssues.map((item, idx) => (
                <div key={`${item.ticket || idx}-${idx}`}>
                  <h4>
                    {getShortIssueTitle(item)} ({getReportCount(item)} reports)
                  </h4>
                  <p>
                    {normalizeCategoryGroup(item.category)} · {item.block} ·{" "}
                    {item.students || 0} students
                  </p>
                </div>
              ))
            )}
          </article>
          <article>
            <h3>Action orders ({orders.length})</h3>
            <span>Issued orders</span>
            {orders.length === 0 ? (
              <p style={{ marginTop: 12 }}>No action orders created yet.</p>
            ) : (
              orders.map((ord, idx) => (
                <div key={`${ord.orderNo || idx}-${idx}`}>
                  <h4>
                    {ord.orderNo || `ORD-${idx + 1}`} · {ord.title}
                  </h4>
                  <p>
                    {ord.assignedTo} · {getCleanDisplayStatus(ord.status)}
                  </p>
                </div>
              ))
            )}
          </article>
        </div>
        <footer>
          <Button kind="outline" onClick={close}>
            Close
          </Button>
          <Button
            onClick={() => {
              const summaryText = [
                `Vidya Sarthi Live Report — ${scopeTitle}`,
                `Complaints filed: ${totalFiledCount}`,
                `Complaints resolved: ${resolvedCount}`,
                `Orders created: ${orders.length}`,
              ].join("\n");
              const a = document.createElement("a");
              a.href =
                "data:text/plain;charset=utf-8," +
                encodeURIComponent(summaryText);
              a.download = `vidya-sarthi-${scopeTitle.toLowerCase().replaceAll(/\s+/g, "-")}-report.txt`;
              a.click();
            }}
          >
            <Download size={16} /> Download summary
          </Button>
        </footer>
      </article>
    </div>
  );
}

export function Reports({ user, issues = [], orders = [] }) {
  const [modal, setModal] = useState(false);
  const deoMode = isDeoUser(user);

  const userBlock = !deoMode ? resolveOfficerBlock(user) : "";
  const userBlockLower = userBlock.toLowerCase();

  const officerName = (user && user.name) || "Authority Officer";
  const officerRole = (user && user.role) || (deoMode ? "DEO" : "BEO");
  const districtText =
    user && user.district ? `${user.district} · Education` : "Education Portal";

  const scopedIssues =
    !deoMode && userBlockLower
      ? issues.filter(
          (i) => String(i.block || "").trim().toLowerCase() === userBlockLower,
        )
      : issues;

  const scopedOrders =
    !deoMode && userBlockLower
      ? orders.filter((o) => {
          const orderBlock = String(o.block || "").trim().toLowerCase();
          if (orderBlock) return orderBlock === userBlockLower;
          return scopedIssues.some(
            (iss) =>
              (iss.ticket && iss.ticket === o.ticket) ||
              (iss._id && iss._id === o.issueId),
          );
        })
      : orders;

  const totalFiledCount = scopedIssues.reduce(
    (sum, i) => sum + getReportCount(i),
    0,
  );
  const resolvedCount = scopedIssues
    .filter((i) => i.status === "Resolved" || i.status === "Closed")
    .reduce((sum, i) => sum + getReportCount(i), 0);
  const activeOrdersCount = scopedOrders.filter(
    (o) => o.status !== "Draft" && o.status !== "Resolved",
  ).length;
  const groupedCount = scopedIssues.filter((i) => getReportCount(i) > 1).length;

  const targetBlocks =
    !deoMode && userBlock ? [userBlock] : BLOCK_OPTIONS;

  const liveBlocks = targetBlocks.map((bName) => {
    const matching = scopedIssues.filter(
      (i) =>
        String(i.block || "").trim().toLowerCase() === bName.toLowerCase(),
    );
    const bResolved = matching
      .filter((i) => i.status === "Resolved" || i.status === "Closed")
      .reduce((sum, i) => sum + getReportCount(i), 0);
    const bOpen = matching
      .filter((i) => i.status !== "Resolved" && i.status !== "Closed")
      .reduce((sum, i) => sum + getReportCount(i), 0);
    return {
      name: bName,
      resolved: bResolved,
      open: bOpen,
      state: bOpen > 0 ? "Active" : "Clear",
    };
  });

  const maxBlockResolved = Math.max(1, ...liveBlocks.map((b) => b.resolved));
  const scopeTitle = deoMode
    ? "District-wide"
    : userBlock
      ? `${userBlock} Block`
      : "Block";

  return (
    <section className="reports">
      <div className="report-action">
        <Button onClick={() => setModal(true)}>
          Create report <ArrowRight size={17} />
        </Button>
      </div>
      <div className="report-banner">
        <div>
          <p>
            {deoMode
              ? "EDUCATION COMMAND / DISTRICT SNAPSHOT"
              : `${(userBlock || "BLOCK").toUpperCase()} / LIVE SNAPSHOT`}
          </p>
          <h1>
            Small steps.
            <br />
            {deoMode ? "District-wide change." : `${scopeTitle} progress.`}
          </h1>
          <span>
            Live progress built from complaints, orders, and verified
            resolutions.
          </span>
        </div>
        <div className="report-stats">
          <strong>{resolvedCount}</strong>
          <b>complaints resolved</b>
          <small>{totalFiledCount} total filed</small>
        </div>
        <div>
          <strong>{totalFiledCount}</strong>
          <span>total complaints filed</span>
          <hr />
          <strong>{activeOrdersCount} orders</strong>
          <span>active action orders</span>
        </div>
      </div>
      <h2 className="block-title">
        <span>01</span> {deoMode ? "Block progress" : "My block summary"}{" "}
        <small>LIVE COMPLAINT STATUS</small>
      </h2>
      <div className="block-list">
        {liveBlocks.map((b, i) => (
          <article key={b.name}>
            <span className="block-no">{String(i + 1).padStart(2, "0")}</span>
            <div className="block-name">
              <b>{b.name}</b>
              <small>Block Education Office</small>
            </div>
            <div className="progress">
              <b>{b.resolved} resolved</b>
              <span>
                <i
                  style={{ width: `${(b.resolved / maxBlockResolved) * 100}%` }}
                />
              </span>
            </div>
            <div className={b.open ? "attention" : ""}>
              <b>{b.open} open</b>
              <small>{b.open ? "Active concerns" : "No open issues"}</small>
            </div>
            <strong className={b.state.replaceAll(" ", "-").toLowerCase()}>
              {b.state}
            </strong>
          </article>
        ))}
      </div>
      {deoMode && (
        <div className="shared">
          <strong>{groupedCount}</strong>
          <div>
            <h2>Grouped issues. Collective impact.</h2>
            <p>
              Complaints sharing the same problem and block are grouped
              together.
            </p>
          </div>
          <span>
            <b>{officerName}</b>
            <small>
              {officerRole} · {districtText}
            </small>
          </span>
        </div>
      )}
      {modal && (
        <ReportModal
          close={() => setModal(false)}
          issues={scopedIssues}
          orders={scopedOrders}
          totalFiledCount={totalFiledCount}
          resolvedCount={resolvedCount}
          scopeTitle={scopeTitle}
        />
      )}
    </section>
  );
}