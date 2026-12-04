import { useState } from "react";
import {
  Landmark,
  LoaderCircle,
  Mail,
  MapPin,
  School,
  Upload,
  Users,
  X,
} from "lucide-react";
import { Brand, Button, PasswordInput } from "../components/CommonUI";
import {
  addAccount,
  API,
  BLOCK_OPTIONS,
  getAccounts,
  inferBlockFromSchool,
} from "../utils/helpers";

export function SignUp({ go, setUser, notice }) {
  const [role, setRole] = useState("citizen");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [school, setSchool] = useState("");
  const [block, setBlock] = useState("Namkum");
  const [citizenRole, setCitizenRole] = useState("");
  const [rollId, setRollId] = useState("");
  const [idFileName, setIdFileName] = useState("");
  const [officerId, setOfficerId] = useState("");
  const [designation, setDesignation] = useState("BEO");
  const [district, setDistrict] = useState("");
  const [sending, setSending] = useState(false);

  const handleSchoolInput = (val) => {
    setSchool(val);
    setBlock(inferBlockFromSchool(val));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      notice("Full name, email and password are required.");
      return;
    }
    if (role === "citizen") {
      if (!school.trim() || !citizenRole || !rollId.trim()) {
        notice("School, role and Roll No./Employee ID are required.");
        return;
      }
    } else {
      if (!officerId.trim() || !designation || !district.trim()) {
        notice("Officer ID, designation and district/block are required.");
        return;
      }
    }
    setSending(true);
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const resolvedBlock = block || inferBlockFromSchool(school.trim());
    const account =
      role === "officer"
        ? {
            type: "officer",
            name: cleanName,
            email: cleanEmail,
            password,
            officerId: officerId.trim(),
            designation,
            district: district.trim(),
          }
        : {
            type: "citizen",
            name: cleanName,
            email: cleanEmail,
            password,
            role: citizenRole,
            school: school.trim(),
            block: resolvedBlock,
            rollId: rollId.trim(),
          };

    if (getAccounts().some((a) => a.email === cleanEmail)) {
      notice("An account with this email already exists. Please sign in.");
      setSending(false);
      return;
    }

    addAccount(account);
    try {
      await fetch(`${API}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(account),
      });
    } catch {}

    setUser(
      role === "officer"
        ? {
            name: cleanName,
            role: designation,
            type: "officer",
            id: officerId.trim(),
            district: district.trim(),
            email: cleanEmail,
          }
        : {
            name: cleanName,
            role: citizenRole,
            type: "citizen",
            school: school.trim(),
            block: resolvedBlock,
            email: cleanEmail,
            id: cleanEmail,
          },
    );
    go(role === "officer" ? "dashboard" : "raise");
    setSending(false);
  };

  return (
    <div className="login-page signup-page">
      <form className="login-card signup-card" onSubmit={submit}>
        <button
          type="button"
          className="card-close"
          aria-label="Close sign up"
          onClick={() => go("landing")}
        >
          <X size={20} />
        </button>
        <Brand />
        <h2>Create Your Vidya Sarthi Account</h2>
        <p>Join as a student, parent, teacher, or education officer.</p>
        <div className="role-toggle">
          <button
            type="button"
            className={role === "citizen" ? "selected" : ""}
            onClick={() => setRole("citizen")}
          >
            <Users size={18} /> Student / Parent / Teacher
          </button>
          <button
            type="button"
            className={role === "officer" ? "selected" : ""}
            onClick={() => setRole("officer")}
          >
            <Landmark size={18} /> Education Officer
          </button>
        </div>
        <label>
          <span className="field-label">
            <Mail size={15} /> Full Name
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            required
          />
        </label>
        <label>
          <span className="field-label">
            <Mail size={15} /> Email or Mobile Number
          </span>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            required
          />
        </label>
        <PasswordInput
          label="Create Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {role === "citizen" ? (
          <>
            <label>
              <span className="field-label">
                <School size={15} /> School / College Name or UDISE Code
              </span>
              <input
                value={school}
                onChange={(e) => handleSchoolInput(e.target.value)}
                placeholder="School or college name / UDISE code"
                required
              />
            </label>
            <label>
              <span className="field-label">
                <MapPin size={15} /> Block
              </span>
              <select
                value={block}
                onChange={(e) => setBlock(e.target.value)}
                required
              >
                {BLOCK_OPTIONS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="field-label">
                <Users size={15} /> Role
              </span>
              <select
                value={citizenRole}
                onChange={(e) => setCitizenRole(e.target.value)}
                required
              >
                <option value="">Select role</option>
                <option>Student</option>
                <option>Parent</option>
                <option>Teacher</option>
              </select>
            </label>
            <label>
              <span className="field-label">
                <Users size={15} /> Roll No. / Employee ID
              </span>
              <input
                value={rollId}
                onChange={(e) => setRollId(e.target.value)}
                placeholder="Roll number or employee ID"
                required
              />
            </label>
            <label className="upload-box">
              <Upload size={20} />
              <span>
                <b>{idFileName || "School ID Card Photo"}</b>
                <small>Optional · PNG, JPG or PDF</small>
              </span>
              <input
                type="file"
                onChange={(e) => setIdFileName(e.target.files?.[0]?.name || "")}
              />
            </label>
          </>
        ) : (
          <>
            <label>
              <span className="field-label">
                <Landmark size={15} /> Official Officer ID
              </span>
              <input
                value={officerId}
                onChange={(e) => setOfficerId(e.target.value)}
                placeholder="Officer ID"
                required
              />
            </label>
            <label>
              <span className="field-label">
                <Users size={15} /> Designation
              </span>
              <select
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                required
              >
                <option value="BEO">BEO</option>
                <option value="DEO">DEO</option>
                <option value="Nodal Officer">Nodal Officer</option>
              </select>
            </label>
            <label>
              <span className="field-label">
                <MapPin size={15} /> Assigned District / Block
              </span>
              <input
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="District / Block"
                required
              />
            </label>
          </>
        )}
        <Button type="submit" disabled={sending}>
          {sending ? (
            <LoaderCircle className="spin" />
          ) : (
            "Create Account & Sign In →"
          )}
        </Button>
        <p className="signup-link">
          Already registered?{" "}
          <button type="button" onClick={() => go("landing")}>
            Sign In
          </button>
        </p>
      </form>
    </div>
  );
}