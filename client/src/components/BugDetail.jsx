import { useEffect, useState } from "react";
import { api } from "../api";
import { when, initials } from "../utils";
import { SeverityTag, StatusPill, Sla } from "./Badges";

// Which button moves a bug forward, and who is allowed to press it.
// The server checks the same rules; this only hides buttons that would be refused.
const ACTIONS = {
  Assigned: [{ to: "In Progress", label: "Start work", who: "assignee" }],
  "In Progress": [{ to: "Resolved", label: "Mark resolved", who: "assignee" }],
  Resolved: [
    { to: "Closed", label: "Close bug", who: "reporter" },
    { to: "Reopened", label: "Reopen bug", who: "reporter", secondary: true },
  ],
  Reopened: [{ to: "In Progress", label: "Start work", who: "assignee" }],
};

function waitingText(bug) {
  const dev = bug.assignedTo?.name || "the assignee";
  switch (bug.status) {
    case "Open": return "Assign a developer to get this moving.";
    case "Assigned":
    case "Reopened": return `Waiting for ${dev} to start work.`;
    case "In Progress": return `${dev} is working on this.`;
    case "Resolved": return `Waiting for ${bug.reportedBy?.name} to verify the fix.`;
    default: return "This bug is closed.";
  }
}

export default function BugDetail({ id, user, onBack }) {
  const [bug, setBug] = useState(null);
  const [devs, setDevs] = useState([]);
  const [resolution, setResolution] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/bugs/${id}`).then(setBug).catch((e) => setError(e.message));
    api("/bugs/developers").then(setDevs).catch(() => {});
  }, [id]);

  const run = async (path, method, body) => {
    setError("");
    setBusy(true);
    try {
      setBug(await api(`/bugs/${id}${path}`, { method, body }));
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (to) => {
    if (await run("/status", "PATCH", { status: to, resolution })) setResolution("");
  };

  const addComment = async (e) => {
    e.preventDefault();
    if (await run("/comments", "POST", { text: comment })) setComment("");
  };

  if (!bug) {
    return (
      <>
        <button className="back" onClick={onBack}>Back to all bugs</button>
        {error ? <div className="alert" role="alert">{error}</div> : <p className="hint">Loading bug...</p>}
      </>
    );
  }

  const isAssignee = bug.assignedTo?._id === user.id;
  const isReporter = bug.reportedBy?._id === user.id;
  const allowed = (ACTIONS[bug.status] || []).filter((a) => (a.who === "assignee" ? isAssignee : isReporter));
  const canResolve = bug.status === "In Progress" && isAssignee;

  return (
    <>
      <button className="back" onClick={onBack}>Back to all bugs</button>
      {error && <div className="alert" role="alert">{error}</div>}

      <div className="detail">
        <div>
          <h1>{bug.title}</h1>
          <div className="chips">
            <StatusPill status={bug.status} />
            <SeverityTag severity={bug.severity} />
            <span className="hint">Priority {bug.priority}</span>
          </div>
          <p className="body-text">{bug.description}</p>

          {bug.resolution && (
            <div className="resolution">
              <h3>Resolution</h3>
              <p>{bug.resolution}</p>
            </div>
          )}

          <section className="comments">
            <h2>Comments ({bug.comments.length})</h2>
            {bug.comments.length === 0 && (
              <p className="hint">No comments yet. Add context, steps you tried, or questions for the team.</p>
            )}
            {bug.comments.map((c) => (
              <div key={c._id} className="comment">
                <span className="avatar" aria-hidden="true">{initials(c.author?.name)}</span>
                <div>
                  <div className="comment-head">
                    <b>{c.author?.name}</b>
                    <time dateTime={c.createdAt}>{when(c.createdAt)}</time>
                  </div>
                  <p>{c.text}</p>
                </div>
              </div>
            ))}
            <form className="comment-form" onSubmit={addComment}>
              <label className="visually-hidden" htmlFor="comment">Add a comment</label>
              <textarea
                id="comment"
                className="textarea"
                rows="3"
                placeholder="Write a comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <button className="btn btn-secondary" disabled={busy || !comment.trim()}>Post comment</button>
            </form>
          </section>
        </div>

        <aside className="panel">
          <section>
            <h3>Fix-by time</h3>
            <Sla bug={bug} />
            <p className="hint" style={{ marginTop: 8 }}>Due {when(bug.dueAt)}</p>
          </section>

          <section>
            <h3>Details</h3>
            <dl className="facts">
              <dt>Reported by</dt>
              <dd>{bug.reportedBy?.name}</dd>
              <dt>Reported on</dt>
              <dd>{when(bug.createdAt)}</dd>
              <dt>Assigned to</dt>
              <dd>{bug.assignedTo?.name || "Nobody yet"}</dd>
            </dl>
          </section>

          {bug.status !== "Closed" && (
            <section>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="assignee">Assign developer</label>
                <select
                  id="assignee"
                  className="select"
                  value={bug.assignedTo?._id || ""}
                  disabled={busy}
                  onChange={(e) => run("/assign", "PATCH", { assignedTo: e.target.value })}
                >
                  <option value="" disabled>Choose a developer</option>
                  {devs.map((d) => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </select>
                {devs.length === 0 && <span className="hint">No developers have registered yet.</span>}
              </div>
            </section>
          )}

          <section>
            <h3>Next step</h3>
            {canResolve && (
              <div className="field">
                <label htmlFor="resolution">Resolution details</label>
                <textarea
                  id="resolution"
                  className="textarea"
                  rows="3"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                />
                <span className="hint">Describe what you changed. This is required to mark the bug resolved.</span>
              </div>
            )}
            {allowed.length > 0 ? (
              <div className="actions">
                {allowed.map((a) => (
                  <button
                    key={a.to}
                    className={`btn ${a.secondary ? "btn-secondary" : "btn-primary"}`}
                    disabled={busy || (a.to === "Resolved" && !resolution.trim())}
                    onClick={() => changeStatus(a.to)}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            ) : (
              <p className="waiting">{waitingText(bug)}</p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}