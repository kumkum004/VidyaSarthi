import { ArrowRight, Landmark, ShieldCheck, Users } from "lucide-react";
import { Button, LogoMark } from "../components/CommonUI";

export function Landing({ go }) {
  return (
    <main className="landing">
      <header className="landing-head">
        <div className="logo-title">
          <div className="brand-mark">
            <LogoMark size={36} />
          </div>
          <b>Vidya Sarthi</b>
        </div>
        <div className="landing-actions">
          <button type="button" onClick={() => go("signup")}>
            Create account
          </button>
        </div>
      </header>
      <section className="hero">
        <div>
          <p className="eyebrow">ONE CONNECTED SCHOOL SUPPORT SYSTEM</p>
          <h1>Every school concern deserves a response.</h1>
          <p className="hero-copy">
            A clear path for students, parents, teachers and education officers
            to make learning better, together.
          </p>
        </div>
        <div className="hero-dots">
          <i></i>
          <i></i>
          <i></i>
        </div>
      </section>
      <section className="role-grid">
        <article className="role-card citizen">
          <div className="role-icon">
            <Users />
          </div>
          <p className="eyebrow">FOR STUDENTS, PARENTS & TEACHERS</p>
          <h2>Raise a school concern</h2>
          <p>
            Report issues with meals, teachers, classrooms or facilities — and
            follow every step until it is fixed.
          </p>
          <Button onClick={() => go("citizen-login")}>
            Report / Track issue <ArrowRight size={18} />
          </Button>
        </article>
        <article className="role-card officer">
          <div className="role-icon">
            <Landmark />
          </div>
          <p className="eyebrow">FOR EDUCATION OFFICERS</p>
          <h2>Authority Command Portal</h2>
          <p>
            Review prioritized concerns, issue action orders and track
            resolution progress.
          </p>
          <Button kind="outline" onClick={() => go("officer-login")}>
            Officer sign in <ArrowRight size={18} />
          </Button>
        </article>
      </section>
      <div className="landing-footer">
        <ShieldCheck size={18} /> Clear accountability · Human decisions ·
        Better schools
      </div>
    </main>
  );
}