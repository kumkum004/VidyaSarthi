import {
  Building2,
  CircleAlert,
  ClipboardList,
  Sparkles,
  Users,
  Utensils,
} from "lucide-react";

const rawApiBase = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
export const API = rawApiBase
  ? rawApiBase.endsWith("/api")
    ? rawApiBase
    : `${rawApiBase}/api`
  : "/api";
export const ACCOUNTS_KEY = "vidyasarthi_accounts";
export const BLOCK_OPTIONS = ["Namkum", "Kanke", "Ratu", "Bero", "Ormanjhi"];

export const BLOCK_TO_DEO = {
  Namkum: "District Education Office",
  Kanke: "District Education Office",
  Ratu: "District Education Office",
  Bero: "District Education Office",
  Ormanjhi: "District Education Office",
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
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || [];
  } catch {
    return [];
  }
}

export function addAccount(account) {
  const all = getAccounts();
  all.push(account);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(all));
}

export function updateAccountPassword(matchFn, newPassword) {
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
  { name: "Midday Meals", icon: Utensils },
  { name: "Teacher Absence", icon: Users },
  { name: "Classroom / Roof Safety", icon: Building2 },
  { name: "Water & Sanitation", icon: Sparkles },
  { name: "Attendance / Records", icon: ClipboardList },
  { name: "Other", icon: CircleAlert },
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