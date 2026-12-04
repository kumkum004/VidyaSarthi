import { useState } from "react";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  ClipboardList,
  LoaderCircle,
  Paperclip,
  Pencil,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button, Timeline } from "../components/CommonUI";
import {
  API,
  BLOCK_OPTIONS,
  categories,
  getCleanDisplayStatus,
  getShortIssueTitle,
  normalizeCategoryGroup,
} from "../utils/helpers";

function getUserTokens(user) {
  return [user?.id, user?._id, user?.email, user?.name]
    .filter(Boolean)
    .map((v) => String(v).trim().toLowerCase());
}

function getPersonalEntry(issue, user) {
  const tokens = getUserTokens(user);
  if (!Array.isArray(issue?.schoolReports) || tokens.length === 0) return null;

  for (const rep of issue.schoolReports) {
    if (!Array.isArray(rep.complaints)) continue;
    const match = rep.complaints.find((c) => {
      const cid = String(c.complainantId || "").trim().toLowerCase();
      const cname = String(c.complainantName || "").trim().toLowerCase();
      return (cid && tokens.includes(cid)) || (cname && tokens.includes(cname));
    });
    if (match) {
      return {
        description: match.description,
        students: match.studentsAffected || rep.studentsAffected || issue.students,
        schoolName: match.schoolName || rep.schoolName || issue.schoolName,
        status: match.status,
      };
    }
  }
  return null;
}

function matchesCurrentUser(issue, user) {
  if (!issue) return false;
  const userTokens = getUserTokens(user);

  const candidateOwners = [
    issue.raisedBy,
    issue.userId,
    issue.submittedBy,
    issue.complainantName,
    ...(Array.isArray(issue.raisedByUsers) ? issue.raisedByUsers : []),
    ...(Array.isArray(issue.schoolReports)
      ? issue.schoolReports.flatMap((r) =>
          Array.isArray(r.complaints)
            ? r.complaints.flatMap((c) => [c.complainantId, c.complainantName])
            : [],
        )
      : []),
  ]
    .filter(Boolean)
    .map((v) => String(v).trim().toLowerCase());

  if (userTokens.length === 0) {
    return candidateOwners.includes("guest") || candidateOwners.length === 0;
  }

  return candidateOwners.some((owner) => userTokens.includes(owner));
}

