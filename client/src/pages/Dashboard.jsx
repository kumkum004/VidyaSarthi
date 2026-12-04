import { useState } from "react";
import { ChevronRight, ClipboardList } from "lucide-react";
import { Button, Kpi } from "../components/CommonUI";
import {
  BLOCK_OPTIONS,
  getCleanDisplayStatus,
  getDeoForBlock,
  getShortIssueTitle,
  isDeoUser,
  normalizeCategoryGroup,
  PRIORITY_RANK,
} from "../utils/helpers";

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
  return "";
}

function isOrderAlreadyIssued(issue) {
  if (!issue) return false;
  const clean = String(getCleanDisplayStatus(issue.status) || "")
    .trim()
    .toLowerCase();
  return (
    Boolean(issue.orderIssued) ||
    Boolean(issue.orderNo) ||
    clean === "order issued" ||
    clean === "proof submitted" ||
    clean === "pending verification" ||
    clean === "resolved" ||
    clean === "closed"
  );
}

function IssueRow({ issue, selected, choose, index, onDrill }) {
  const handleDrill = (e) => {
    e.stopPropagation();
    onDrill(issue);
  };

  const issueId = issue._id || issue.ticket || `row-${index}`;
  const schoolCount = Math.max(1, Number(issue.schools) || 1);
  const studentCount = Math.max(0, Number(issue.students) || 0);
  const groupCount =
    Number(issue.groupedCount) || (schoolCount > 1 ? schoolCount : 0);
  const groupLabel = normalizeCategoryGroup(issue.category);
  const shortTitle = getShortIssueTitle(issue);

  return (
    <button
      type="button"
      onClick={() => choose(issue)}
      className={`issue-row ${selected === issueId ? "selected" : ""}`}
    >
      <span className="serial">{String(index + 1).padStart(2, "0")}</span>
      <div>
        <small className={issue.priority === "High" ? "red" : ""}>
          {groupLabel.toUpperCase()} / {(issue.priority || "Normal").toUpperCase()}
        </small>
        <b>{shortTitle}</b>
        <span>
          {issue.block} · {schoolCount} school{schoolCount === 1 ? "" : "s"} ·{" "}
          {studentCount} students
          {groupCount > 1 && (
            <span className="group-pill">Grouped • {groupCount} reports</span>
          )}
        </span>
      </div>
      <em>{getCleanDisplayStatus(issue.status)}</em>
      <ChevronRight className="drill" onClick={handleDrill} />
    </button>
  );
}

function IssueDetail({
  issue,
  deoMode,
  go,
  onForwardToDeo,
  onOpenCreateOrder,
  onOpenDetail,
}) {
  if (!issue) {
    return (
      <article className="issue-detail empty-state">
        <ClipboardList size={24} />
        <h2>No issue selected</h2>
        <p>Select an issue from the queue to view details and take action.</p>
      </article>
    );
  }

  const deoName = getDeoForBlock(issue.block);
  const shortTitle = getShortIssueTitle(issue);
  const studentCount = Math.max(0, Number(issue.students) || 0);
  const schoolCount = Math.max(1, Number(issue.schools) || 1);
  const forwardedToDeo = Boolean(issue.sentToDeo);
  const orderIssued = isOrderAlreadyIssued(issue);

  const affectedSchoolsText =
    schoolCount > 1
      ? `${schoolCount} schools in ${issue.block} block`
      : `${issue.schoolName ? `${issue.schoolName} · ` : ""}${issue.block} block`;

  return (
    <article className="issue-detail">
      <small>
        {issue.ticket || "ISSUE"} /{" "}
        {normalizeCategoryGroup(issue.category).toUpperCase()}
      </small>
      <h2>{shortTitle}</h2>
      <strong>{studentCount}</strong>
      <span>students affected</span>

      <div className="detail-meta">
        <small>AFFECTED SCHOOLS</small>
        <b>{schoolCount}</b>
        <span>{affectedSchoolsText}</span>
      </div>

      <div className="detail-meta">
        <small>STATUS</small>
        <b>{getCleanDisplayStatus(issue.status)}</b>
        <span>
          {issue.deadline ||
            (forwardedToDeo
              ? `Escalated to ${deoName}`
              : "7-day / 15-day SLA active")}
        </span>
      </div>

      <Button kind="outline" onClick={onOpenDetail}>
        View complaint &amp; photo proof
      </Button>

      {deoMode ? (
        orderIssued ? (
          <>
            <Button kind="outline" disabled>
              Order already issued
            </Button>
            <Button kind="outline" onClick={() => go("orders")}>
              View order
            </Button>
          </>
        ) : (
          <Button onClick={() => onOpenCreateOrder(issue, "deo-issue")}>
            Create action order
          </Button>
        )
      ) : (
        <>
          {orderIssued ? (
            <>
              <Button kind="outline" disabled>
                Order already issued
              </Button>
              <Button kind="outline" onClick={() => go("orders")}>
                View order
              </Button>
            </>
          ) : (
            <Button
              disabled={forwardedToDeo}
              onClick={() => onOpenCreateOrder(issue, "beo-direct")}
            >
              {forwardedToDeo ? `Handled by ${deoName}` : "Create action order"}
            </Button>
          )}
          <Button
            kind="outline"
            disabled={forwardedToDeo || orderIssued}
            onClick={() => onForwardToDeo(issue)}
          >
            {forwardedToDeo ? "Sent to DEO" : `Send to ${deoName}`}
          </Button>
        </>
      )}
    </article>
  );
}

