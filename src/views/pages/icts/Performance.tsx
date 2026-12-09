/* Performance: the business intelligence view for directors. Every live figure is computed
   from the same records the workspaces use; every chart drills into the workspace that owns it.
   The 12-week trends are generated illustrative history and say so. */
import "../../../styles/icts-bi.css";
import { useMemo, type CSSProperties } from "react";
import { Btn, Card, PageHead, SectionHead, Stat } from "../../../components/ui";
import { useIcts, useRole } from "../../../icts/store";
import {
  attendance, coverage, exceptions, history, openCases, overdueCases, payrollSummary, trainingRows, trainingSummary, weekHours, rosterChecks, shiftLabel,
  type LineStatus, type QualState,
} from "../../../icts/derive";
import { goTo } from "../../../icts/nav";
import { ISSUE_TEXT, STAGES, WEEK_LABEL, eur0, stamp, type Db, type Division, type IssueKind, type Shift } from "../../../icts/model";
import { AgentLine } from "./shared";
import { BarList, Columns, Line, StackList, type Tone } from "./bi/charts";

const STATUS: { s: LineStatus; tone: Tone }[] = [
  { s: "Exception", tone: "bad" },
  { s: "Held", tone: "warn" },
  { s: "Awaiting data", tone: "neutral" },
  { s: "Verified", tone: "accent" },
  { s: "Submitted", tone: "accent" },
  { s: "Approved", tone: "ok" },
];
const QSTATE: { s: QualState; label: string; tone: Tone }[] = [
  { s: "valid", label: "Valid", tone: "ok" },
  { s: "expiring", label: "Expiring", tone: "warn" },
  { s: "expired", label: "Lapsed", tone: "bad" },
  { s: "missing", label: "Missing", tone: "neutral" },
];

function divisionFigures(db: Db, d: Division) {
  const siteIds = new Set(db.sites.filter((s) => s.division === d).map((s) => s.id));
  const shifts = db.shifts.filter((s) => siteIds.has(s.siteId));
  const rostered = shifts.filter((s) => s.personId).reduce((t, s) => t + s.end - s.start, 0) / 60;
  const open = shifts.filter((s) => !s.personId && s.end > db.now).length;
  const rows = attendance(db).filter((r) => siteIds.has(r.shift.siteId));
  const recorded = rows.reduce((t, r) => t + (r.recordedMins || 0), 0) / 60;
  const overtime = rows.reduce((t, r) => t + (r.recordedMins != null && r.recordedMins > r.scheduledMins + 30 ? r.recordedMins - r.scheduledMins : 0), 0) / 60;
  const people = db.people.filter((p) => p.division === d);
  const over = people.filter((p) => weekHours(db, p.id) > db.settings.maxWeeklyHours).length;
  return { d, rostered, open, recorded, overtime, officers: people.length, over, sites: siteIds.size };
}

const shiftLabelSafe = (db: Db, s?: Shift | null) => (s ? shiftLabel(db, s) : "");
const n1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString("en-IE");

