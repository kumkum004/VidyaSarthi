import React, { useState } from "react";
import { Check, Eye, EyeOff, School, X } from "lucide-react";
import { API, updateAccountPassword } from "../utils/helpers";

export function PasswordInput({
  label = "Password",
  value,
  onChange,
  placeholder = "••••••••",
  required = true,
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="pw-field">
      <span className="field-label">{label}</span>
      <span className="password-wrap">
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
        />
        <button
          type="button"
          className="eye-btn"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </label>
  );
}

export function ForgotPasswordModal({ mode = "citizen", close, notice }) {
  const isOfficer = mode === "officer";
  const [identifier, setIdentifier] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleReset = async (e) => {
    e.preventDefault();
    const cleanId = identifier.trim();
    if (!cleanId || !newPassword) {
      notice("Please enter your account identifier and a new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      notice("New password and confirmation do not match.");
      return;
    }

    const updatedLocal = updateAccountPassword(
      (acc) =>
        isOfficer
          ? acc.type === "officer" &&
            (acc.officerId === cleanId || acc.email === cleanId)
          : acc.type === "citizen" && acc.email === cleanId,
      newPassword,
    );

    try {
      const res = await fetch(`${API}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          identifier: cleanId,
          newPassword,
        }),
      });
      if (!res.ok && !updatedLocal) {
        notice(
          "No matching account found. Please check your details or sign up.",
        );
        return;
      }
    } catch {
      if (!updatedLocal) {
        notice(
          "No matching account found. Please check your details or sign up.",
        );
        return;
      }
    }

    notice("Password updated. You can now sign in with your new password.");
    close();
  };

  return (
    <div className="modal-back">
      <form className="modal" onSubmit={handleReset}>
        <button type="button" className="close" onClick={close}>
          <X />
        </button>
        <h2>Forgot password?</h2>
        <p className="forgot-desc">
          {isOfficer
            ? "Enter your registered Officer ID or Email and set a new password."
            : "Enter your registered Email or Mobile Number and set a new password."}
        </p>
        <label className="modal-field">
          <span className="field-label">
            {isOfficer ? "Officer ID or Email" : "Email or Mobile Number"}
          </span>
          <input
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={
              isOfficer ? "Enter Officer ID or email" : "name@example.com"
            }
            required
          />
        </label>
        <PasswordInput
          label="New Password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <PasswordInput
          label="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        <Button type="submit">Reset password</Button>
      </form>
    </div>
  );
}

export function LogoMark({ size = 24 }) {
  const [ok, setOk] = useState(true);
  if (!ok) return <School size={size} />;
  return (
    <img
      src="/vidyasarthi.png"
      alt="Vidya Sarthi logo"
      onError={() => setOk(false)}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        borderRadius: 6,
      }}
    />
  );
}

export function Brand({ compact = false }) {
  return (
    <div className="brand">
      <div className="brand-mark">
        <LogoMark size={compact ? 24 : 32} />
      </div>
      <div>
        <strong>{compact ? "AUTHORITY" : "e-Vidya Vahini"}</strong>
        <span>{compact ? "COMMAND" : "Authority Command Portal"}</span>
      </div>
    </div>
  );
}

export function Button({
  children,
  onClick,
  kind = "primary",
  className = "",
  type = "button",
  disabled = false,
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`btn ${kind} ${className}`}
    >
      {children}
    </button>
  );
}

export function Timeline({ stage }) {
  return (
    <div className="timeline">
      {["Submitted", "Reviewed", "Order issued", "Resolved"].map((s, i) => (
        <React.Fragment key={s}>
          <div className={i < stage ? "done" : ""}>
            <i>{i < stage ? <Check size={12} /> : i + 1}</i>
            <span>{s}</span>
          </div>
          {i < 3 && <em className={i < stage - 1 ? "done" : ""} />}
        </React.Fragment>
      ))}
    </div>
  );
}

export function Kpi({ value, label }) {
  return (
    <div className="kpi">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

export function Info({ icon: Icon, label, value }) {
  return (
    <div className="info">
      <Icon />
      <div>
        <span>{label}</span>
        <b>{value}</b>
      </div>
    </div>
  );
}