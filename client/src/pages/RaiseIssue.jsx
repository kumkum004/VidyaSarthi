import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  LoaderCircle,
  MapPin,
  Paperclip,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "../components/CommonUI";
import {
  API,
  BLOCK_OPTIONS,
  categories,
  getShortIssueTitle,
  inferBlockFromSchool,
  normalizeCategoryGroup,
} from "../utils/helpers";

const MAX_PROOF_BYTES = 5 * 1024 * 1024;

function compressImageToDataUrl(file, maxWidth = 900, quality = 0.72) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / (img.width || maxWidth));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round((img.width || maxWidth) * scale);
        canvas.height = Math.round((img.height || maxWidth) * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(typeof reader.result === "string" ? reader.result : "");
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () =>
        resolve(typeof reader.result === "string" ? reader.result : "");
      img.src = typeof reader.result === "string" ? reader.result : "";
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function fetchWithTimeout(url, options = {}, timeoutMs = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() =>
    clearTimeout(timer),
  );
}

function resolveUserBlock(user, schoolName = "") {
  const candidates = [
    user?.block,
    user?.assignedBlock,
    user?.blockName,
    user?.office,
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

  return inferBlockFromSchool(schoolName);
}

export function RaiseIssue({
  go,
  setIssues,
  setSelectedIssue,
  notice,
  issues = [],
  user,
}) {
  const [category, setCategory] = useState("Midday Meals");
  const [studentsInput, setStudentsInput] = useState("");
  const [text, setText] = useState("");
  const [proofName, setProofName] = useState("");
  const [proofDataUrl, setProofDataUrl] = useState("");
  const [sending, setSending] = useState(false);

  const ownerId = (user && (user.id || user.email || user.name)) || "guest";
  const complainantName = (user && user.name) || "Verified User";
  const complainantRole = (user && user.role) || "Student";
  const schoolName = (user && user.school) || "Reported School";

  const derivedBlock = resolveUserBlock(user, schoolName);
  const [block, setBlock] = useState(derivedBlock);

  useEffect(() => {
    setBlock(derivedBlock);
  }, [derivedBlock]);

  const handleProofChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setProofName("");
      setProofDataUrl("");
      return;
    }
    if (file.size > MAX_PROOF_BYTES) {
      e.target.value = "";
      notice("Photo proof must be 5 MB or smaller.");
      return;
    }
    setProofName(file.name);
    const compressed = await compressImageToDataUrl(file);
    setProofDataUrl(compressed);
  };

  const submit = (e) => {
    e.preventDefault();
    if (sending) return;

    const parsedStudents = Number(studentsInput);
    if (!text.trim()) {
      notice("Please describe what happened.");
      return;
    }
    if (!Number.isFinite(parsedStudents) || parsedStudents <= 0) {
      notice("Please enter the number of affected students.");
      return;
    }

    setSending(true);
    const roundedStudents = Math.round(parsedStudents);
    const chosenBlock = block || derivedBlock;
    const groupKey = normalizeCategoryGroup(category);
    const shortTitle = getShortIssueTitle({ category });
    const derivedPriority =
      groupKey === "Teachers" ||
      groupKey === "Building Safety" ||
      groupKey === "Midday Meals"
        ? "High"
        : "Medium";

    const newComplaintEntry = {
      complainantId: ownerId,
      complainantName,
      complainantRole,
      schoolName,
      studentsAffected: roundedStudents,
      verified: true,
      submittedAt: new Date().toISOString(),
      description: text.trim(),
      photoProof: proofName || "",
      photoDataUrl: proofDataUrl || "",
      status: "Pending",
    };

    const item = {
      title: shortTitle,
      category,
      priority: derivedPriority,
      block: chosenBlock,
      schools: 1,
      students: roundedStudents,
      schoolName,
      complainantName,
      complainantRole,
      photoProof: proofName || "",
      photoDataUrl: proofDataUrl || "",
      description: text.trim(),
      status: "Pending",
      assignedTo: `BEO (${chosenBlock})`,
      routedToAuthority: "",
      sentToDeo: false,
      highestAuthority: "BEO",
      deadline: "7 days left",
      raisedBy: ownerId,
      raisedByUsers: [ownerId, complainantName].filter(Boolean),
      schoolReports: [
        {
          schoolName,
          block: chosenBlock,
          studentsAffected: roundedStudents,
          daysPending: 0,
          photoDataUrl: proofDataUrl || "",
          complaints: [newComplaintEntry],
        },
      ],
    };

    const existing = issues.find((x) => {
      const sameGroup =
        normalizeCategoryGroup(x.category) === groupKey ||
        String(x.category || "").toLowerCase() === category.toLowerCase();
      const sameBlock =
        String(x.block || "").trim().toLowerCase() ===
        chosenBlock.trim().toLowerCase();
      const isStillPending =
        String(x.status || "Pending").trim() === "Pending" && !x.sentToDeo;
      return sameGroup && sameBlock && isStillPending;
    });

    if (existing) {
      const key = existing._id || existing.ticket;
      const prevReports = Array.isArray(existing.schoolReports)
        ? existing.schoolReports
        : [];
      const matchingSchoolIdx = prevReports.findIndex(
        (r) =>
          String(r.schoolName || "").toLowerCase() ===
          schoolName.toLowerCase(),
      );

      let nextReports;
      let nextSchoolsCount = Number(existing.schools) || 0;
      if (matchingSchoolIdx >= 0) {
        nextReports = prevReports.map((r, idx) =>
          idx === matchingSchoolIdx
            ? {
                ...r,
                photoDataUrl: proofDataUrl || r.photoDataUrl || "",
                studentsAffected:
                  (Number(r.studentsAffected) || 0) + item.students,
                complaints: [newComplaintEntry, ...(r.complaints || [])],
              }
            : r,
        );
      } else {
        nextSchoolsCount += 1;
        nextReports = [
          {
            schoolName,
            block: chosenBlock,
            studentsAffected: item.students,
            daysPending: 0,
            photoDataUrl: proofDataUrl || "",
            complaints: [newComplaintEntry],
          },
          ...prevReports,
        ];
      }

      const mergedOwners = Array.from(
        new Set(
          [
            ...(Array.isArray(existing.raisedByUsers)
              ? existing.raisedByUsers
              : []),
            existing.raisedBy,
            ownerId,
            complainantName,
          ].filter(Boolean),
        ),
      );

      const merged = {
        ...existing,
        title: shortTitle,
        schools: nextSchoolsCount,
        students: (Number(existing.students) || 0) + item.students,
        groupedCount: (Number(existing.groupedCount) || 1) + 1,
        photoProof: proofName || existing.photoProof || "",
        photoDataUrl: proofDataUrl || existing.photoDataUrl || "",
        schoolReports: nextReports,
        raisedBy: existing.raisedBy || ownerId,
        raisedByUsers: mergedOwners,
        description:
          (existing.description ? existing.description + "\n\n" : "") +
          item.description,
      };

      setIssues((all) =>
        all.map((x) => ((x._id || x.ticket) === key ? merged : x)),
      );
      if (setSelectedIssue) setSelectedIssue(merged);

      fetchWithTimeout(`${API}/issues/${key}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schools: merged.schools,
          students: merged.students,
          description: merged.description,
          groupedCount: merged.groupedCount,
          photoProof: merged.photoProof,
          photoDataUrl: merged.photoDataUrl,
          schoolReports: merged.schoolReports,
          raisedByUsers: merged.raisedByUsers,
        }),
      }).catch(() => {});

      notice(
        `Grouped under ${shortTitle} in ${chosenBlock} (+${item.students} students).`,
      );
      setSending(false);
      go("tracker");
      return;
    }

    const tempTicket = `VS-${101 + issues.length}`;
    const optimisticCreated = {
      ...item,
      ticket: tempTicket,
    };

    setIssues((x) => [optimisticCreated, ...x]);
    if (setSelectedIssue) setSelectedIssue(optimisticCreated);
    notice("Your concern has been submitted.");
    setSending(false);
    go("tracker");

    fetchWithTimeout(`${API}/issues`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((result) => {
        if (!result || typeof result !== "object") return;
        setIssues((all) =>
          all.map((x) =>
            x.ticket === tempTicket
              ? {
                  ...x,
                  ...result,
                  block: result.block || chosenBlock,
                  title: shortTitle,
                  photoDataUrl: proofDataUrl || result.photoDataUrl || "",
                  schoolReports: item.schoolReports,
                  raisedBy: ownerId,
                  raisedByUsers: item.raisedByUsers,
                }
              : x,
          ),
        );
      })
      .catch(() => {});
  };

  return (
    <section className="raise-page">
      <div className="page-heading">
        <div>
          <p className="crumb">COMMUNITY PORTAL / NEW CONCERN</p>
          <h1>Tell us what is happening.</h1>
          <p>
            Your words help the right person take action. Include only what you
            know.
          </p>
        </div>
        <div className="help-pill secured">
          <ShieldCheck /> Your identity is protected
        </div>
      </div>
      <form className="report-card" onSubmit={submit}>
        <p className="step-label">01 / CHOOSE A CONCERN &amp; BLOCK</p>
        <div className="category-grid">
          {categories.map(({ name, icon: Icon }) => (
            <button
              type="button"
              className={category === name ? "chosen" : ""}
              onClick={() => setCategory(name)}
              key={name}
            >
              <Icon />
              <span>{name}</span>
              <Check size={16} />
            </button>
          ))}
        </div>
        <div className="details-row">
          <label>
            <span className="field-label">
              <MapPin size={15} /> Block ({schoolName})
            </span>
            <select value={block} onChange={(e) => setBlock(e.target.value)}>
              {BLOCK_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="field-label">
              <Users size={15} /> Number of students affected *
            </span>
            <input
              type="number"
              min="1"
              step="1"
              value={studentsInput}
              onChange={(e) => setStudentsInput(e.target.value)}
              placeholder="e.g. 50"
              required
            />
          </label>
        </div>
        <p className="step-label">02 / DESCRIBE WHAT HAPPENED</p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Describe what happened in your own words. What is at risk? Since when?"
          required
        />
        <div className="form-bottom">
          <label className="attach">
            <Paperclip /> {proofName || "Add photo proof"}
            <input type="file" accept="image/*" onChange={handleProofChange} />
          </label>
          <Button type="submit" disabled={sending}>
            {sending ? <LoaderCircle className="spin" /> : "Submit concern"}{" "}
            <ArrowRight size={18} />
          </Button>
        </div>
      </form>
      <aside className="report-help">
        <Sparkles />
        <h3>Plain words are enough.</h3>
        <p>
          You do not need to know the official category. Just explain what
          happened and how many students are affected.
        </p>
        <div>
          <b>What happens next?</b>
          <ol>
            <li>Your concern is reviewed and grouped if needed.</li>
            <li>An action order is issued for resolution.</li>
            <li>You can track every update here.</li>
          </ol>
        </div>
      </aside>
    </section>
  );
}