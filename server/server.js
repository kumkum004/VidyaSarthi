import express from "express";
import cors from "cors";

export const API = "/api";
export const ACCOUNTS_KEY = "vidyasarthi_accounts";
export const BLOCK_OPTIONS = ["Namkum", "Kanke", "Ratu", "Bero", "Ormanjhi"];

export const BLOCK_TO_DEO = {
  Namkum: "DEO Ranchi South (A. K. Mishra)",
  Kanke: "DEO Ranchi Central (S. Prasad)",
  Ratu: "DEO Ranchi West (N. Kerketta)",
  Bero: "DEO Ranchi West (N. Kerketta)",
  Ormanjhi: "DEO Ranchi East (P. Tiwary)",
};

export const PRIORITY_RANK = {
  high: 0,
  "need action": 1,
  medium: 2,
  low: 3,
};

export function getDeoForBlock(blockName = "Namkum") {
  const clean = String(blockName || "").trim();
  if (BLOCK_TO_DEO[clean]) return BLOCK_TO_DEO[clean];
  const lower = clean.toLowerCase();
  const matchKey = Object.keys(BLOCK_TO_DEO).find((k) =>
    lower.includes(k.toLowerCase()),
  );
  return matchKey ? BLOCK_TO_DEO[matchKey] : "District Education Office";
}

export function normalizeCategoryGroup(cat = "") {
  const k = String(cat).trim().toLowerCase();
  if (k.includes("teacher") || k.includes("absent") || k.includes("staff")) {
    return "Teachers";
  }
  if (k.includes("meal") || k.includes("food") || k.includes("kitchen")) {
    return "Midday Meals";
  }
  if (k.includes("roof") || k.includes("building") || k.includes("safety")) {
    return "Building Safety";
  }
  if (k.includes("attend") || k.includes("record") || k.includes("upload")) {
    return "Attendance";
  }
  if (k.includes("water") || k.includes("sanit") || k.includes("drink")) {
    return "Water & Sanitation";
  }
  return cat.trim() || "Other";
}

export function getShortIssueTitle(issue) {
  const group = normalizeCategoryGroup(issue?.category || "");
  if (group === "Teachers") return "Teacher absence";
  if (group === "Midday Meals") return "Midday meal issue";
  if (group === "Building Safety") return "Classroom / roof safety";
  if (group === "Attendance") return "Attendance / records issue";
  if (group === "Water & Sanitation") return "Water & sanitation issue";
  return issue?.title || "School concern";
}

export function getCleanDisplayStatus(status = "") {
  const s = String(status || "").trim();
  if (!s || s === "Submitted" || s === "Active") return "Pending";
  if (s === "DEO order sent to BEO" || s === "Issued to lower authority") {
    return "Order issued";
  }
  if (s === "Pending verification") return "Proof submitted";
  return s;
}

export function inferBlockFromSchool(schoolName = "") {
  if (/kanke/i.test(schoolName)) return "Kanke";
  if (/ratu/i.test(schoolName)) return "Ratu";
  if (/bero/i.test(schoolName)) return "Bero";
  if (/ormanjhi/i.test(schoolName)) return "Ormanjhi";
  return "Namkum";
}

export function getAccounts() {
  try {
    if (typeof localStorage === "undefined") return [];
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || [];
  } catch {
    return [];
  }
}

export function addAccount(account) {
  if (typeof localStorage === "undefined") return;
  const all = getAccounts();
  all.push(account);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(all));
}

export function updateAccountPassword(matchFn, newPassword) {
  if (typeof localStorage === "undefined") return false;
  const all = getAccounts();
  let updated = false;
  const next = all.map((acc) => {
    if (matchFn(acc)) {
      updated = true;
      return { ...acc, password: newPassword };
    }
    return acc;
  });
  if (updated) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
  }
  return updated;
}

export const navs = [
  { key: "dashboard", label: "School issues" },
  { key: "orders", label: "Orders" },
  { key: "resolved", label: "Resolved" },
  { key: "reports", label: "Block reports" },
  { key: "ai-input", label: "Sort by Priority" },
];

