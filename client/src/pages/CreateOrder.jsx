import { useState } from "react";
import {
  Building2,
  CircleAlert,
  ClipboardList,
  FileText,
  LoaderCircle,
  MapPin,
  Send,
  Users,
} from "lucide-react";
import { Button, Info } from "../components/CommonUI";
import {
  API,
  getDeoForBlock,
  getShortIssueTitle,
  isDeoUser,
  normalizeCategoryGroup,
} from "../utils/helpers";

function Select({ label, value, onChange, options }) {
  return (
    <label>
      {label}
      <select value={value} onChange={onChange}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}

export function CreateOrder({ issue, suggestedPriority, user, mode, save }) {
  if (!issue) {
    return (
      <section className="create-order">
        <article className="issue-summary empty-state">
          <ClipboardList size={24} />
          <h2>No issue available for an order</h2>
          <p>
            Submit or select a school issue first before creating an action
            order.
          </p>
        </article>
      </section>
    );
  }

  const deoMode = isDeoUser(user) || mode === "deo-issue";
  const deoTarget = getDeoForBlock(issue.block);
  const shortTitle = getShortIssueTitle(issue);

  const [form, setForm] = useState({
    category: normalizeCategoryGroup(issue.category || "Midday Meals"),
    lowerAuthority: "Field Officer & School Head",
    priority: suggestedPriority || issue.priority || "High",
    deadline: "7 days",
    instruction: "",
    customCategory: "",
    customLowerAuthority: "",
  });
  const [saving, setSaving] = useState(false);
  const update = (key, val) => setForm({ ...form, [key]: val });

  const submit = async (status) => {
    setSaving(true);
    const resolvedLower =
      form.lowerAuthority === "Other"
        ? form.customLowerAuthority || "Field Officer"
        : form.lowerAuthority;

    const data = {
      ...form,
      category:
        form.category === "Other"
          ? form.customCategory || "Other"
          : form.category,
      lowerAuthority: resolvedLower,
      sentToDeo: deoMode,
      originatedByDeo: deoMode,
      highestAuthority: deoMode ? "DEO" : "BEO",
      routedToAuthority: deoMode ? deoTarget : "",
      assignedTo: resolvedLower,
      title: shortTitle,
      block: issue.block,
      schools: issue.schools || 1,
      students: issue.students || 0,
      issueTicket: issue._id || issue.ticket,
      status: status === "Draft" ? "Draft" : "Order issued",
    };

    try {
      const r = await fetch(`${API}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const created = await r.json();
      save({ ...data, ...created, title: shortTitle });
    } catch {
      save({ ...data, orderNo: `ORD-${Date.now().toString().slice(-3)}` });
    }
    setSaving(false);
  };

  return (
    <section className="create-order">
      <div className="page-heading">
        <div>
          <p className="crumb">HOME / CREATE ORDER</p>
          <h1>Create Order</h1>
          <p>Assign action and set a deadline to resolve the problem.</p>
        </div>
      </div>
      <div className="create-grid">
        <article className="issue-summary">
          <h3>Issue Summary</h3>
          <b className="priority-label">
            <CircleAlert /> {issue.priority || "High"} Priority
          </b>
          <hr />
          <h2>{shortTitle}</h2>
          <Info
            icon={Building2}
            label="Affected Schools"
            value={`${issue.schools || 1} School${(issue.schools || 1) === 1 ? "" : "s"}`}
          />
          <Info icon={MapPin} label="Block" value={issue.block} />
          <Info
            icon={Users}
            label="Students Affected"
            value={issue.students || 0}
          />
        </article>
        <form
          className="order-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit("Sent");
          }}
        >
          <h3>
            <Send /> Create Order
          </h3>
          <Select
            label="Issue Category *"
            value={form.category}
            onChange={(e) => update("category", e.target.value)}
            options={[
              "Midday Meals",
              "Teachers",
              "Building Safety",
              "Attendance",
              "Water & Sanitation",
              "Other",
            ]}
          />
          {form.category === "Other" && (
            <label>
              Custom Category *
              <input
                value={form.customCategory}
                onChange={(e) => update("customCategory", e.target.value)}
                placeholder="Enter the issue category"
              />
            </label>
          )}
          <Select
            label="Lower Authority *"
            value={form.lowerAuthority}
            onChange={(e) => update("lowerAuthority", e.target.value)}
            options={[
              "Field Officer & School Head",
              "Midday Meal Nodal / Vendor",
              "JE Civil / Maintenance Team",
              "Block MIS / Cluster Coordinator",
              "Other",
            ]}
          />
          {form.lowerAuthority === "Other" && (
            <label>
              Custom Lower Authority *
              <input
                value={form.customLowerAuthority}
                onChange={(e) => update("customLowerAuthority", e.target.value)}
                placeholder="Enter lower authority name"
              />
            </label>
          )}
          <Select
            label="Priority Level *"
            value={form.priority}
            onChange={(e) => update("priority", e.target.value)}
            options={["High", "Medium", "Low"]}
          />
          <label>
            Deadline *
            <input
              value={form.deadline}
              onChange={(e) => update("deadline", e.target.value)}
            />
          </label>
          <label>
            Instruction *
            <textarea
              value={form.instruction}
              onChange={(e) => update("instruction", e.target.value)}
              placeholder="Explain what lower authority needs to do."
              required
            />
          </label>
          <div className="actions">
            <Button
              type="button"
              kind="outline"
              onClick={() => submit("Draft")}
            >
              <FileText size={17} /> Save as draft
            </Button>
            <Button type="submit">
              {saving ? <LoaderCircle className="spin" /> : <Send size={17} />}{" "}
              Issue order
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}