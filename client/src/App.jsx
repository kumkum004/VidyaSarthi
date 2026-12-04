import { useEffect, useState } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { Button } from "./components/CommonUI";
import { CitizenLayout } from "./layouts/CitizenLayout";
import { AuthorityLayout } from "./layouts/AuthorityLayout";
import { Landing } from "./pages/Landing";
import { OfficerLogin } from "./pages/OfficerLogin";
import { CitizenLogin } from "./pages/CitizenLogin";
import { SignUp } from "./pages/SignUp";
import { Dashboard } from "./pages/Dashboard";
import { Orders } from "./pages/Orders";
import { ResolvedView } from "./pages/ResolvedView";
import { Reports } from "./pages/Reports";
import { AiSorting } from "./pages/AiSorting";
import { AiResult } from "./pages/AiResult";
import { CreateOrder } from "./pages/CreateOrder";
import { FieldUpdate } from "./pages/FieldUpdate";
import { Verify } from "./pages/Verify";
import { AffectedSchoolsPage } from "./pages/AffectedSchoolsPage";
import { SchoolDetailPage } from "./pages/SchoolDetailPage";
import {
  API,
  canOfficerResolve,
  getDeoForBlock,
  getHighestAuthority,
  getShortIssueTitle,
  isDeoUser,
} from "./utils/helpers";

