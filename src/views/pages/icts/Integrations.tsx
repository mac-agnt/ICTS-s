/* Integrations: the five systems the platform reads from. Every connection here is simulated:
   the demo reads export files it generates itself and writes nothing back to any system. */
import "../../../styles/icts-bi.css";
import { useState, type CSSProperties } from "react";
import { Btn, Card, Chip, Empty, PageHead, SectionHead } from "../../../components/ui";
import { getDb, runImport, useIcts, useRole } from "../../../icts/store";
import { exceptions } from "../../../icts/derive";
import { goTo } from "../../../icts/nav";
import { INTEGRATIONS, stamp, type Db, type ImportRun, type Integration, type IntegrationId, type Module } from "../../../icts/model";
import { AgentLine, Fact, SimBadge } from "./shared";

const PAGE_OF: Partial<Record<Module, string>> = {
  Rostering: "Rostering", Attendance: "Attendance", Payroll: "Payroll", Sites: "Sites", Personnel: "Personnel", HR: "HR", Training: "Training",
};
const ACTION: Record<IntegrationId, string> = {
  idcard: "Import ID card records",
  excel: "Upload site timesheets",
  planet: "Import Planet export",
  articulate: "Import completions",
  m365: "Refresh documents",
};

type Outcome = { run: ImportRun | null; open?: number; before?: number; at: number; head?: boolean };

const lastRun = (db: Db, id: IntegrationId) => db.imports.filter((r) => r.source === id).sort((a, b) => b.at - a.at)[0] || null;
const readTo = (db: Db, id: IntegrationId) => (id === "idcard" ? db.clockCutoff : id === "excel" ? db.timesheetCutoff : id === "planet" ? db.planetCutoff : null);
/** Why an import button is off, if it is. */
const blocked = (db: Db, id: IntegrationId) =>
  id === "excel" && db.timesheetCutoff >= db.clockCutoff
    ? "Timesheets are read to the same point as the ID card records. Import ID card records first, then upload the next workbook."
    : id === "planet" && db.planetCutoff >= db.clockCutoff
      ? "Planet records are read to the same point as the ID card records. Import ID card records first."
      : null;

