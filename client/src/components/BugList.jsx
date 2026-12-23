import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { STATUSES, isDone } from "../utils";
import { SeverityTag, StatusPill, Sla } from "./Badges";

export default function BugList({ user, onOpen, onNew }) {
  const [bugs, setBugs] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("All");
  const [mine, setMine] = useState(false);

  useEffect(() => {
    api("/bugs").then(setBugs).catch((e) => setError(e.message));
  }, []);

  const scoped = useMemo(
    () =>
      (bugs || []).filter(
        (b) => !mine || b.assignedTo?._id === user.id || b.reportedBy?._id === user.id
      ),
    [bugs, mine, user.id]
  );

  const counts = useMemo(() => {
    const c = { All: scoped.length };
    STATUSES.forEach((s) => (c[s] = 0));
    scoped.forEach((b) => (c[b.status] += 1));
    return c;
  }, [scoped]);

  // Open work first, soonest fix-by time at the top; finished bugs go last.
  const shown = useMemo(
    () =>
      scoped
        .filter((b) => tab === "All" || b.status === tab)
        .sort((a, b) => Number(isDone(a)) - Number(isDone(b)) || new Date(a.dueAt) - new Date(b.dueAt)),
    [scoped, tab]
  );

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Bugs</h1>
          <p>Open work is sorted by what is due first.</p>
        </div>
        <button className="btn btn-primary" onClick={onNew}>Report bug</button>
      </header>

      {error && <div className="alert" role="alert">{error}</div>}

      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Filter by status">
          {["All", ...STATUSES].map((s) => (
            <button key={s} className="tab" aria-pressed={tab === s} onClick={() => setTab(s)}>
              {s}
              <span className="count">{counts[s]}</span>
            </button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />
          Only my bugs
        </label>
      </div>

      {bugs === null && !error && <p className="hint pad">Loading bugs...</p>}

      {bugs !== null && shown.length === 0 && (
        <div className="empty">
          {bugs.length === 0 ? (
            <>
              <h3>No bugs yet</h3>
              <p>Report the first one to start tracking it.</p>
              <button className="btn btn-primary" onClick={onNew}>Report bug</button>
            </>
          ) : (
            <>
              <h3>No bugs in this view</h3>
              <p>Pick another status, or turn off the "Only my bugs" filter.</p>
            </>
          )}
        </div>
      )}

      {shown.length > 0 && (
        <ul className="list">
          {shown.map((b) => (
            <li key={b._id}>
              <button className="row" data-sev={b.severity} onClick={() => onOpen(b._id)}>
                <span className="band" aria-hidden="true" />
                <span className="row-main">
                  <span className="row-title">{b.title}</span>
                  <span className="row-meta">
                    <SeverityTag severity={b.severity} />
                    <span>Priority {b.priority}</span>
                    <span>Reported by {b.reportedBy?.name}</span>
                    <span>{b.assignedTo ? `Assigned to ${b.assignedTo.name}` : "Not assigned"}</span>
                  </span>
                </span>
                <span className="row-side">
                  <StatusPill status={b.status} />
                  <Sla bug={b} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}