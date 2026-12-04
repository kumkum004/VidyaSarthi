import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  ClipboardList,
  Search,
} from "lucide-react";
import { Button, Kpi, Timeline } from "../components/CommonUI";
import {
  API,
  BLOCK_OPTIONS,
  canOfficerResolve,
  getCleanDisplayStatus,
  isDeoUser,
  normalizeCategoryGroup,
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

function OrderDetail({
  order,
  user,
  deoMode,
  go,
  notice,
  onDispatchToLower,
}) {
  if (!order) {
    return (
      <article className="order-detail empty-state">
        <ClipboardList size={24} />
        <h2>No order selected</h2>
        <p>Create an action order from a school issue to track it here.</p>
      </article>
    );
  }

  const isDraft = order.status === "Draft";
  const isProofSubmitted =
    order.status === "Pending verification" ||
    order.status === "Proof submitted";
  const needsBeoDispatch =
    !deoMode &&
    !isDraft &&
    order.sentToDeo &&
    !order.dispatchedToLower &&
    order.status !== "Resolved" &&
    !isProofSubmitted;
  const permittedToResolve = canOfficerResolve(user, order);

  const sendReminder = () => {
    const key = order._id || order.orderNo;
    fetch(`${API}/orders/${key}/remind`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }).catch(() => {});
    notice(`Reminder sent for ${order.orderNo}.`);
  };

  return (
    <article className="order-detail">
      <small>
        {order.orderNo || "ORD-001"} /{" "}
        {getCleanDisplayStatus(order.status).toUpperCase()}
      </small>
      <h2>{order.title}</h2>
      <b className="overdue">{order.deadline}</b>
      <hr />
      <small>LOWER AUTHORITY</small>
      <b>{order.lowerAuthority || order.assignedTo}</b>
      <span>
        {order.block} block · {order.students || 0} students affected
      </span>
      <small>WHAT NEEDS TO BE DONE</small>
      <p>{order.instruction}</p>

      {order.fieldRemarks && (
        <div className="waiting">
          <b>Lower authority completion explanation</b>
          <span>{order.fieldRemarks}</span>
          {order.fieldProof && <span>Photo proof: {order.fieldProof}</span>}
        </div>
      )}

      <Timeline
        stage={
          order.status === "Resolved"
            ? 4
            : isProofSubmitted
              ? 3
              : isDraft
                ? 1
                : 2
        }
      />

      {isDraft ? (
        <Button kind="outline" disabled>
          Saved as draft
        </Button>
      ) : needsBeoDispatch ? (
        <Button onClick={() => onDispatchToLower(order)}>
          Dispatch to lower authority <ArrowRight size={16} />
        </Button>
      ) : isProofSubmitted && permittedToResolve ? (
        <Button onClick={() => go("verify")}>
          Verify &amp; mark resolved
        </Button>
      ) : isProofSubmitted && !permittedToResolve ? (
        <Button kind="outline" disabled>
          Awaiting DEO resolution
        </Button>
      ) : order.status === "Resolved" ? (
        <Button kind="success">
          <Check size={16} /> Resolved
        </Button>
      ) : deoMode ? (
        <Button kind="outline" disabled>
          Awaiting lower authority proof
        </Button>
      ) : (
        <Button onClick={() => go("field-update")}>
          Lower authority proof submission <ArrowRight size={16} />
        </Button>
      )}
      {!isDraft && order.status !== "Resolved" && (
        <Button kind="outline" onClick={sendReminder}>
          Send reminder
        </Button>
      )}
    </article>
  );
}