export default function Integrations() {
  const db = useIcts();
  const role = useRole();
  const [out, setOut] = useState<Partial<Record<IntegrationId, Outcome>>>({});
  const unresolved = db.unmatched.filter((u) => !u.resolved);
  const history = db.imports.slice().sort((a, b) => b.at - a.at);
  const open = exceptions(db).length;

  const run = (id: IntegrationId, head = false) => {
    const before = exceptions(getDb()).length;
    const r = runImport(id);
    setOut((o) => ({ ...o, [id]: { run: r, before, open: exceptions(getDb()).length, at: Date.now(), head } }));
  };
  const headOut = out.idcard?.head ? out.idcard : undefined;

  return (
    <div className="ui-page">
      <PageHead
        title="Integrations"
        sub={
          INTEGRATIONS.length + " connections, all simulated. " + db.imports.length + " imports this week, the latest " + (history[0] ? stamp(history[0].at) : "none") + ". " +
          (unresolved.length ? unresolved.length + " unmatched " + (unresolved.length === 1 ? "record" : "records") + " to reconcile." : "No unmatched records.")
        }
        actions={
          <Btn variant="primary" onClick={() => run("idcard", true)}>
            Import ID card records
          </Btn>
        }
      />

      {headOut && (
        <div style={{ marginBottom: 14 }}>
          <OutcomeLine id="idcard" o={headOut} db={db} who={role.person} />
        </div>
      )}

      <div className="ib-note">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 11v5 M12 7.6v.01" />
        </svg>
        <span>
          <b>Planet integration method to be confirmed with ICTS; this demo reads simulated exports only and writes nothing back.</b> The same applies to the ID card system, Microsoft 365, Excel and Articulate 360. No credentials are held and no live connection exists.
        </span>
      </div>

      <SectionHead title="Connections" meta="Each one is read only. The original system stays the record." />
      <div className="ib-stack">
        {INTEGRATIONS.map((it, i) => (
          <IntegrationCard key={it.id} db={db} it={it} i={i} outcome={out[it.id]?.head ? undefined : out[it.id]} onRun={() => run(it.id)} roleName={role.person} />
        ))}
      </div>

      <SectionHead title="Unmatched records" meta={unresolved.length ? unresolved.length + " to reconcile in Attendance" : "All reconciled"} />
      <Card pad={false}>
        {db.unmatched.length ? (
          <div className="ui-table" style={{ "--cols": "minmax(0,1.1fr) minmax(0,2fr) 130px auto" } as CSSProperties}>
            {db.unmatched
              .slice()
              .sort((a, b) => Number(!!a.resolved) - Number(!!b.resolved) || b.at - a.at)
              .map((u, i) => (
                <div key={u.id} className="ui-tr" style={{ "--i": i, minHeight: 64, opacity: u.resolved ? 0.62 : 1 } as CSSProperties}>
                  <span className="ui-td">
                    <b style={{ fontWeight: 500, color: "var(--ink)" }}>{u.text}</b>
                    <div style={{ fontSize: 12, color: "var(--faint)" }}>{INTEGRATIONS.find((x) => x.id === u.source)?.name} · {stamp(u.at)}</div>
                  </span>
                  <span className="ui-td" style={{ whiteSpace: "normal", fontSize: 12.5, color: "var(--dim)" }}>
                    {u.resolved ? "Reconciled by " + u.resolved.by + ": " + u.resolved.note : u.detail}
                  </span>
                  <span className="ui-td">{u.resolved ? <Chip tone="ok" dot>Reconciled</Chip> : <Chip tone="warn" dot>To reconcile</Chip>}</span>
                  <span className="ui-td is-end">
                    {!u.resolved && (
                      <Btn size="sm" variant="primary" onClick={() => goTo("Attendance", { unmatchedId: u.id, view: "unmatched" })}>
                        Reconcile in Attendance
                      </Btn>
                    )}
                  </span>
                </div>
              ))}
          </div>
        ) : (
          <Empty title="No unmatched records" sub="Every imported record matched an officer, a shift or a course." />
        )}
      </Card>

      <SectionHead title="Import history" meta={history.length + " runs, newest first. Attendance exceptions open now: " + open} />
      <Card pad={false}>
        <div className="ui-table" style={{ "--cols": "130px minmax(0,2fr) 120px 70px 70px 80px 76px minmax(0,1fr)" } as CSSProperties}>
          <div className="ui-tr is-head">
            <span className="ui-td">Source</span>
            <span className="ui-td">File</span>
            <span className="ui-td">When</span>
            <span className="ui-td is-num">Records</span>
            <span className="ui-td is-num">Matched</span>
            <span className="ui-td is-num">Duplicates</span>
            <span className="ui-td is-num">Unmatched</span>
            <span className="ui-td">By</span>
          </div>
          {history.map((r, i) => (
            <div key={r.id} className="ui-tr" style={{ "--i": Math.min(i, 12) } as CSSProperties} title={r.note || undefined}>
              <span className="ui-td">{INTEGRATIONS.find((x) => x.id === r.source)?.name}</span>
              <span className="ui-td" style={{ color: "var(--dim)" }}>{r.file}</span>
              <span className="ui-td">{stamp(r.at)}</span>
              <span className="ui-td is-num">{r.records || "-"}</span>
              <span className="ui-td is-num">{r.records ? r.matched : "-"}</span>
              <span className="ui-td is-num">{r.records ? r.duplicates : "-"}</span>
              <span className="ui-td is-num">
                {r.unmatched ? (
                  <button type="button" className="ib-link" onClick={() => goTo("Attendance", { view: "unmatched" })}>
                    {r.unmatched}
                  </button>
                ) : r.records ? 0 : "-"}
              </span>
              <span className="ui-td">{r.by}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function IntegrationCard({ db, it, i, outcome, onRun, roleName }: { db: Db; it: Integration; i: number; outcome?: Outcome; onRun: () => void; roleName: string }) {
  const last = lastRun(db, it.id);
  const to = readTo(db, it.id);
  const why = blocked(db, it.id);
  const runs = db.imports.filter((r) => r.source === it.id);
  const total = runs.reduce((t, r) => t + r.records, 0);
  return (
    <Card style={{ "--i": i } as CSSProperties}>
      <div className="ib-int">
        <div>
          <div className="ib-int-name">
            <h3>{it.name}</h3>
            <SimBadge />
          </div>
          <p className="ib-int-purpose">{it.purpose}.</p>
          <div className="ib-int-feeds">
            {it.feeds.map((m) =>
              PAGE_OF[m] ? (
                <button key={m} type="button" className="ib-feed" onClick={() => goTo(PAGE_OF[m]!)} title={"Open " + m}>
                  Feeds {m}
                </button>
              ) : null,
            )}
          </div>
        </div>
        <div>
          <span className="ib-int-k">What it holds</span>
          <p className="ib-int-holds">{it.holds}</p>
          <div className="ib-facts" style={{ marginTop: 12 }}>
            <Fact k="Owner">{it.owner}</Fact>
            <Fact k="Mode">{it.mode}</Fact>
            {to != null && <Fact k="Read to">{stamp(to)}</Fact>}
          </div>
        </div>
        <div className="ib-int-side">
          <div className="ib-facts">
            <Fact k="Last run">{last ? stamp(last.at) : "Not yet run"}</Fact>
            <Fact k="By">{last ? last.by : "None"}</Fact>
            <Fact k="Records">{last && last.records ? last.records + " in the last run" : total ? total + " this week" : "Not itemised"}</Fact>
          </div>
          <Btn size="sm" disabled={!!why} onClick={onRun} title={why || undefined}>
            {ACTION[it.id]}
          </Btn>
          {why && <span className="ib-int-why">{why}</span>}
        </div>
      </div>
      {outcome && <OutcomeLine id={it.id} o={outcome} db={db} who={roleName} />}
    </Card>
  );
}

function OutcomeLine({ id, o, db, who }: { id: IntegrationId; o: Outcome; db: Db; who: string }) {
  const r = o.run;
  if (!r)
    return (
      <div className="ib-result" key={o.at} role="status">
        <span>Nothing new to read. This source is already up to date.</span>
      </div>
    );
  if (id === "idcard") {
    const added = Math.max(0, (o.open ?? 0) - (o.before ?? 0));
    return (
      <div key={o.at} style={{ marginTop: 12 }}>
        <div className="ib-result" role="status" style={{ marginTop: 0 }}>
          <SimBadge />
          <span>
            <b>{r.matched}</b> clocks matched, <b>{r.duplicates}</b> duplicates skipped, <b>{r.unmatched}</b> unmatched. Read to {stamp(r.at)} from {r.file}.
          </span>
          {r.unmatched > 0 && (
            <button type="button" className="ib-link" onClick={() => goTo("Attendance", { view: "unmatched" })}>
              Review unmatched in Attendance
            </button>
          )}
        </div>
        <div style={{ marginTop: 10 }}>
          <AgentLine
            agent="Attendance Reconciliation Agent"
            state="complete"
            action={
              <Btn size="sm" variant="primary" onClick={() => goTo("Attendance")}>
                Open Attendance
              </Btn>
            }
          >
            Attendance now reads to {stamp(db.clockCutoff)}. {added ? added + " new " + (added === 1 ? "exception" : "exceptions") + " for review, " : "No new exceptions, "}
            {o.open} open in total. Imported by {who}; original swipes are kept as they arrived.
          </AgentLine>
        </div>
      </div>
    );
  }
  return (
    <div className="ib-result" key={o.at} role="status">
      <SimBadge />
      <span>
        Read <b>{r.records}</b> records from {r.file}: {r.matched} matched, {r.duplicates} duplicates skipped, {r.unmatched} unmatched.
        {id === "planet" ? " Nothing was written back to Planet." : id === "m365" ? " Run logged; no messages were sent." : ""}
      </span>
      {id === "excel" || id === "planet" ? (
        <button type="button" className="ib-link" onClick={() => goTo("Payroll")}>
          Open Payroll validation
        </button>
      ) : id === "articulate" ? (
        <button type="button" className="ib-link" onClick={() => goTo("Training")}>
          Open Training
        </button>
      ) : null}
    </div>
  );
}
