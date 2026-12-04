import { useState } from "react";
import { ArrowRight, X } from "lucide-react";
import {
  Brand,
  Button,
  ForgotPasswordModal,
  PasswordInput,
} from "../components/CommonUI";
import { getAccounts } from "../utils/helpers";

export function OfficerLogin({ go, setUser, notice }) {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (!id || !password) {
      notice("Officer ID and password are required.");
      return;
    }
    const acc = getAccounts().find(
      (a) =>
        a.type === "officer" && a.officerId === id && a.password === password,
    );
    if (!acc) {
      notice(
        "Officer ID or password is incorrect. Please create an account first.",
      );
      return;
    }
    setUser({
      name: acc.name,
      role: acc.designation || "BEO",
      type: "officer",
      id: acc.officerId,
      district: acc.district,
      email: acc.email,
    });
    go("dashboard");
  };

  return (
    <div className="login-page">
      <button className="close" onClick={() => go("landing")}>
        <X />
      </button>
      <form className="login-card" onSubmit={submit}>
        <Brand />
        <label>
          Officer ID
          <input
            value={id}
            onChange={(e) => setId(e.target.value)}
            autoFocus
            required
          />
        </label>
        <PasswordInput
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="forgot-row">
          <button
            type="button"
            className="link-inline"
            style={{ fontSize: 12 }}
            onClick={() => setForgotOpen(true)}
          >
            Forgot password?
          </button>
        </div>
        <Button type="submit">
          Sign In <ArrowRight size={18} />
        </Button>
        <p>
          New here?{" "}
          <button
            type="button"
            className="link-inline"
            onClick={() => go("signup")}
          >
            Create an account
          </button>{" "}
          to sign in.
        </p>
        <p>For education officers. All directives are logged.</p>
      </form>
      {forgotOpen && (
        <ForgotPasswordModal
          mode="officer"
          close={() => setForgotOpen(false)}
          notice={notice}
        />
      )}
    </div>
  );
}