export function Orders({
  orders = [],
  selected,
  choose,
  go,
  user,
  notice,
  onDispatchToLower,
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const deoMode = isDeoUser(user);
  const userBlock = !deoMode ? resolveOfficerBlock(user).toLowerCase() : "";

  const scopedOrders = useMemo(() => {
    const list = Array.isArray(orders) ? orders : [];
    if (deoMode) return list;
    if (!userBlock) return [];
    return list.filter((x) => {
      const orderBlock = String(x.block || "").trim().toLowerCase();
      if (orderBlock) return orderBlock === userBlock;
      const assigned = String(x.assignedTo || "").toLowerCase();
      return assigned.includes(userBlock);
    });
  }, [orders, deoMode, userBlock]);

  const sentCount = scopedOrders.filter((x) => x.status !== "Draft").length;
  const waitingCount = scopedOrders.filter(
    (x) => x.status !== "Draft" && x.status !== "Resolved",
  ).length;
  const draftCount = scopedOrders.filter((x) => x.status === "Draft").length;
  const pendingProofCount = scopedOrders.filter(
    (x) =>
      x.status === "Pending verification" || x.status === "Proof submitted",
  ).length;

  const shown = useMemo(
    () =>
      scopedOrders.filter(
        (x) =>
          (filter === "pending"
            ? x.status === "Pending verification" ||
              x.status === "Proof submitted"
            : filter === "drafts"
              ? x.status === "Draft"
              : true) &&
          `${x.title || ""} ${x.block || ""} ${x.lowerAuthority || ""} ${x.assignedTo || ""}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [scopedOrders, filter, query],
  );

  const activeOrder =
    shown.find(
      (x) =>
        (x._id || x.orderNo) &&
        (x._id || x.orderNo) === (selected?._id || selected?.orderNo),
    ) ||
    shown[0] ||
    null;

  return (
    <section className="orders">
      <div className="page-heading heading-action">
        <div>
          <p className="crumb">HOME / ORDERS</p>
          <h1>Orders</h1>
          <p>
            Track orders, collect lower authority proof, and verify resolution.
          </p>
        </div>
        <Button onClick={() => go("create-order")}>Create order</Button>
      </div>
      <div className="kpis">
        <Kpi value={String(sentCount)} label="Sent orders" />
        <Kpi value={String(waitingCount)} label="Awaiting completion" />
        <Kpi value={String(draftCount)} label="Draft order" />
      </div>
      <div className="split-panel order-panel">
        <article className="queue">
          <div className="section-title">
            <h2>All orders</h2>
            <span>
              {scopedOrders.length} ORDER{scopedOrders.length === 1 ? "" : "S"}
            </span>
          </div>
          <label className="search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, block, or authority"
            />
          </label>
          <div className="tabs">
            {[
              { key: "all", label: `All (${scopedOrders.length})` },
              { key: "pending", label: `Pending proof (${pendingProofCount})` },
              { key: "drafts", label: `Drafts (${draftCount})` },
            ].map((t) => (
              <button
                type="button"
                onClick={() => setFilter(t.key)}
                className={filter === t.key ? "selected" : ""}
                key={t.key}
              >
                {t.label}
              </button>
            ))}
          </div>
          {shown.length === 0 && (
            <p className="empty-row">No orders created yet.</p>
          )}
          {shown.map((x, i) => (
            <button
              type="button"
              onClick={() => choose(x)}
              className={`issue-row ${(activeOrder?._id || activeOrder?.orderNo) === (x._id || x.orderNo) ? "selected" : ""}`}
              key={`${x._id || x.orderNo}-${i}`}
            >
              <span className="serial">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <small>
                  {normalizeCategoryGroup(x.category).toUpperCase()} /{" "}
                  {getCleanDisplayStatus(x.status).toUpperCase()}
                </small>
                <b>{x.title}</b>
                <span>
                  {x.block} · {x.lowerAuthority || x.assignedTo}
                </span>
              </div>
              <em>{x.deadline || "7 days"}</em>
              <ChevronRight />
            </button>
          ))}
        </article>
        <OrderDetail
          order={activeOrder}
          user={user}
          deoMode={deoMode}
          go={go}
          notice={notice}
          onDispatchToLower={onDispatchToLower}
        />
      </div>
    </section>
  );
}