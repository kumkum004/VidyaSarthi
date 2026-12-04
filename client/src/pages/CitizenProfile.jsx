import { useState } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { Button } from "../components/CommonUI";
import { inferBlockFromSchool } from "../utils/helpers";

export function CitizenProfile({ notice, user }) {
  const [editing, setEditing] = useState(false);
  const displayName = (user && user.name) || "Citizen User";
  const displayRole = (user && user.role) || "Student / Parent / Teacher";
  const displaySchool = (user && user.school) || "Connected school";
  const displayBlock =
    (user && user.block) || inferBlockFromSchool(displaySchool);
  const [profile, setProfile] = useState({
    name: displayName,
    role: displayRole,
    school: displaySchool,
    block: displayBlock,
    phone: "+91 98765 43210",
    email: user && user.email ? user.email : "citizen@example.com",
  });
  const change = (key, value) => setProfile({ ...profile, [key]: value });
  const save = () => {
    setEditing(false);
    notice("Your profile details have been saved.");
  };
  const avatar = profile.name.charAt(0).toUpperCase();
  return (
    <section className="profile-page">
      <div className="page-heading">
        <div>
          <p className="crumb">COMMUNITY PORTAL / MY PROFILE</p>
          <h1>My profile</h1>
          <p>
            Keep your details current so we can connect your concern to the
            right school.
          </p>
        </div>
        {!editing ? (
          <Button kind="outline" onClick={() => setEditing(true)}>
            Edit profile
          </Button>
        ) : (
          <Button onClick={save}>
            <Check size={16} /> Save changes
          </Button>
        )}
      </div>
      <div className="profile-grid">
        <article className="profile-card">
          <div className="profile-avatar">{avatar}</div>
          <h2>{profile.name}</h2>
          <p>{profile.role}</p>
          <span className="verified-badge">
            <ShieldCheck size={15} /> Verified school connection
          </span>
          <hr />
          <small>CONNECTED SCHOOL</small>
          <b>{profile.school}</b>
          <span>{profile.block} block · District Education Network</span>
        </article>
        <article className="profile-details">
          <h2>Contact details</h2>
          <p>These details are only used for updates about your concerns.</p>
          <label>
            Full name
            <input
              disabled={!editing}
              value={profile.name}
              onChange={(e) => change("name", e.target.value)}
            />
          </label>
          <label>
            School connection
            <input
              disabled={!editing}
              value={profile.school}
              onChange={(e) => change("school", e.target.value)}
            />
          </label>
          <label>
            Block
            <input
              disabled={!editing}
              value={profile.block}
              onChange={(e) => change("block", e.target.value)}
            />
          </label>
          <div className="details-row">
            <label>
              Mobile number
              <input
                disabled={!editing}
                value={profile.phone}
                onChange={(e) => change("phone", e.target.value)}
              />
            </label>
            <label>
              Email address
              <input
                disabled={!editing}
                value={profile.email}
                onChange={(e) => change("email", e.target.value)}
              />
            </label>
          </div>
          <div className="privacy-note">
            <ShieldCheck />
            <span>
              <b>Your privacy matters</b>
              <br />
              Only the education team handling your concern can see the details
              needed to help.
            </span>
          </div>
        </article>
      </div>
    </section>
  );
}