export default function App() {
  const [page, setPage] = useState("landing");
  const [pageHistory, setPageHistory] = useState([]);
  const [issues, setIssues] = useState([]);
  const [orders, setOrders] = useState([]);
  const [user, setUser] = useState(null);
  const [drillState, setDrillState] = useState(null);
  const [aiConcern, setAiConcern] = useState(
    "Rain is entering two classrooms and lessons have moved into the corridor.",
  );
  const [aiPriority, setAiPriority] = useState("High");
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderMode, setOrderMode] = useState("beo-direct");
  const [notice, setNotice] = useState("");

  const pushNotice = (text) => {
    setNotice(text);
    setTimeout(() => setNotice(""), 3600);
  };

  const signOut = () => {
    setUser(null);
    setPage("landing");
    setPageHistory([]);
    pushNotice("Signed out.");
  };

  const navigate = (nextPage) => {
    if (nextPage === page) return;
    setPageHistory((items) => [...items, page]);
    setPage(nextPage);
  };

  const goBack = (fallback = "landing") => {
    setPageHistory((items) => {
      const previous = items[items.length - 1] || fallback;
      setPage(previous);
      return items.slice(0, -1);
    });
  };

  useEffect(() => {
    Promise.all([
      fetch(`${API}/issues`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${API}/orders`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([i, o]) => {
        if (Array.isArray(i)) {
          setIssues(i);
          if (i.length > 0) {
            const firstHigh =
              i.find(
                (item) => String(item.priority || "").toLowerCase() === "high",
              ) || i[0];
            setSelectedIssue(firstHigh);
          }
        }
        if (Array.isArray(o)) {
          setOrders(o);
          setSelectedOrder(o[0] || null);
        }
      })
      .catch(() => {});
  }, []);

  const forwardIssueToDeo = (issue) => {
    if (!issue) return;
    const deoName = getDeoForBlock(issue.block);
    const key = issue._id || issue.ticket;
    const updated = {
      ...issue,
      sentToDeo: true,
      routedToAuthority: deoName,
      highestAuthority: "DEO",
      assignedTo: deoName,
      status: "Sent to DEO",
    };
    setIssues((prev) =>
      prev.map((x) => ((x._id || x.ticket) === key ? updated : x)),
    );
    setSelectedIssue(updated);
    setOrders((prev) =>
      prev.map((ord) =>
        ord.issueTicket === issue.ticket || ord.issueTicket === issue._id
          ? {
              ...ord,
              sentToDeo: true,
              routedToAuthority: deoName,
              highestAuthority: "DEO",
            }
          : ord,
      ),
    );
    fetch(`${API}/issues/${key}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: updated.status,
        assignedTo: updated.assignedTo,
        sentToDeo: true,
        routedToAuthority: deoName,
        highestAuthority: "DEO",
      }),
    }).catch(() => {});
    pushNotice(`Sent to ${deoName}.`);
  };

  const syncIssueFromOrderReview = (updatedOrder) => {
    const issueKey = updatedOrder.issueTicket;
    const nextIssueStatus =
      updatedOrder.status === "Re-work required"
        ? "Order issued"
        : updatedOrder.status;

    if (issueKey) {
      setIssues((prev) =>
        prev.map((x) =>
          (x._id || x.ticket) === issueKey
            ? {
                ...x,
                status: nextIssueStatus,
                priority: updatedOrder.priority || x.priority,
                fieldRemarks: updatedOrder.fieldRemarks || x.fieldRemarks,
                fieldProof: updatedOrder.fieldProof || x.fieldProof,
                fieldProofData:
                  updatedOrder.fieldProofData || x.fieldProofData || "",
                submittedByLower:
                  updatedOrder.submittedByLower || x.submittedByLower,
                resolvedByAuthority:
                  updatedOrder.status === "Resolved"
                    ? getHighestAuthority(updatedOrder)
                    : x.resolvedByAuthority,
                resolutionNote: updatedOrder.resolutionNote || "",
              }
            : x,
        ),
      );
      fetch(`${API}/issues/${issueKey}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextIssueStatus,
          priority: updatedOrder.priority || "High",
          resolvedByAuthority:
            updatedOrder.status === "Resolved"
              ? getHighestAuthority(updatedOrder)
              : "",
          resolutionNote: updatedOrder.resolutionNote || "",
        }),
      }).catch(() => {});
    }
  };

  const authorityPages = {
    dashboard: (
      <Dashboard
        issues={issues}
        selected={selectedIssue}
        choose={setSelectedIssue}
        setDrillState={setDrillState}
        go={navigate}
        user={user}
        onForwardToDeo={forwardIssueToDeo}
        onOpenCreateOrder={(issue, mode = "beo-direct") => {
          setSelectedIssue(issue);
          setOrderMode(mode);
          navigate("create-order");
        }}
      />
    ),
    orders: (
      <Orders
        orders={orders}
        selected={selectedOrder}
        choose={setSelectedOrder}
        go={navigate}
        user={user}
        notice={pushNotice}
        onDispatchToLower={(ord) => {
          const key = ord._id || ord.orderNo;
          const lowerTarget =
            ord.lowerAuthority || "Field Officer & School Head";
          const dispatched = {
            ...ord,
            status: "Order issued",
            dispatchedToLower: true,
            assignedTo: lowerTarget,
            deadline: "7 days",
          };
          setOrders((prev) =>
            prev.map((x) => ((x._id || x.orderNo) === key ? dispatched : x)),
          );
          setSelectedOrder(dispatched);
          if (ord.issueTicket) {
            setIssues((prev) =>
              prev.map((iss) =>
                (iss._id || iss.ticket) === ord.issueTicket
                  ? {
                      ...iss,
                      status: "Order issued",
                      assignedTo: lowerTarget,
                    }
                  : iss,
              ),
            );
          }
          fetch(`${API}/orders/${key}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: dispatched.status,
              assignedTo: lowerTarget,
              dispatchedToLower: true,
              deadline: "7 days",
            }),
          }).catch(() => {});
          pushNotice(`Order dispatched to ${lowerTarget}.`);
        }}
      />
    ),
    resolved: (
      <ResolvedView
        issues={issues}
        orders={orders}
        user={user}
        notice={pushNotice}
        onReopenIssue={(iss) => {
          if (!canOfficerResolve(user, iss)) {
            pushNotice(
              "Only the authority that resolved this issue can re-open it.",
            );
            return;
          }
          const key = iss._id || iss.ticket;
          const reopened = { ...iss, status: "Re-opened" };
          setIssues((prev) =>
            prev.map((x) => ((x._id || x.ticket) === key ? reopened : x)),
          );
          if (
            selectedIssue &&
            (selectedIssue._id || selectedIssue.ticket) === key
          ) {
            setSelectedIssue(reopened);
          }
          fetch(`${API}/issues/${key}/reopen`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              reason: "Re-opened from Resolved view.",
            }),
          }).catch(() => {});
          pushNotice(`${getShortIssueTitle(iss)} re-opened.`);
        }}
      />
    ),
    reports: <Reports user={user} issues={issues} orders={orders} />,
    "ai-input": <AiSorting go={navigate} setConcern={setAiConcern} />,
    "ai-result": (
      <AiResult
        go={navigate}
        concern={aiConcern}
        onConfirmPriority={(prio) => {
          setAiPriority(prio);
          setOrderMode(isDeoUser(user) ? "deo-issue" : "beo-direct");
          navigate("create-order");
        }}
      />
    ),
    "create-order": (
      <CreateOrder
        issue={selectedIssue}
        suggestedPriority={aiPriority}
        user={user}
        mode={orderMode}
        save={(order) => {
          setOrders((prev) => [order, ...prev]);
          if (selectedIssue) {
            const issueKey = selectedIssue._id || selectedIssue.ticket;
            const isDraft = order.status === "Draft";
            const nextIssueStatus = isDraft ? "Draft" : "Order issued";
            const nextAssignee = order.lowerAuthority || order.assignedTo;

            const changedIssue = {
              ...selectedIssue,
              sentToDeo: Boolean(order.sentToDeo),
              routedToAuthority: order.sentToDeo
                ? getDeoForBlock(order.block)
                : selectedIssue.routedToAuthority || "",
              highestAuthority: order.sentToDeo ? "DEO" : "BEO",
              status: nextIssueStatus,
              assignedTo: nextAssignee,
              deadline: order.deadline,
            };
            setIssues((prev) =>
              prev.map((x) =>
                (x._id || x.ticket) === issueKey ? changedIssue : x,
              ),
            );
            setSelectedIssue(changedIssue);
            fetch(`${API}/issues/${issueKey}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                status: changedIssue.status,
                assignedTo: changedIssue.assignedTo,
                deadline: changedIssue.deadline,
                sentToDeo: changedIssue.sentToDeo,
                routedToAuthority: changedIssue.routedToAuthority,
                highestAuthority: changedIssue.highestAuthority,
              }),
            }).catch(() => {});
          }
          setSelectedOrder(order);
          pushNotice(
            order.status === "Draft" ? "Draft saved." : "Action order issued.",
          );
          navigate("orders");
        }}
      />
    ),
    "field-update": (
      <FieldUpdate
        order={selectedOrder}
        user={user}
        notice={pushNotice}
        update={(updated) => {
          setOrders((prev) =>
            prev.map((x) =>
              (x._id || x.orderNo) === (updated._id || updated.orderNo)
                ? updated
                : x,
            ),
          );
          setSelectedOrder(updated);
          syncIssueFromOrderReview(updated);

          if (updated.status === "Resolved") {
            pushNotice("Marked as resolved.");
            navigate("resolved");
          } else if (updated.status === "Re-work required") {
            pushNotice("Sent back for re-work.");
            navigate("orders");
          } else {
            pushNotice(
              `Lower authority proof submitted by ${updated.lowerAuthority || "Field Officer"}.`,
            );
            navigate("verify");
          }
        }}
      />
    ),
    verify: (
      <Verify
        order={selectedOrder}
        user={user}
        notice={pushNotice}
        update={(updated) => {
          setOrders((prev) =>
            prev.map((x) =>
              (x._id || x.orderNo) === (updated._id || updated.orderNo)
                ? updated
                : x,
            ),
          );
          setSelectedOrder(updated);
          syncIssueFromOrderReview(updated);

          if (updated.status === "Resolved") {
            pushNotice("Marked as resolved.");
            navigate("resolved");
          } else {
            navigate("orders");
          }
        }}
      />
    ),
    "affected-schools": (
      <AffectedSchoolsPage
        drill={drillState}
        setDrill={setDrillState}
        go={navigate}
      />
    ),
    "school-detail": (
      <SchoolDetailPage
        drill={drillState}
        go={navigate}
        officerName={(user && user.name) || "Authority Officer"}
      />
    ),
  };

  const isPublicPage = [
    "landing",
    "officer-login",
    "citizen-login",
    "signup",
  ].includes(page);
  const isCitizenPage = ["raise", "tracker", "profile"].includes(page);

  return (
    <>
      {!user && !isPublicPage ? (
        <div className="login-guard">
          <ShieldCheck size={24} />
          <h2>Please sign in to continue</h2>
          <p>You must be signed in to access this page.</p>
          <div className="guard-actions">
            <Button onClick={() => navigate("landing")}>Go to home</Button>
            <Button kind="outline" onClick={() => navigate("signup")}>
              Create account
            </Button>
          </div>
        </div>
      ) : page === "landing" ? (
        <Landing go={navigate} />
      ) : page === "officer-login" ? (
        <OfficerLogin go={navigate} setUser={setUser} notice={pushNotice} />
      ) : page === "citizen-login" ? (
        <CitizenLogin go={navigate} setUser={setUser} notice={pushNotice} />
      ) : page === "signup" ? (
        <SignUp go={navigate} setUser={setUser} notice={pushNotice} />
      ) : isCitizenPage ? (
        <CitizenLayout
          page={page}
          go={navigate}
          back={goBack}
          issues={issues}
          setIssues={setIssues}
          setSelectedIssue={setSelectedIssue}
          notice={pushNotice}
          user={user}
          signOut={signOut}
        />
      ) : (
        <AuthorityLayout
          page={page}
          go={navigate}
          back={goBack}
          user={user}
          signOut={signOut}
        >
          {authorityPages[page] || authorityPages.dashboard}
        </AuthorityLayout>
      )}
      {notice && (
        <div className="toast">
          <Check size={16} />
          {notice}
        </div>
      )}
    </>
  );
}