import express from "express";
import cors from "cors";
import mongoose from "mongoose";

export const API = "/api";
export const BLOCK_OPTIONS = ["Namkum", "Kanke", "Ratu", "Bero", "Ormanjhi"];

export const BLOCK_TO_DEO = {
  Namkum: "DEO Ranchi South (A. K. Mishra)",
  Kanke: "DEO Ranchi Central (S. Prasad)",
  Ratu: "DEO Ranchi West (N. Kerketta)",
  Bero: "DEO Ranchi West (N. Kerketta)",
  Ormanjhi: "DEO Ranchi East (P. Tiwary)",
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

export function inferBlockFromSchool(schoolName = "") {
  if (/kanke/i.test(schoolName)) return "Kanke";
  if (/ratu/i.test(schoolName)) return "Ratu";
  if (/bero/i.test(schoolName)) return "Bero";
  if (/ormanjhi/i.test(schoolName)) return "Ormanjhi";
  return "Namkum";
}

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

if (!MONGO_URI) {
  console.error("Missing MONGO_URI environment variable");
  process.exit(1);
}

const issueSchema = new mongoose.Schema(
  {
    id: String,
    ticket: { type: String, index: true },
    title: String,
    category: String,
    school: String,
    block: String,
    status: { type: String, default: "Pending" },
    routedToAuthority: String,
    studentsAffected: { type: Number, default: 0 },
    daysLeft: { type: Number, default: 15 },
    reopenReason: String,
  },
  { strict: false, timestamps: true },
);

const orderSchema = new mongoose.Schema(
  {
    id: String,
    orderNo: { type: String, index: true },
    status: { type: String, default: "Issued" },
  },
  { strict: false, timestamps: true },
);

const Issue = mongoose.models.Issue || mongoose.model("Issue", issueSchema);
const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

const keyFilter = (primaryField, key) => {
  const clauses = [{ id: key }, { [primaryField]: key }];
  if (mongoose.Types.ObjectId.isValid(key)) {
    clauses.push({ _id: key });
  }
  return { $or: clauses };
};

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    dbConnected: mongoose.connection.readyState === 1,
    blocks: BLOCK_OPTIONS,
  });
});

app.get("/api/issues", async (req, res) => {
  try {
    const list = await Issue.find().sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/issues", async (req, res) => {
  try {
    const block = req.body.block || inferBlockFromSchool(req.body.school || "");
    const ticket = req.body.ticket || `VS-${Date.now().toString().slice(-4)}`;
    const created = await Issue.create({
      id: ticket,
      ticket,
      status: "Pending",
      block,
      routedToAuthority: getDeoForBlock(block),
      studentsAffected: Number(req.body.studentsAffected) || 0,
      daysLeft: Number(req.body.daysLeft) || 15,
      ...req.body,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/issues/:key", async (req, res) => {
  try {
    const updated = await Issue.findOneAndUpdate(
      keyFilter("ticket", req.params.key),
      { $set: req.body },
      { new: true },
    );
    if (!updated) return res.status(404).json({ error: "Issue not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/issues/:key/reopen", async (req, res) => {
  try {
    const reopened = await Issue.findOneAndUpdate(
      keyFilter("ticket", req.params.key),
      {
        $set: {
          status: "Re-opened",
          reopenReason: req.body?.reason || "Re-opened",
        },
      },
      { new: true },
    );
    if (!reopened) return res.status(404).json({ error: "Issue not found" });
    res.json(reopened);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/orders", async (req, res) => {
  try {
    const list = await Order.find().sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/orders", async (req, res) => {
  try {
    const orderNo = req.body.orderNo || `ORD-${Date.now().toString().slice(-4)}`;
    const created = await Order.create({
      id: orderNo,
      orderNo,
      status: "Issued",
      ...req.body,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/orders/:key", async (req, res) => {
  try {
    const updated = await Order.findOneAndUpdate(
      keyFilter("orderNo", req.params.key),
      { $set: req.body },
      { new: true },
    );
    if (!updated) return res.status(404).json({ error: "Order not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });