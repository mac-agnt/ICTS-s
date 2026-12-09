import type { CSSProperties, ReactNode } from "react";
import { Card } from "../../../components/ui";
import { useIcts } from "../../../icts/store";
import { coverage, exceptions, payrollSummary, shiftLabel, siteOf, trainingSummary } from "../../../icts/derive";
import { goTo } from "../../../icts/nav";

/* Home's ICTS widgets. Both read the live store, so a shift assigned in Rostering or an
   exception resolved in Attendance shows here straight away. Each row opens its workspace. */

type Props = { i: number; className: string; actions?: ReactNode };

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const hhmm = (m: number) => {
  const t = ((m % 1440) + 1440) % 1440;
  return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
};

/** Week 50 at a glance: coverage, attendance, payroll and training, one tile each. */
export function OpsWidget({ i, className, actions }: Props) {
  const db = useIcts();
  const cov = coverage(db);
  const ex = exceptions(db).length;
  const pay = payrollSummary(db);
  const tr = trainingSummary(db);
  const tiles: { label: string; value: string; hint: string; open: () => void }[] = [
    { label: "Coverage", value: cov.pct + "%", hint: cov.filled + " of " + cov.required + " shifts", open: () => goTo("Rostering") },
    { label: "Exceptions", value: String(ex), hint: ex === 1 ? "1 to resolve" : ex + " to resolve", open: () => goTo("Attendance") },
    { label: "Payroll ready", value: pay.readiness + "%", hint: pay.ready + " of " + pay.lines + " lines", open: () => goTo("Payroll") },
    { label: "Training", value: tr.completion + "%", hint: tr.flaggedPeople + " officers flagged", open: () => goTo("Training") },
  ];
  return (
    <Card className={className} style={{ "--i": i } as CSSProperties} title="Week 50 at a glance" meta={db.batch.label} actions={actions}>
      <div className="hm-kpis">
        {tiles.map((t, n) => (
          <button key={t.label} type="button" className="hm-kpi" style={{ "--i": n } as CSSProperties} onClick={t.open} aria-label={`${t.label} ${t.value}, ${t.hint}. Open`}>
            <span className="hm-kpi-label">{t.label}</span>
            <span className="hm-kpi-value">{t.value}</span>
            <span className="hm-kpi-hint">{t.hint}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

/** Open shifts this week, soonest first. The one starting in the next day is marked. */
export function OpenShiftsWidget({ i, className, actions }: Props) {
  const db = useIcts();
  const open = coverage(db).open.slice(0, 4);
  const soon = open.filter((s) => s.start - db.now < 24 * 60).length;
  return (
    <Card
      className={className}
      style={{ "--i": i } as CSSProperties}
      title="Open shifts"
      meta={open.length ? open.length + " this week" + (soon ? " · " + soon + " in the next day" : "") : "Every shift is covered"}
      actions={actions}
    >
      {open.map((s) => {
        const site = siteOf(db, s.siteId);
        const urgent = s.start - db.now < 24 * 60;
        return (
          <div
            key={s.id}
            className="hm-visit"
            role="button"
            tabIndex={0}
            style={{ cursor: "pointer" }}
            onClick={() => goTo("Rostering", { shiftId: s.id })}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") goTo("Rostering", { shiftId: s.id });
            }}
          >
            <span className="hm-when">
              <small>{DAYS[s.day]}</small>
              <b>{hhmm(s.start)}</b>
            </span>
            <span className="hm-visit-what">
              <b>{(s.kind === "day" ? "Day shift" : "Night shift") + (site ? " · " + site.code : "")}</b>
              <small>{s.openReason || shiftLabel(db, s)}</small>
            </span>
            <i className="hm-visit-dot" style={{ "--c": urgent ? "var(--warn)" : "var(--accent)" } as CSSProperties} aria-label={urgent ? "Starts within a day" : "Open"} />
          </div>
        );
      })}
    </Card>
  );
}