export function Tracker({ issues, setIssues, notice, go, user }) {
  const [reopenTarget, setReopenTarget] = useState(null);
  const [reopenNote, setReopenNote] = useState("");
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    category: "Midday Meals",
    block: "Namkum",
    students: "",
    description: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    try {
      const r = await fetch(`${API}/issues`);
      if (r.ok) {
        const data = await r.json();
        if (Array.isArray(data)) setIssues(data);
      }
      notice("You're up to date.");
    } catch {
      notice("You're up to date.");
    }
    setRefreshing(false);
  };

  const userIssues = (Array.isArray(issues) ? issues : []).filter((x) =>
    matchesCurrentUser(x, user),
  );
  const displayName = (user && user.name) || "Citizen User";
  const displaySchool = (user && user.school) || "Connected school";

  const canEditIssue = (issue) => {
    const clean = getCleanDisplayStatus(issue?.status);
    return clean === "Pending";
  };

  const openEditModal = (issue) => {
    const personal = getPersonalEntry(issue, user);
    setEditTarget(issue);
    setEditForm({
      category: issue.category || "Midday Meals",
      block: issue.block || "Namkum",
      students: String((personal?.students ?? issue.students) ?? ""),
      description:
        personal?.description || issue.description || issue.details || issue.title || "",
    });
  };

  const saveEditedComplaint = async (e) => {
    e.preventDefault();
    if (!editTarget || savingEdit) return;

    const cleanDesc = editForm.description.trim();
    if (!cleanDesc) {
      notice("Please enter complaint details.");
      return;
    }

    const parsedStudents = Math.max(
      0,
      Number.parseInt(editForm.students, 10) || 0,
    );
    const key = editTarget._id || editTarget.ticket;

    const updatedFields = {
      category: editForm.category,
      block: editForm.block,
      students: parsedStudents,
      description: cleanDesc,
      details: cleanDesc,
      title:
        cleanDesc.length > 72 ? `${cleanDesc.slice(0, 69)}...` : cleanDesc,
    };

    setSavingEdit(true);
    setIssues((all) =>
      all.map((x) =>
        (x._id || x.ticket) === key ? { ...x, ...updatedFields } : x,
      ),
    );

    try {
      await fetch(`${API}/issues/${key}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedFields),
      });
    } catch {}

    setSavingEdit(false);
    setEditTarget(null);
    notice("Complaint updated.");
  };

  const changeStatus = (issue, status, message) => {
    const key = issue._id || issue.ticket;
    setIssues((all) =>
      all.map((x) => ((x._id || x.ticket) === key ? { ...x, status } : x)),
    );
    fetch(`${API}/issues/${key}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }).catch(() => {});
    notice(message);
  };

  return (
    <section className="tracker">
      <div className="verified-strip">
        <ShieldCheck />
        <div>
          <b>{displayName}</b>
          <span>{displaySchool} · Verified ID</span>
        </div>
        <button type="button" onClick={() => go("profile")}>
          View profile <ChevronRight size={16} />
        </button>
      </div>
      <div className="page-heading">
        <div>
          <p className="crumb">MY COMPLAINTS</p>
          <h1>Follow every step.</h1>
          <p>
            We will show you when there is an update or when a fix needs your
            confirmation.
          </p>
        </div>
        <Button onClick={refresh} kind="outline" disabled={refreshing}>
          {refreshing ? <LoaderCircle className="spin" size={16} /> : null}
          Refresh updates
        </Button>
      </div>
      <div className="tracker-grid">
        <div>
          {userIssues.length === 0 && (
            <article className="complaint-card empty-state">
              <ClipboardList size={26} />
              <h2>No complaints yet</h2>
              <p>
                Concerns you report from your school will appear here so you can
                follow every update.
              </p>
              <Button onClick={() => go("raise")}>
                Report your first concern <ArrowRight size={16} />
              </Button>
            </article>
          )}
          {userIssues.map((x, i) => {
            const personal = getPersonalEntry(x, user);
            const shownStudents = personal?.students ?? x.students ?? 0;
            const shownDesc = personal?.description || x.description || x.details;
            return (
              <article
                className="complaint-card"
                key={`${x._id || x.ticket}-${i}`}
              >
                <div className="ticket-top">
                  <span>{x.ticket || `VS-${101 + i}`}</span>
                  <span
                    className={`badge ${x.status?.toLowerCase().replaceAll(" ", "-")}`}
                  >
                    {getCleanDisplayStatus(x.status)}
                  </span>
                </div>
                <h2>{getShortIssueTitle(x)}</h2>
                <p>
                  {normalizeCategoryGroup(x.category)} · {x.block} ·{" "}
                  {shownStudents} students
                </p>
                {shownDesc && <p>{shownDesc}</p>}
                {x.resolutionNote && (
                  <p className="resolution-note">Update: {x.resolutionNote}</p>
                )}
                <Timeline
                  stage={
                    x.status === "Resolved" || x.status === "Closed"
                      ? 4
                      : x.status === "Proof submitted" ||
                          x.status === "Pending verification"
                        ? 3
                        : x.status === "Order issued" ||
                            x.status === "Sent to DEO" ||
                            x.status === "Re-opened"
                          ? 2
                          : 1
                  }
                />
                {canEditIssue(x) && (
                  <div className="ticket-actions">
                    <Button kind="outline" onClick={() => openEditModal(x)}>
                      <Pencil size={15} /> Edit complaint
                    </Button>
                  </div>
                )}
                {x.status === "Resolved" && (
                  <div className="ticket-actions">
                    <Button
                      kind="success"
                      onClick={() =>
                        changeStatus(x, "Closed", "Confirmed fixed.")
                      }
                    >
                      Confirm fixed <Check size={16} />
                    </Button>
                    <Button kind="outline" onClick={() => setReopenTarget(x)}>
                      Re-open issue
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
        <aside className="tracker-side">
          <h3>Need to add something?</h3>
          <p>
            Add a photo or extra detail to an open concern so the officer has
            the latest information.
          </p>
          <Button kind="outline" onClick={() => go("raise")}>
            <Paperclip size={17} /> Add an update
          </Button>
          <div className="support-card">
            <Bell />
            <b>We’ll notify you</b>
            <p>Updates are available here whenever action is taken.</p>
          </div>
        </aside>
      </div>

      {editTarget && (
        <div className="modal-back">
          <form className="modal edit-modal" onSubmit={saveEditedComplaint}>
            <button
              type="button"
              className="close"
              onClick={() => setEditTarget(null)}
            >
              <X />
            </button>
            <h2>Edit complaint ({editTarget.ticket || "Draft"})</h2>
            <p className="modal-sub">
              Update details before an action order is issued.
            </p>
            <div className="modal-fields">
              <div className="field-group">
                <label htmlFor="edit-category">Category</label>
                <select
                  id="edit-category"
                  value={editForm.category}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, category: e.target.value }))
                  }
                >
                  {categories.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label htmlFor="edit-block">Block</label>
                <select
                  id="edit-block"
                  value={editForm.block}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, block: e.target.value }))
                  }
                >
                  {BLOCK_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label htmlFor="edit-students">Students affected</label>
                <input
                  id="edit-students"
                  type="number"
                  min="0"
                  value={editForm.students}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, students: e.target.value }))
                  }
                />
              </div>
              <div className="field-group">
                <label htmlFor="edit-description">Complaint details *</label>
                <textarea
                  id="edit-description"
                  rows={4}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Describe what happened at the school"
                  required
                />
              </div>
            </div>
            <div className="modal-actions">
              <Button
                type="button"
                kind="outline"
                disabled={savingEdit}
                onClick={() => setEditTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingEdit}>
                Save changes <Check size={16} />
              </Button>
            </div>
          </form>
        </div>
      )}

      {reopenTarget && (
        <div className="modal-back">
          <div className="modal">
            <button
              type="button"
              className="close"
              onClick={() => setReopenTarget(null)}
            >
              <X />
            </button>
            <h2>Re-open this issue?</h2>
            <p>Tell the education team what still needs attention.</p>
            <textarea
              value={reopenNote}
              onChange={(e) => setReopenNote(e.target.value)}
              placeholder="Describe what is not fixed yet"
            />
            <Button
              onClick={() => {
                const key = reopenTarget._id || reopenTarget.ticket;
                fetch(`${API}/issues/${key}/reopen`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ reason: reopenNote }),
                }).catch(() => {});
                changeStatus(reopenTarget, "Re-opened", "Issue re-opened.");
                setReopenNote("");
                setReopenTarget(null);
              }}
            >
              Send re-open request
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}