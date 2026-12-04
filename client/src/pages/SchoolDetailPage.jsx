import { ShieldCheck } from "lucide-react";
import { getShortIssueTitle } from "../utils/helpers";

function formatSchoolTitle(name = "") {
  return String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      if (word.toUpperCase() === word && word.length <= 5) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

export function SchoolDetailPage({ drill, officerName }) {
  const { issue, schools } = drill || {};
  const school = schools
    ? schools.find((s) => s.id === drill.selectedSchool)
    : null;
  if (!issue || !school) return null;

  const formattedSchoolName = formatSchoolTitle(school.name);

  const complainants =
    school.complaints && school.complaints.length > 0
      ? school.complaints.map((item) => ({
          role: item.complainantRole || "Verified User",
          name: item.complainantName || "Verified User",
          time: item.submittedAt
            ? new Date(item.submittedAt).toLocaleString()
            : "Recent report",
          verified: item.verified !== false,
          description:
            item.description || school.description || issue.description || "",
          photo: item.photoDataUrl || school.photo || issue.photoDataUrl || "",
          photoName: item.photoProof || issue.photoProof || "",
        }))
      : [
          {
            role: issue.complainantRole || "Verified User",
            name: issue.submittedBy || "Verified User",
            time: "Recent report",
            verified: true,
            description: school.description || issue.description || "",
            photo: school.photo || issue.photoDataUrl || "",
            photoName: issue.photoProof || "",
          },
        ];

  return (
    <section className="drill-page">
      <div className="drill-header">
        <div>
          <p className="crumb">SCHOOL ISSUES / COMPLAINT DETAIL</p>
          <h2>
            {formattedSchoolName} — {getShortIssueTitle(issue)}
          </h2>
          <p>
            {school.students} students affected · {issue.block} block
          </p>
        </div>
      </div>
      <h3>Complaint details &amp; photo proof</h3>
      <p className="drill-sub">Verified reports from {formattedSchoolName}</p>
      <div className="complaint-list">
        {complainants.map((c, i) => (
          <article className="complaint-card" key={i}>
            <div className="complaint-head">
              <div>
                <b>{c.name}</b>
                <span>
                  {c.role} • {c.time}
                </span>
              </div>
              {c.verified ? (
                <span className="verified-badge">
                  <ShieldCheck size={13} /> Verified ID
                </span>
              ) : null}
            </div>
            <p>{c.description}</p>
            <div className="photo-proof">
              {c.photo ? (
                <img
                  src={c.photo}
                  alt={c.photoName || "Uploaded complaint proof"}
                />
              ) : (
                <p>No photo proof attached with this report.</p>
              )}
              <p>
                {c.photoName ? `Photo evidence: ${c.photoName}` : "Photo evidence"}
              </p>
            </div>
          </article>
        ))}
      </div>
      <p className="drill-note">Reviewed by {officerName}.</p>
    </section>
  );
}