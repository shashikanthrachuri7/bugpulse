import { useState } from "react";
import { api } from "../api";
import { DUE_DAYS } from "../utils";

const SEVERITIES = ["Low", "Medium", "High", "Critical"];
const PRIORITIES = ["P1", "P2", "P3", "P4"];

export default function NewBug({ onDone }) {
  const [form, setForm] = useState({ title: "", description: "", severity: "Medium", priority: "P3" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const days = DUE_DAYS[form.severity];

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.title.trim() || !form.description.trim()) {
      setError("Add a title and a description before reporting the bug.");
      return;
    }
    setBusy(true);
    try {
      await api("/bugs", { method: "POST", body: form });
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Report bug</h1>
          <p>Clear steps to reproduce get bugs fixed faster.</p>
        </div>
      </header>

      <form className="sheet" onSubmit={submit} noValidate>
        {error && <div className="alert" role="alert">{error}</div>}

        <div className="field">
          <label htmlFor="title">Title</label>
          <input
            id="title"
            className="input"
            maxLength={120}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <span className="hint">Describe the problem in one line. {120 - form.title.length} characters left.</span>
        </div>

        <div className="field">
          <label htmlFor="description">What happened, and how can we reproduce it?</label>
          <textarea
            id="description"
            className="textarea"
            rows="5"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="field">
          <span className="label" id="sev-label">Severity</span>
          <div className="seg" role="group" aria-labelledby="sev-label">
            {SEVERITIES.map((s) => (
              <button
                type="button"
                key={s}
                data-sev={s}
                aria-pressed={form.severity === s}
                onClick={() => setForm({ ...form, severity: s })}
              >
                <span className="dot" aria-hidden="true" />
                {s}
              </button>
            ))}
          </div>
          <span className="hint">
            {form.severity} bugs are due {days === 1 ? "within 1 day" : `within ${days} days`} of being reported.
          </span>
        </div>

        <div className="field">
          <span className="label" id="pri-label">Priority</span>
          <div className="seg" role="group" aria-labelledby="pri-label">
            {PRIORITIES.map((p) => (
              <button
                type="button"
                key={p}
                aria-pressed={form.priority === p}
                onClick={() => setForm({ ...form, priority: p })}
              >
                {p}
              </button>
            ))}
          </div>
          <span className="hint">P1 is the most urgent and P4 the least.</span>
        </div>

        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy}>{busy ? "Reporting..." : "Report bug"}</button>
          <button type="button" className="btn btn-secondary" onClick={onDone}>Cancel</button>
        </div>
      </form>
    </>
  );
}