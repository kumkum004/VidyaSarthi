import { useEffect, useState } from "react";
import { Check, CircleAlert } from "lucide-react";
import { Button } from "../components/CommonUI";
import {
  API,
  canOfficerResolve,
  getHighestAuthority,
} from "../utils/helpers";

export function Verify({ order, user, update, notice }) {
  const [resolved, setResolved] = useState(order?.status === "Resolved");
  const [verifyNote, setVerifyNote] = useState(order?.resolutionNote || "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setResolved(order?.status === "Resolved");
    setVerifyNote(order?.resolutionNote || "");
  }, [order]);

  if (!order) return null;

  const highestAuthority = getHighestAuthority(order);
  const allowedToResolve = canOfficerResolve(user, order);
  const lowerActor = order?.lowerAuthority || "Field Officer & School Head";
  const resolverLabel =
    user?.name && user?.role
      ? `${user.role} (${user.name})`
      : user?.role || highestAuthority;

  const finish = async () => {
    if (submitting) return;
    if (!allowedToResolve) {
      notice(`Only ${highestAuthority} can mark this issue resolved.`);
      return;
    }

    setSubmitting(true);
    const noteText =
      verifyNote.trim() ||
      order?.fieldRemarks ||
      "Verified completion proof and resolved.";

    const changed = {
      ...order,
      status: "Resolved",
      resolvedByAuthority: highestAuthority,
      resolutionNote: noteText,
    };

    try {
      await fetch(`${API}/orders/${order._id || order.orderNo}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Resolved",
          resolvedByAuthority: highestAuthority,
          resolutionNote: noteText,
          updatedBy: resolverLabel,
        }),
      });
    } catch {}

    setResolved(true);
    setSubmitting(false);
    setTimeout(() => update(changed), 400);
  };

  const rework = async () => {
    if (submitting) return;
    if (!allowedToResolve) {
      notice(`Only ${highestAuthority} can send this back for re-work.`);
      return;
    }

    setSubmitting(true);
    const noteText = verifyNote.trim() || "Additional proof or work needed.";
    const changed = {
      ...order,
      status: "Re-work required",
      resolutionNote: noteText,
    };

    try {
      await fetch(`${API}/orders/${order._id || order.orderNo}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Re-work required",
          resolutionNote: noteText,
          updatedBy: resolverLabel,
        }),
      });
    } catch {}

    setSubmitting(false);
    notice("Sent back for re-work.");
    update(changed);
  };

  return (
    <section className="verify">
      <div className="page-heading">
        <div>
          <p className="crumb">ORDERS / VERIFICATION</p>
          <h1>Verify &amp; mark resolved</h1>
          <p>
            Review lower authority photo proof and explanation before marking
            resolved.
          </p>
        </div>
        <span className="order-id">{order.orderNo || "ORD-001"}</span>
      </div>
      <div className="verify-grid">
        <article>
          <p className="step-label">LOWER AUTHORITY SUBMISSION</p>
          <div className="verified-person">
            <div>LA</div>
            <span>
              <b>{lowerActor}</b>
              <small>Photo proof: {order.fieldProof || "Site photo proof"}</small>
            </span>
            <span className="green-badge">
              <Check /> Proof submitted
            </span>
          </div>
          <h2>
            “
            {order.fieldRemarks ||
              "Work completed on site and proof submitted for verification."}
            ”
          </h2>
          {order.fieldProofData && (
            <div className="photo-proof">
              <img
                src={order.fieldProofData}
                alt={order.fieldProof || "Field proof"}
              />
              <p>{order.fieldProof || "Photo evidence"}</p>
            </div>
          )}
          <label className="verify-note-label">
            Verification note (optional)
            <textarea
              value={verifyNote}
              onChange={(e) => setVerifyNote(e.target.value)}
              placeholder="Add verification note..."
            />
          </label>
        </article>
        <aside>
          <CircleAlert />
          <h2>Confirm resolution</h2>
          <p>
            Marking resolved moves this issue to Resolved and updates the
            tracker.
          </p>
          {!allowedToResolve && (
            <small className="warn-inline">
              This issue is with {highestAuthority} — only {highestAuthority}{" "}
              can mark it resolved.
            </small>
          )}
          <Button
            kind="success"
            disabled={!allowedToResolve || submitting}
            onClick={finish}
          >
            {resolved ? (
              <>
                <Check /> Marked resolved
              </>
            ) : (
              <>
                <Check /> Mark as resolved
              </>
            )}
          </Button>
          <Button
            kind="outline"
            disabled={!allowedToResolve || submitting}
            onClick={rework}
          >
            Send back for re-work
          </Button>
        </aside>
      </div>
    </section>
  );
}