import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "../components/CommonUI";

export function AiSorting({ go, setConcern }) {
  const [text, setText] = useState(
    "Rain is entering two classrooms and lessons have moved into the corridor.",
  );
  return (
    <section className="ai-page">
      <div className="page-heading">
        <div>
          <p className="crumb">OPERATIONS / NEW CONCERN</p>
          <h1>
            Every concern deserves
            <br />
            to be heard.
          </h1>
          <p>
            A safe classroom. Clean drinking water.
            <br />
            The everyday things that make learning possible.
          </p>
        </div>
        <div className="classroom-art">
          <img src="/school.png" alt="Safer schools start here" />
        </div>
      </div>
      <div className="ai-entry">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) setConcern(text.trim());
            go("ai-result");
          }}
        >
          <p className="step-label">01 / CAPTURE THE CONCERN</p>
          <textarea value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit">
            Check priority <ArrowRight size={18} />
          </Button>
        </form>
        <aside>
          <p className="step-label">BUILD A CLEARER PICTURE</p>
          {[
            [
              "01",
              "What is at risk?",
              "Safety, learning or an essential service.",
            ],
            [
              "02",
              "Who is affected?",
              "Children, classes and staff needing support.",
            ],
            [
              "03",
              "How soon is help needed?",
              "When it started and what is changing.",
            ],
          ].map((a) => (
            <div className="guide" key={a[0]}>
              <b>{a[0]}</b>
              <div>
                <h3>{a[1]}</h3>
                <p>{a[2]}</p>
              </div>
            </div>
          ))}
          <blockquote>
            <small>AI ASSISTS. YOU DECIDE.</small>AI suggests a priority.
            <br />
            You make the final decision.
          </blockquote>
        </aside>
      </div>
    </section>
  );
}