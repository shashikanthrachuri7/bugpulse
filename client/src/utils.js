export const DUE_DAYS = { Critical: 1, High: 3, Medium: 7, Low: 14 };
export const STATUSES = ["Open", "Assigned", "In Progress", "Resolved", "Reopened", "Closed"];

export const isDone = (bug) => ["Resolved", "Closed"].includes(bug.status);

const span = (ms) => {
  const hours = Math.floor(ms / 36e5);
  const days = Math.floor(hours / 24);
  if (days >= 1) return `${days}d ${hours % 24}h`;
  if (hours >= 1) return `${hours}h`;
  return `${Math.max(1, Math.floor(ms / 6e4))}m`;
};

// How far through its fix-by window a bug is, plus a label and a colour tone.
export function slaInfo(bug, now = Date.now()) {
  if (isDone(bug)) return { pct: 100, tone: "done", label: bug.status };
  const created = new Date(bug.createdAt).getTime();
  const due = new Date(bug.dueAt).getTime();
  const left = due - now;
  if (left < 0) return { pct: 100, tone: "late", label: `Overdue by ${span(-left)}` };
  const pct = Math.min(100, Math.max(0, ((now - created) / Math.max(due - created, 1)) * 100));
  return { pct, tone: pct >= 75 ? "warn" : "ok", label: `Due in ${span(left)}` };
}

export const when = (date) =>
  new Date(date).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

export const initials = (name = "?") =>
  name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();