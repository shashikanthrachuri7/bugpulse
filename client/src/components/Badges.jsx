import { slaInfo } from "../utils";

export function Pulse() {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" width="26" height="26">
      <path d="M2 15h6l3-9 5 17 3-8h7" stroke="#6CC9C0" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const SeverityTag = ({ severity }) => (
  <span className="sev" data-sev={severity}>{severity}</span>
);

export const StatusPill = ({ status }) => (
  <span className="pill" data-status={status}>{status}</span>
);

export function Sla({ bug }) {
  const s = slaInfo(bug);
  return (
    <div className="sla" data-tone={s.tone}>
      <div className="sla-track">
        <div className="sla-fill" style={{ width: `${s.pct}%` }} />
      </div>
      <span className="sla-text">{s.label}</span>
    </div>
  );
}