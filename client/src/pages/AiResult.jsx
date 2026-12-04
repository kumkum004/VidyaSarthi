import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "../components/CommonUI";

function analyzeConcern(text) {
  const t = (text || "").toLowerCase();
  const has = (re) => re.test(t);
  if (has(/meal|food|rice|pulse|supplier|midday|kitchen|grain/)) {
    return {
      category: "School meals",
      priority: "High priority",
      level: "High",
      summary: "Essential midday meal service is affected.",
      reasons: [
        {
          title: "Essential service affected",
          text: "Meals are a daily essential; a gap hits nutrition and attendance.",
        },
        {
          title: "Many students at risk",
          text: "A meal disruption can affect many children at once.",
        },
        {
          title: "Could worsen quickly",
          text: "Restoring supplies and payments can take several days.",
        },
      ],
      steps: [
        [
          "01",
          "Restore the service",
          "Clear pending supplier payments and restart deliveries.",
        ],
        [
          "02",
          "Verify the concern",
          "Contact the school and request current delivery records.",
        ],
        [
          "03",
          "Coordinate support",
          "Assign action to confirm meals resume and report back.",
        ],
      ],
    };
  }
  if (has(/teacher|absent|staff|vacan|substitut/)) {
    return {
      category: "Teacher attendance",
      priority: "High priority",
      level: "High",
      summary: "Teacher absence is disrupting classes.",
      reasons: [
        {
          title: "Learning is disrupted",
          text: "Absent staff means classes are not being held as planned.",
        },
        {
          title: "May be repeated",
          text: "Repeated unexplained absence needs a formal review.",
        },
        {
          title: "Students lose support",
          text: "Children may go unsupervised or be sent home.",
        },
      ],
      steps: [
        [
          "01",
          "Review attendance",
          "Check staff attendance records for the school.",
        ],
        [
          "02",
          "Contact the teacher",
          "Ask for an explanation and expected return date.",
        ],
        [
          "03",
          "Arrange cover",
          "Assign a substitute teacher so classes continue.",
        ],
      ],
    };
  }
  if (
    has(
      /roof|classroom|building|wall|collapse|rain|leak|unsafe|corridor|electri|flood|floor/,
    )
  ) {
    return {
      category: "Classroom / building safety",
      priority: "High priority",
      level: "High",
      summary: "A classroom or building may be unsafe.",
      reasons: [
        {
          title: "Safety needs attention",
          text: "Damage can make learning spaces unsafe for children.",
        },
        {
          title: "Learning is disrupted",
          text: "Classes may have moved out of affected rooms.",
        },
        {
          title: "The situation could worsen",
          text: "Further damage may prolong the disruption.",
        },
      ],
      steps: [
        [
          "01",
          "Make the space safe",
          "Keep students away from affected rooms and check for hazards.",
        ],
        [
          "02",
          "Verify the concern",
          "Contact the school and request current photos and an update.",
        ],
        [
          "03",
          "Coordinate support",
          "Arrange a site inspection and assess the repairs needed.",
        ],
      ],
    };
  }
  if (has(/water|toilet|sani|drink|tap|wash|hygiene/)) {
    return {
      category: "Water & sanitation",
      priority: "Medium priority",
      level: "Medium",
      summary: "Drinking water or sanitation needs attention.",
      reasons: [
        {
          title: "Health at risk",
          text: "Unsafe water or sanitation can affect children's health.",
        },
        {
          title: "Daily use affected",
          text: "Students rely on these facilities every day.",
        },
        {
          title: "Needs prompt repair",
          text: "Fixes are usually quick but important.",
        },
      ],
      steps: [
        [
          "01",
          "Check the facility",
          "Confirm the water or sanitation problem on site.",
        ],
        ["02", "Arrange a repair", "Assign the right department to fix it."],
        [
          "03",
          "Confirm it works",
          "Verify clean water or usable toilets are restored.",
        ],
      ],
    };
  }
  if (has(/attendance|record|upload|device|sync|portal|data|software|app/)) {
    return {
      category: "Attendance / records",
      priority: "Medium priority",
      level: "Medium",
      summary: "Attendance or records are not syncing.",
      reasons: [
        {
          title: "Records are delayed",
          text: "Missing uploads delay monitoring and follow-up.",
        },
        {
          title: "Usually a device issue",
          text: "Sync or connectivity problems are common causes.",
        },
        {
          title: "Fixable remotely",
          text: "Most cases can be resolved without a site visit.",
        },
      ],
      steps: [
        ["01", "Check the device", "Confirm the device is online and syncing."],
        ["02", "Clear the backlog", "Resolve the sync or upload queue."],
        ["03", "Verify uploads", "Confirm records appear in the portal again."],
      ],
    };
  }
  return {
    category: "Other",
    priority: "Low priority",
    level: "Low",
    summary: "This concern needs a closer look before it can be prioritised.",
    reasons: [
      {
        title: "Needs review",
        text: "The concern does not clearly match a priority category yet.",
      },
      {
        title: "Details may be missing",
        text: "More information about who is affected will help.",
      },
    ],
    steps: [
      ["01", "Gather details", "Confirm what happened, where and since when."],
      ["02", "Verify the concern", "Contact the school for more information."],
      [
        "03",
        "Decide next steps",
        "Assign an officer once the facts are clear.",
      ],
    ],
  };
}

