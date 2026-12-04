import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  Button,
  ForgotPasswordModal,
  PasswordInput,
} from "../components/CommonUI";
import { getAccounts, inferBlockFromSchool } from "../utils/helpers";

export function CitizenLogin({ go, setUser, notice }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (!email || !password) {
      notice("Email and password are required.");
      return;
    }
    const acc = getAccounts().find(
      (a) =>
        a.type === "citizen" && a.email === email && a.password === password,
    );
    if (!acc) {
      notice("Email or password is incorrect. Please create an account first.");
      return;
    }
    setUser({
      type: "citizen",
      name: acc.name,
      role: acc.role,
      school: acc.school,
      block: acc.block || inferBlockFromSchool(acc.school),
      id: acc.email,
      email: acc.email,
    });
    go("raise");
  };

  return (
    <div className="citizen-login">
      <button className="back-home" onClick={() => go("landing")}>
        <ArrowLeft /> Back to home
      </button>
      <div className="welcome-login">
        <p className="eyebrow">VIDYA SARTHI COMMUNITY PORTAL</p>
        <h1>We’ll help your school be heard.</h1>
        <p>
          Sign in to report a concern and follow every step until it is fixed.
        </p>
        <div className="steps-mini">
          <b>1</b> Verify <span></span>
          <b>2</b> Report <span></span>
          <b>3</b> Track
        </div>
      </div>
      <form className="citizen-form" onSubmit={submit}>
        <h2>Welcome back</h2>
        <label>
          Email or Mobile Number
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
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
          Sign in to portal <ArrowRight size={18} />
        </Button>
        <p className="signup-link">
          New here?{" "}
          <button type="button" onClick={() => go("signup")}>
            Create an account
          </button>
        </p>
      </form>
      {forgotOpen && (
        <ForgotPasswordModal
          mode="citizen"
          close={() => setForgotOpen(false)}
          notice={notice}
        />
      )}
    </div>
  );
}