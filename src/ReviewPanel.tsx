import type { ReviewIssue, ReviewResult, ReviewTarget } from "./review";

interface ReviewPanelProps {
  result: ReviewResult;
  onGoTo: (target: ReviewTarget) => void;
}

const statLabels: [keyof ReviewResult["summary"], string][] = [
  ["pages", "Pages"],
  ["scenes", "Scenes"],
  ["scenesWithPicture", "Scenes with a picture"],
  ["dialogueLines", "Dialogue lines"],
  ["words", "Words of text"],
  ["characters", "Characters"],
  ["places", "Places"],
  ["beats", "Story beats"],
  ["beatsCovered", "Beats with a scene"],
];

export function ReviewPanel({ result, onGoTo }: ReviewPanelProps) {
  const warnings = result.issues.filter((issue) => issue.severity === "warning");
  const notes = result.issues.filter((issue) => issue.severity === "info");

  return (
    <>
      <section className="record-section" aria-labelledby="review-summary-heading">
        <div className="field-heading"><h2 id="review-summary-heading">Summary</h2></div>
        <dl className="review-stats">
          {statLabels.map(([key, label]) => (
            <div key={key} className="review-stat"><dt>{label}</dt><dd>{result.summary[key]}</dd></div>
          ))}
        </dl>
        <p className="field-help">Characters: {result.summary.characterNames.length ? result.summary.characterNames.join(", ") : "none yet"}</p>
      </section>

      <section className="record-section" aria-labelledby="review-warnings-heading">
        <div className="field-heading"><h2 id="review-warnings-heading">Needs attention ({warnings.length})</h2></div>
        {warnings.length === 0 ? <p className="empty-dialogue">Nothing needs attention right now.</p> : <IssueList issues={warnings} onGoTo={onGoTo} />}
      </section>

      <section className="record-section" aria-labelledby="review-notes-heading">
        <div className="field-heading"><h2 id="review-notes-heading">Worth a look ({notes.length})</h2></div>
        {notes.length === 0 ? <p className="empty-dialogue">No suggestions.</p> : <IssueList issues={notes} onGoTo={onGoTo} />}
        <p className="field-help">These checks only point things out. They never change your story.</p>
      </section>
    </>
  );
}

function IssueList({ issues, onGoTo }: { issues: ReviewIssue[]; onGoTo: (target: ReviewTarget) => void }) {
  return (
    <ul className="review-list">
      {issues.map((issue) => (
        <li key={issue.id} className="review-item">
          <span className="review-area">{issue.area}</span>
          <span className="review-message">{issue.message}</span>
          <button className="quiet-button" type="button" onClick={() => onGoTo(issue.target)}>Go to {issue.area.toLowerCase()}</button>
        </li>
      ))}
    </ul>
  );
}