function Reason({ title, text }) {
  return (
    <div className="reason">
      <b>{title}</b>
      <span>{text}</span>
    </div>
  );
}

export function AiResult({ go, concern, onConfirmPriority }) {
  const a = analyzeConcern(concern);
  const [chosenPriority, setChosenPriority] = useState(a.priority);

  useEffect(() => {
    setChosenPriority(a.priority);
  }, [a.priority, concern]);

  const normalizedLevel = chosenPriority.toLowerCase().includes("high")
    ? "High"
    : chosenPriority.toLowerCase().includes("medium")
      ? "Medium"
      : "Low";

  return (
    <section className="ai-result">
      <button className="back-link" onClick={() => go("ai-input")}>
        <ArrowLeft size={15} /> Edit concern
      </button>
      <div className="page-heading">
        <div>
          <p className="crumb">OPERATIONS / CHECK PRIORITY</p>
          <h1>A clear priority. A considered response.</h1>
          <p>
            Review the suggested priority and next steps before making your
            decision.
          </p>
        </div>
      </div>
      <div className="assessment">
        <div>
          <article className="assessment-card">
            <div className="card-label">
              <b>01 / YOUR CONCERN</b>
              <span>AI ASSESSMENT</span>
            </div>
            <h2>{concern}</h2>
            <p>{a.category}</p>
          </article>
          <article className="why-card">
            <p className="step-label">02 / WHY THIS PRIORITY</p>
            {a.reasons.map((r) => (
              <Reason key={r.title} title={r.title} text={r.text} />
            ))}
          </article>
        </div>
        <article className="priority-card">
          <p>AI-SUGGESTED PRIORITY</p>
          <h2>{a.priority}</h2>
          <span>{a.summary}</span>
          <hr />
          <p>RECOMMENDED NEXT STEPS</p>
          {a.steps.map((x) => (
            <div className="next" key={x[0]}>
              <b>{x[0]}</b>
              <div>
                <strong>{x[1]}</strong>
                <span>{x[2]}</span>
              </div>
            </div>
          ))}
        </article>
      </div>
      <div className="decision-bar">
        <div>
          <h3>AI assists. You decide.</h3>
          <p>
            This is a suggestion, not a final decision.
            <br />
            Review the situation and adjust the priority if needed.
          </p>
        </div>
        <label>
          FINAL PRIORITY
          <select
            value={chosenPriority}
            onChange={(e) => setChosenPriority(e.target.value)}
          >
            <option>High priority</option>
            <option>Medium priority</option>
            <option>Low priority</option>
          </select>
        </label>
        <div>
          <Button onClick={() => onConfirmPriority(normalizedLevel)}>
            Confirm priority <ArrowRight size={18} />
          </Button>
          <button className="text-btn" onClick={() => go("ai-input")}>
            Check another concern
          </button>
        </div>
      </div>
    </section>
  );
}