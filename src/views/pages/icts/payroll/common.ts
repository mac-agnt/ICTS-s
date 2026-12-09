/* Helpers shared by Attendance, Payroll validation and Sign-off. Formatting and the
   simulated CSV download only: every change still goes through src/icts/store.ts. */
import { DAY, hrs } from "../../../../icts/model";
import type { PayLine, AttRow, AttState } from "../../../../icts/derive";
import { exportBatch, exportCsv, getDb } from "../../../../icts/store";
import type { Tone } from "../../../../components/ui";

export const cls = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");

/** "11.5 h", or a quiet word when there is nothing to show. */
export const hOr = (mins: number | null | undefined, none = "None") => (mins == null ? none : hrs(mins));

/** How long ago something finished: "45m", "13h", "1d 13h". */
export function age(mins: number) {
  const m = Math.max(0, Math.round(mins));
  if (m < 60) return m + "m";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "h";
  const d = Math.floor(m / DAY);
  const rest = Math.floor((m - d * DAY) / 60);
  return d + "d" + (rest ? " " + rest + "h" : "");
}

export const ATT_LABEL: Record<AttState, string> = {
  upcoming: "Upcoming",
  "on-shift": "On shift",
  open: "Not staffed",
  matched: "Matched",
  awaiting: "Awaiting data",
  exception: "Exception",
  resolved: "Resolved",
};
export const ATT_TONE: Record<AttState, Tone> = {
  upcoming: "neutral",
  "on-shift": "accent",
  open: "warn",
  matched: "ok",
  awaiting: "neutral",
  exception: "bad",
  resolved: "ok",
};

/** The site a pay line mostly belongs to: where the officer worked most shifts. */
export function lineSite(l: PayLine) {
  const n = new Map<string, { row: AttRow; c: number }>();
  l.rows.forEach((r) => {
    const x = n.get(r.site.id);
    if (x) x.c++;
    else n.set(r.site.id, { row: r, c: 1 });
  });
  let best: { row: AttRow; c: number } | null = null;
  n.forEach((x) => {
    if (!best || x.c > best.c || (x.c === best.c && x.row.site.code < best.row.site.code)) best = x;
  });
  return (best as { row: AttRow; c: number } | null)?.row.site ?? l.rows[0]?.site ?? null;
}
export const lineSites = (l: PayLine) => Array.from(new Set(l.rows.map((r) => r.site.code))).sort();

/** Save a text file on this computer. Nothing leaves the browser. */
export function downloadText(name: string, text: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Simulated export: records the export in the audit trail and saves the approved lines as CSV. */
export function exportApprovedCsv() {
  exportBatch();
  const db = getDb();
  downloadText(db.batch.id + "_approved_lines_SIMULATED.csv", exportCsv(db));
}
