import { useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  MapPin,
  RotateCcw,
  Send,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";
import { Button, Info } from "../components/CommonUI";
import { API, canOfficerResolve, getHighestAuthority } from "../utils/helpers";

const MAX_PROOF_BYTES = 2 * 1024 * 1024;

export function FieldUpdate({ order, update, user, notice }) {
  const [remarks, setRemarks] = useState(order?.fieldRemarks || "");
  const [proofName, setProofName] = useState(order?.fieldProof || "");
  const [proofDataUrl, setProofDataUrl] = useState(order?.fieldProofData || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setRemarks(order?.fieldRemarks || "");
    setProofName(order?.fieldProof || "");
    setProofDataUrl(order?.fieldProofData || "");
  }, [order]);

  if (!order) return null;

  const lowerActor = order.lowerAuthority || "Field Officer & School Head";
  const highestAuthority = getHighestAuthority(order);
  const hasSubmittedProof = Boolean(
    (order.fieldRemarks && String(order.fieldRemarks).trim()) ||
      order.fieldProofData ||
      order.status === "Proof submitted" ||
      order.status === "Resolved",
  );
  const canResolveOrder = canOfficerResolve(user, order);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setProofName("");
      setProofDataUrl("");
      return;
    }
    if (!file.type.startsWith("image/")) {
      e.target.value = "";
      if (notice) notice("Please select a PNG or JPG image proof.");
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      e.target.value = "";
      if (notice) notice("Photo proof must be 2 MB or smaller.");
      return;
    }
    setProofName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setProofDataUrl(typeof reader.result === "string" ? reader.result : "");
    };
    reader.readAsDataURL(file);
  };

  const submitProof = async (e) => {
    e.preventDefault();
    if (saving || !remarks.trim()) return;
    setSaving(true);

    const changed = {
      ...order,
      status: "Proof submitted",
      fieldRemarks: remarks.trim(),
      fieldProof: proofName || "Site photo proof attached",
      fieldProofData: proofDataUrl || order.fieldProofData || "",
      submittedByLower: lowerActor,
      verifyingAuthority: highestAuthority,
    };

    try {
      await fetch(`${API}/orders/${order._id || order.orderNo}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: changed.status,
          fieldRemarks: changed.fieldRemarks,
          fieldProof: changed.fieldProof,
          fieldProofData: changed.fieldProofData,
          updatedBy: lowerActor,
        }),
      });
    } catch {}

    setSaving(false);
    update(changed);
  };

  const handleReviewDecision = async (nextStatus) => {
    if (saving) return;
    setSaving(true);

    const isResolved = nextStatus === "Resolved";
    const resolverLabel =
      user?.name && user?.role
        ? `${user.role} (${user.name})`
        : user?.role || highestAuthority;

    const changed = {
      ...order,
      status: nextStatus,
      resolvedByAuthority: isResolved ? highestAuthority : "",
      resolutionNote: isResolved
        ? order.fieldRemarks || "Verified completion proof and resolved."
        : "",
    };

    try {
      await fetch(`${API}/orders/${order._id || order.orderNo}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: changed.status,
          resolvedByAuthority: changed.resolvedByAuthority,
          resolutionNote: changed.resolutionNote,
          updatedBy: resolverLabel,
        }),
      });
    } catch {}

    setSaving(false);
    update(changed);
  };

  return (
    <section className="field-update">
      <div className="page-heading">
        <div>
          <p className="crumb">
            {hasSubmittedProof
              ? `${highestAuthority} / PROOF REVIEW`
              : "LOWER AUTHORITY / COMPLETION PROOF"}
          </p>
          <h1>
            {hasSubmittedProof
              ? "Completion proof review"
              : "Lower authority proof submission"}
          </h1>
          <p>
            {hasSubmittedProof
              ? `Submitted by ${lowerActor} for ${highestAuthority} verification.`
              : `Submitted by ${lowerActor} with explanation and photo proof for resolution review.`}
          </p>
        </div>
        <span className="order-id">{order.orderNo}</span>
      </div>

      <div className="field-grid">
        <article className="field-order">
          <p className="step-label">ORDER DETAILS</p>
          <h2>{order.title}</h2>
          <p>{order.instruction}</p>
          <hr />
          <Info icon={MapPin} label="BLOCK" value={order.block} />
          <Info icon={Users} label="LOWER AUTHORITY" value={lowerActor} />
          <Info icon={Building2} label="DEADLINE" value={order.deadline} />
        </article>

        {hasSubmittedProof ? (
          <div className="field-form">
            <p className="step-label">SUBMITTED EXPLANATION &amp; PHOTO</p>
            <div>
              <b>Work completed note</b>
              <p>{order.fieldRemarks || "Proof submitted for review."}</p>
            </div>

            {order.fieldProofData ? (
              <div className="photo-proof">
                <img
                  src={order.fieldProofData}
                  alt={order.fieldProof || "Submitted proof"}
                />
                <p>Photo proof: {order.fieldProof || "Site evidence"}</p>
              </div>
            ) : (
              order.fieldProof && (
                <p>
                  <b>Attachment:</b> {order.fieldProof}
                </p>
              )
            )}

            <div className="field-note">
              <ShieldCheck size={17} />
              <span>
                Handling authority: <b>{highestAuthority}</b>.{" "}
                {canResolveOrder
                  ? "Review the proof above to mark this order resolved or send back for re-work."
                  : `Only ${highestAuthority} can mark this issue resolved.`}
              </span>
            </div>

            {order.status !== "Resolved" && canResolveOrder && (
              <div className="form-bottom">
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => handleReviewDecision("Re-work required")}
                >
                  <RotateCcw size={16} /> Re-work required
                </Button>
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => handleReviewDecision("Resolved")}
                >
                  <CheckCircle2 size={16} /> Mark resolved
                </Button>
              </div>
            )}
          </div>
        ) : (
          <form className="field-form" onSubmit={submitProof}>
            <p className="step-label">LOWER AUTHORITY EXPLANATION &amp; PHOTO</p>
            <label>
              Explanation of work completed *
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Lower authority explanation of action taken on ground."
                required
              />
            </label>
            <label className="field-upload">
              <Upload size={20} />
              <span>
                <b>Lower authority photo proof *</b>
                <small>Photo evidence from site (PNG, JPG)</small>
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/*"
                onChange={handleFileChange}
              />
              {proofName && <em>{proofName}</em>}
            </label>
            {proofDataUrl && (
              <div className="photo-proof">
                <img src={proofDataUrl} alt={proofName || "Proof preview"} />
                <p>Photo proof: {proofName}</p>
              </div>
            )}
            <div className="field-note">
              <ShieldCheck size={17} />
              <span>
                After submission, {highestAuthority} will review the proof and
                explanation to mark it resolved.
              </span>
            </div>
            <Button type="submit" disabled={saving}>
              Submit lower authority proof <Send size={17} />
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}