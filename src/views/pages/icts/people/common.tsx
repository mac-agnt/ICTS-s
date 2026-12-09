/* Small pieces shared by Sites, Personnel and HR & cases. */
import type { ReactNode } from "react";
import { Chip, type Tone } from "../../../../components/ui";
import { DAY, DAY_SHORT, type Avail, type Db, type Person } from "../../../../icts/model";
import type { QualState } from "../../../../icts/derive";
import { Ico } from "../../work/Ico";
import "../../../../styles/icts-people.css";

export const QUAL_TONE: Record<QualState, Tone> = { valid: "ok", expiring: "warn", expired: "bad", missing: "bad" };
export const QUAL_LABEL: Record<QualState, string> = { valid: "Current", expiring: "Expiring", expired: "Expired", missing: "Missing" };

/** A small marker that stands where HR-confidential detail would be. */
export function Restricted({ children = "Restricted to HR" }: { children?: ReactNode }) {
  return (
    <span className="ip-restricted">
      <Ico d="lock" size={12} sw={2} />
      {children}
    </span>
  );
}

/** A sub-section inside a drawer: a heading, an optional count and its content. */
export function Block({ title, meta, action, children }: { title: ReactNode; meta?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="ip-block">
      <div className="ip-block-head">
        <h3>{title}</h3>
        {meta != null && <span>{meta}</span>}
        {action && <div className="ip-block-act">{action}</div>}
      </div>
      {children}
    </section>
  );
}

/** "2 h", "3 d": how long ago, from the demo clock. */
export function ago(db: Db, at: number) {
  const m = Math.max(0, db.now - at);
  if (m < 60) return m + " min";
  if (m < DAY) return Math.round(m / 60) + " h";
  return Math.round(m / DAY) + " d";
}
/** "due in 2 d" or "overdue 4 h" */
export function dueText(db: Db, due: number) {
  const m = due - db.now;
  const a = Math.abs(m);
  const t = a < 60 ? a + " min" : a < DAY ? Math.round(a / 60) + " h" : Math.round(a / DAY) + " d";
  return m < 0 ? "overdue " + t : "due in " + t;
}

/** Availability across the demo week, read as one line and a tone. */
export function availSummary(p: Person): { text: string; tone: Tone; short: string } {
  const leave = p.availability.map((a, d) => (a === "leave" ? d : -1)).filter((d) => d >= 0);
  const off = p.availability.map((a, d) => (a === "unavailable" ? d : -1)).filter((d) => d >= 0);
  if (leave.length) {
    const range = DAY_SHORT[leave[0]] + (leave.length > 1 ? " to " + DAY_SHORT[leave[leave.length - 1]] : "");
    return { text: (p.leave?.type || "Leave") + ", " + range, tone: "warn", short: "On leave " + range };
  }
  if (off.length) return { text: "Unavailable " + off.map((d) => DAY_SHORT[d]).join(", "), tone: "neutral", short: "Unavailable " + off.length + (off.length === 1 ? " day" : " days") };
  return { text: "Available all week", tone: "ok", short: "Available" };
}

export const AVAIL_LABEL: Record<Avail, string> = { available: "Available", unavailable: "Unavailable", leave: "Leave" };