export function Dashboard({
  issues = [],
  selected,
  choose,
  setDrillState,
  go,
  user,
  onForwardToDeo,
  onOpenCreateOrder,
}) {
  const [tab, setTab] = useState("All active");
  const deoMode = isDeoUser(user);
  const userBlock = !deoMode ? resolveOfficerBlock(user).toLowerCase() : "";

  const generateSchools = (issue) => {
    if (Array.isArray(issue.schoolReports) && issue.schoolReports.length > 0) {
      return issue.schoolReports.map((r, idx) => {
        const firstComp = r.complaints && r.complaints[0];
        const photoSrc =
          firstComp?.photoDataUrl ||
          r.photoDataUrl ||
          issue.photoDataUrl ||
          "";
        return {
          id: `sch-${issue.ticket || issue._id}-${idx}`,
          name: r.schoolName || issue.schoolName || "Reported School",
          block: r.block || issue.block,
          students: Number(r.studentsAffected) || Number(issue.students) || 0,
          reports: (r.complaints && r.complaints.length) || 1,
          daysPending: Number(r.daysPending) || 0,
          description:
            (firstComp && firstComp.description) || issue.description || "",
          complaints: r.complaints || [],
          photo: photoSrc,
        };
      });
    }

    return [
      {
        id: `sch-${issue.ticket || issue._id}-0`,
        name: issue.schoolName || "Reported School",
        block: issue.block,
        students: Number(issue.students) || 0,
        reports: Number(issue.groupedCount) || 1,
        daysPending: Number(issue.daysPending) || 0,
        description: issue.description || "",
        complaints: [],
        photo: issue.photoDataUrl || "",
      },
    ];
  };

  const roleScopedIssues = deoMode
    ? issues.filter((x) => Boolean(x.sentToDeo))
    : userBlock
      ? issues.filter(
          (x) => String(x.block || "").trim().toLowerCase() === userBlock,
        )
      : [];

  const filtered = roleScopedIssues.filter((x) => {
    if (x.status === "Resolved" || x.status === "Closed") return false;
    if (tab === "Sent to DEO") return Boolean(x.sentToDeo);
    if (tab === "Grouped issues")
      return (Number(x.groupedCount) || 0) > 1 || (Number(x.schools) || 0) > 1;
    return true;
  });

  const sortedFiltered = [...filtered].sort((a, b) => {
    const rankA =
      PRIORITY_RANK[String(a.priority || "").toLowerCase().trim()] ?? 9;
    const rankB =
      PRIORITY_RANK[String(b.priority || "").toLowerCase().trim()] ?? 9;
    if (rankA !== rankB) return rankA - rankB;
    return (Number(b.students) || 0) - (Number(a.students) || 0);
  });

  const getIssueKey = (item) =>
    typeof item === "string" ? item : item?._id || item?.ticket || "";

  const selectedKey = getIssueKey(selected);

  const activeIssue =
    sortedFiltered.find(
      (item) => selectedKey && getIssueKey(item) === selectedKey,
    ) ||
    sortedFiltered[0] ||
    null;

  const selectedSchoolsCount = activeIssue
    ? String(Math.max(1, Number(activeIssue.schools) || 1))
    : "0";

  const selectedStudentsCount = activeIssue
    ? String(Math.max(0, Number(activeIssue.students) || 0))
    : "0";

  const selectedPriorityLabel = activeIssue
    ? String(activeIssue.priority || "Normal").trim()
    : "—";

  return (
    <section className="dashboard">
      <div className="page-heading heading-action">
        <div>
          <p className="crumb">HOME / SCHOOL ISSUES</p>
          <h1>School issues</h1>
          <p>
            Prioritized school concerns with grouped reports and student impact.
          </p>
        </div>
        <Button onClick={() => go("orders")}>View orders</Button>
      </div>

      <div className="kpis">
        <Kpi value={selectedSchoolsCount} label="Affected schools" />
        <Kpi value={selectedStudentsCount} label="Students affected" />
        <Kpi value={selectedPriorityLabel} label="Priority" />
      </div>

      <div className="split-panel">
        <article className="queue">
          <div className="section-title">
            <h2>Needs attention</h2>
            <span>
              {sortedFiltered.length} ISSUE GROUP
              {sortedFiltered.length === 1 ? "" : "S"}
            </span>
          </div>

          <div className="tabs">
            {(deoMode
              ? ["All active", "Grouped issues"]
              : ["All active", "Sent to DEO", "Grouped issues"]
            ).map((t) => (
              <button
                type="button"
                onClick={() => setTab(t)}
                className={tab === t ? "selected" : ""}
                key={t}
              >
                {t}
              </button>
            ))}
          </div>

          {sortedFiltered.length === 0 && (
            <p className="empty-row">No active complaints in this view yet.</p>
          )}

          {sortedFiltered.map((x, i) => (
            <IssueRow
              issue={x}
              selected={getIssueKey(activeIssue)}
              choose={choose}
              index={i}
              key={`${getIssueKey(x)}-${i}`}
              onDrill={(issue) => {
                setDrillState({
                  issue,
                  schools: generateSchools(issue),
                  selectedSchool: null,
                });
                go("affected-schools");
              }}
            />
          ))}
        </article>

        <IssueDetail
          issue={activeIssue}
          deoMode={deoMode}
          go={go}
          onForwardToDeo={onForwardToDeo}
          onOpenCreateOrder={onOpenCreateOrder}
          onOpenDetail={() => {
            if (!activeIssue) return;
            const schoolsList = generateSchools(activeIssue);
            setDrillState({
              issue: activeIssue,
              schools: schoolsList,
              selectedSchool: schoolsList[0]?.id || null,
            });
            go("school-detail");
          }}
        />
      </div>
    </section>
  );
}