export const categories = [
  { name: "Midday Meals" },
  { name: "Teacher Absence" },
  { name: "Classroom / Roof Safety" },
  { name: "Water & Sanitation" },
  { name: "Attendance / Records" },
  { name: "Other" },
];

export function isDeoUser(user) {
  const roleStr = `${user?.role || ""} ${user?.designation || ""}`.toLowerCase();
  return roleStr.includes("deo") || roleStr.includes("district");
}

export function getHighestAuthority(issueOrOrder) {
  const routed = String(
    issueOrOrder?.routedToAuthority || issueOrOrder?.escalatedTo || "",
  ).toLowerCase();
  if (
    issueOrOrder?.sentToDeo ||
    issueOrOrder?.originatedByDeo ||
    routed.includes("deo") ||
    routed.includes("district")
  ) {
    return "DEO";
  }
  return "BEO";
}

export function canOfficerResolve(user, item) {
  if (!user || user.type !== "officer") return false;
  const highest = getHighestAuthority(item);
  return highest === "DEO" ? isDeoUser(user) : !isDeoUser(user);
}

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

let issues = [];
let orders = [];

const matchIssueKey = (item, key) =>
  String(item._id || item.id || item.ticket) === String(key);

const matchOrderKey = (item, key) =>
  String(item._id || item.id || item.orderNo) === String(key);

app.get("/api/health", (req, res) => {
  res.json({ ok: true, blocks: BLOCK_OPTIONS });
});

app.get("/api/issues", (req, res) => {
  res.json(issues);
});

app.post("/api/issues", (req, res) => {
  const block = req.body.block || inferBlockFromSchool(req.body.school || "");
  const ticket = req.body.ticket || `VS-${Date.now().toString().slice(-4)}`;
  const newIssue = {
    id: ticket,
    ticket,
    status: "Pending",
    block,
    routedToAuthority: getDeoForBlock(block),
    studentsAffected: Number(req.body.studentsAffected) || 0,
    daysLeft: Number(req.body.daysLeft) || 15,
    ...req.body,
  };
  issues.unshift(newIssue);
  res.status(201).json(newIssue);
});

app.patch("/api/issues/:key", (req, res) => {
  const { key } = req.params;
  let updatedIssue = null;
  issues = issues.map((item) => {
    if (matchIssueKey(item, key)) {
      updatedIssue = { ...item, ...req.body };
      return updatedIssue;
    }
    return item;
  });
  if (!updatedIssue) {
    return res.status(404).json({ error: "Issue not found" });
  }
  res.json(updatedIssue);
});

app.post("/api/issues/:key/reopen", (req, res) => {
  const { key } = req.params;
  let reopenedIssue = null;
  issues = issues.map((item) => {
    if (matchIssueKey(item, key)) {
      reopenedIssue = {
        ...item,
        status: "Re-opened",
        reopenReason: req.body?.reason || "Re-opened",
      };
      return reopenedIssue;
    }
    return item;
  });
  if (!reopenedIssue) {
    return res.status(404).json({ error: "Issue not found" });
  }
  res.json(reopenedIssue);
});

app.get("/api/orders", (req, res) => {
  res.json(orders);
});

app.post("/api/orders", (req, res) => {
  const orderNo = req.body.orderNo || `ORD-${Date.now().toString().slice(-4)}`;
  const newOrder = {
    id: orderNo,
    orderNo,
    status: "Issued",
    ...req.body,
  };
  orders.unshift(newOrder);
  res.status(201).json(newOrder);
});

app.patch("/api/orders/:key", (req, res) => {
  const { key } = req.params;
  let updatedOrder = null;
  orders = orders.map((item) => {
    if (matchOrderKey(item, key)) {
      updatedOrder = { ...item, ...req.body };
      return updatedOrder;
    }
    return item;
  });
  if (!updatedOrder) {
    return res.status(404).json({ error: "Order not found" });
  }
  res.json(updatedOrder);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});