export default function Performance() {
  const db = useIcts();
  const role = useRole();
  const cov = coverage(db);
  const exc = exceptions(db);
  const ps = payrollSummary(db);
  const ts = trainingSummary(db);
  const tr = trainingRows(db);
  const oc = openCases(db);
  const od = overdueCases(db);
  const hist = useMemo(() => history(), []);

  const byKind = useMemo(() => {
    const m = new Map<IssueKind, number>();
    exc.forEach((r) => r.issues.forEach((k) => m.set(k, (m.get(k) || 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [exc]);
  const divs = useMemo(() => (["Corporate", "Aviation"] as Division[]).map((d) => divisionFigures(db, d)), [db]);
  /* Rostered shifts still to come with lapsed or missing evidence (review level only). */
  const review = useMemo(() => {
    const shifts = db.shifts
      .filter((x) => x.personId && x.end > db.now)
      .sort((a, b) => a.start - b.start)
      .filter((s) => rosterChecks(db, s.personId!, s.id, true).some((c) => c.kind === "qual" && c.level === "review"));
    return { shifts, people: new Set(shifts.map((s) => s.personId)).size };
  }, [db]);
  const firstFlag = review.shifts[0] || null;

  /* ── the agent's summary, written from the live records ───────────── */
  const nextOpen = cov.open[0];
  const top = byKind[0];
  const summary =
    "Coverage is " + cov.pct + "% of " + cov.required + " shifts this week" +
    (cov.open.length ? ", with " + cov.open.length + " open " + (cov.open.length === 1 ? "shift" : "shifts") + " still to fill, the first " + shiftLabelSafe(db, nextOpen) + ". " : " and nothing left to fill. ") +
    (exc.length ? exc.length + " attendance " + (exc.length === 1 ? "exception is" : "exceptions are") + " open; the most common is " + ISSUE_TEXT[top[0]].title.toLowerCase() + " (" + top[1] + "). " : "No attendance exceptions are open. ") +
    "Payroll readiness is " + ps.readiness + "%: " + ps.ready + " of " + ps.lines + " lines verified or further, " + ps.exception + " held back by exceptions" + (ps.submitted ? ", " + ps.submitted + " awaiting final approval" : "") + ". " +
    (review.people ? review.people + " rostered " + (review.people === 1 ? "officer flags" : "officers flag") + " for training review across " + review.shifts.length + (review.shifts.length === 1 ? " shift" : " shifts") : "No rostered officer flags for training review") +
    " and " + ts.expiring + " evidence records expire within " + db.settings.expiryWarnDays + " days. " +
    (od.length ? od.length + " HR " + (od.length === 1 ? "case is" : "cases are") + " past due." : "No HR case is past due.");

  const perSite = cov.perSite.slice().sort((a, b) => a.filled / a.required - b.filled / b.required || b.open - a.open);
  const stageMax = ps.lines || 1;

  return (
    <div className="ui-page">
      <PageHead
        title="Performance"
        sub={WEEK_LABEL + ". Live figures from the shared records as of " + stamp(db.now) + ". Trends further down are illustrative history."}
        actions={<Btn onClick={() => goTo("BusinessCase")}>Open business case</Btn>}
      />

      <div className="ib-kpis">
        {[
          { label: "Shift coverage", value: cov.pct + "%", note: cov.open.length + " open to fill", tone: cov.open.length ? "warn" : "ok", go: () => goTo("Rostering", { filter: "open" }) },
          { label: "Exceptions open", value: String(exc.length), note: ps.exceptionShifts + " shifts behind payroll", tone: exc.length ? "bad" : "ok", go: () => goTo("Attendance", { filter: "exceptions" }) },
          { label: "Payroll readiness", value: ps.readiness + "%", note: ps.ready + " of " + ps.lines + " lines", tone: "accent", go: () => goTo("Payroll") },
          { label: "Training flags", value: String(review.people), note: review.shifts.length + " rostered shifts, " + ts.expiring + " expiring", tone: review.people ? "warn" : "ok", go: () => goTo("Training", { state: "issues" }) },
          { label: "HR cases past due", value: String(od.length), note: oc.length + " open in total", tone: od.length ? "warn" : "ok", go: () => goTo("HR", { filter: "overdue" }) },
        ].map((k, i) => (
          <button key={k.label} type="button" className="ib-kpi" style={{ "--i": i } as CSSProperties} onClick={k.go}>
            <Stat label={k.label} value={k.value} note={k.note} tone={k.tone as "ok" | "warn" | "bad" | "accent"} />
          </button>
        ))}
      </div>

      <AgentLine
        agent="Executive Intelligence Agent"
        state="complete"
        action={
          <Btn size="sm" variant="primary" onClick={() => goTo(ps.submitted ? "SignOff" : exc.length ? "Attendance" : "Payroll")}>
            {ps.submitted ? "Open sign-off" : exc.length ? "Open exceptions" : "Open payroll"}
          </Btn>
        }
      >
        {summary}
      </AgentLine>

      <div className="ui-grid is-2" style={{ marginTop: 14 }}>
        <Card title="Coverage by site this week" meta="Filled shifts of those required. Lowest first. Select a site to open its roster." style={{ "--i": 0 } as CSSProperties}>
          <BarList
            label="Coverage by site"
            rows={perSite.map((p) => ({
              id: p.site.id,
              label: p.site.code,
              sub: p.open ? p.open + " open to fill" : p.site.sector,
              value: p.filled,
              max: p.required,
              display: p.filled + " of " + p.required,
              tone: p.open ? "warn" : "ok",
              title: "Open " + p.site.code + " in Rostering",
              onClick: () => goTo("Rostering", { siteId: p.site.id }),
            }))}
          />
        </Card>

        <Card title="Attendance exceptions by type" meta={exc.length + " shifts with an open exception. Select a type to review them."} style={{ "--i": 1 } as CSSProperties}>
          {byKind.length ? (
            <BarList
              label="Exceptions by type"
              rows={byKind.map(([k, n]) => ({
                id: k,
                label: ISSUE_TEXT[k].title,
                sub: STAGES[ISSUE_TEXT[k].stage - 1],
                value: n,
                max: byKind[0][1],
                display: n + (n === 1 ? " shift" : " shifts"),
                tone: "bad",
                title: "Open " + ISSUE_TEXT[k].title.toLowerCase() + " in Attendance",
                onClick: () => goTo("Attendance", { issue: k }),
              }))}
            />
          ) : (
            <p className="ib-muted" style={{ margin: 0, fontSize: 13 }}>No exceptions open. Everything imported so far reconciles.</p>
          )}
        </Card>
      </div>

      <Card
        title="Payroll readiness"
        meta={ps.lines + " officer lines in " + db.batch.label + ". A line passes each stage in order; select a stage to see the lines there." + (role.can.viewPay ? " " + eur0(ps.gross) + " verified so far." : " Pay amounts are hidden for your role.")}
        style={{ marginTop: 12, "--i": 2 } as CSSProperties}
      >
        <Columns
          label="Payroll stages"
          max={stageMax}
          cols={STAGES.map((st, i) => ({
            id: st,
            label: st,
            value: ps.stageCounts[i],
            display: ps.stageCounts[i],
            tone: i === STAGES.length - 1 ? "ok" : "accent",
            title: ps.stageCounts[i] + " of " + ps.lines + " lines have passed " + st.toLowerCase(),
            onClick: () => goTo("Payroll", { stage: i + 1 }),
          }))}
        />
        <div className="ib-chips">
          {STATUS.map((x) => {
            const n = x.s === "Exception" ? ps.exception : x.s === "Held" ? ps.held : x.s === "Awaiting data" ? ps.awaiting : x.s === "Verified" ? ps.verified : x.s === "Submitted" ? ps.submitted : ps.approved;
            return (
              <button key={x.s} type="button" className="ib-chipbtn" data-ibt={x.tone} onClick={() => goTo("Payroll", { status: x.s })}>
                <i />
                {x.s}
                <b>{n}</b>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="ui-grid is-2" style={{ marginTop: 12 }}>
        <Card
          title="Training status by qualification"
          meta={ts.completion + "% of required records current. Select a segment to open those officers in the matrix."}
          style={{ "--i": 3 } as CSSProperties}
        >
          <StackList
            label="Training status by qualification"
            rows={db.quals.map((q) => {
              const recs = tr.flatMap((r) => r.quals.filter((x) => x.qual.id === q.id));
              const c = (s: QualState) => recs.filter((x) => x.state === s).length;
              const cur = c("valid") + c("expiring");
              return {
                id: q.id,
                label: q.short,
                sub: recs.length + " officers need it",
                display: recs.length ? Math.round((100 * cur) / recs.length) + "%" : "None",
                segs: QSTATE.map((st) => ({
                  key: st.s,
                  value: c(st.s),
                  tone: st.tone,
                  title: q.name + ": " + c(st.s) + " " + st.label.toLowerCase(),
                  onClick: () => goTo("Training", { qualId: q.id, state: st.s === "valid" ? "all" : st.s }),
                })),
              };
            })}
          />
          <div className="ib-chips">
            {QSTATE.map((st) => (
              <button key={st.s} type="button" className="ib-chipbtn" data-ibt={st.tone} onClick={() => goTo("Training", { state: st.s === "valid" ? "all" : st.s })}>
                <i />
                {st.label}
                <b>{st.s === "valid" ? ts.valid : st.s === "expiring" ? ts.expiring : st.s === "expired" ? ts.expired : ts.missing}</b>
              </button>
            ))}
          </div>
          {firstFlag && (
            <p style={{ margin: "12px 0 0", fontSize: 12.5, color: "var(--dim)" }}>
              First rostered shift flagged for review: {shiftLabelSafe(db, firstFlag)}.{" "}
              <button type="button" className="ib-link" onClick={() => goTo("Rostering", { shiftId: firstFlag.id })}>
                Review roster
              </button>
            </p>
          )}
        </Card>

        <Card title="Hours by division" meta={"Rostered and recorded so far this week. Overtime counts recorded time past the rostered finish by more than 30 minutes."} style={{ "--i": 4 } as CSSProperties}>
          <div className="ib-div">
            {divs.map((d) => (
              <div key={d.d} className="ib-div-card">
                <div className="ib-row" style={{ justifyContent: "space-between" }}>
                  <h4>{d.d}</h4>
                  <button type="button" className="ib-link" style={{ fontSize: 12 }} onClick={() => goTo("Personnel", { division: d.d })}>
                    Open officers
                  </button>
                </div>
                <span style={{ fontSize: 12, color: "var(--faint)" }}>
                  {d.sites} sites, {d.officers} officers
                </span>
                <div className="ib-div-num">
                  <span>
                    <b>{Math.round(d.rostered).toLocaleString("en-IE")}</b>h rostered
                  </span>
                  <span>
                    <b>{Math.round(d.recorded).toLocaleString("en-IE")}</b>h recorded
                  </span>
                  <span>
                    <b>{n1(d.overtime)}</b>h overtime
                  </span>
                </div>
                <BarList
                  label={d.d + " hours"}
                  rows={[
                    { id: "rec", label: "Recorded", value: d.recorded, max: d.rostered, display: Math.round((100 * d.recorded) / (d.rostered || 1)) + "%", tone: "accent" },
                    { id: "ot", label: "Overtime", value: d.overtime, max: Math.max(1, d.recorded * 0.05), display: n1(d.overtime) + " h", tone: d.overtime ? "warn" : "ok" },
                  ]}
                />
                <span style={{ fontSize: 12, color: d.over ? "var(--warn)" : "var(--faint)" }}>
                  {d.over ? d.over + (d.over === 1 ? " officer is" : " officers are") + " rostered above " + db.settings.maxWeeklyHours + " h" : "Nobody rostered above " + db.settings.maxWeeklyHours + " h"}
                  {d.open ? ", " + d.open + " open " + (d.open === 1 ? "shift" : "shifts") : ""}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <SectionHead title="12-week trends" meta="Illustrative history generated for the demo, weeks 39 to 50. Not ICTS figures." />
      <Card pad={false}>
        <div className="ib-trends">
          {[
            { k: "adminHours", label: "HQ admin hours", fmt: (v: number) => v + " h" },
            { k: "discrepancies", label: "Discrepancies found", fmt: (v: number) => String(v) },
            { k: "corrections", label: "Corrections made", fmt: (v: number) => String(v) },
            { k: "verifyHours", label: "Payroll verification hours", fmt: (v: number) => v + " h" },
            { k: "overtimeHours", label: "Overtime hours", fmt: (v: number) => v + " h" },
            { k: "trainingCompletion", label: "Training completion", fmt: (v: number) => v + "%" },
          ].map((t) => {
            const vals = hist.map((h) => h[t.k as keyof (typeof hist)[number]] as number);
            const last = vals[vals.length - 1];
            const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
            return (
              <div key={t.k} className="ib-trend">
                <div className="ib-trend-head">
                  <span>{t.label}</span>
                  <b>{t.fmt(last)}</b>
                </div>
                <small>
                  Week 50. 12-week average {t.fmt(Math.round(avg * 10) / 10)}
                </small>
                <Line values={vals} />
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
