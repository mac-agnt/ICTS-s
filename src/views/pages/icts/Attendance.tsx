/* Attendance: the exception queue on the left, the evidence for the selected shift on
   the right. The Attendance Reconciliation Agent matches ID card clocks, supervisor
   timesheets and Planet records to the roster; a person resolves what it can't. */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import "../../../styles/icts-pay.css";
import { ISSUE_TEXT, dayLabel, hhmm, stamp, type ImportRun } from "../../../icts/model";
import { attendance, exceptions, resolvedRows, type AttRow } from "../../../icts/derive";
import { getDb, resolveUnmatched, runImport, useIcts, useRole } from "../../../icts/store";
import { useFocus } from "../../../icts/nav";
import { usePersist } from "../../../components/usePersist";
import { Btn, Card, Chip, Empty, PageHead, SearchField, Seg } from "../../../components/ui";
import { PersonCell, SimBadge } from "./shared";
import { ATT_LABEL, ATT_TONE, age, cls } from "./payroll/common";
import { Evidence } from "./attendance/Evidence";

type Tab = "open" | "resolved" | "all";
const CAP = 80;

function QueueRow({ r, on, now, i, onPick }: { r: AttRow; on: boolean; now: number; i: number; onPick: () => void }) {
  const s = r.shift;
  const title = r.issues.length ? ISSUE_TEXT[r.issues[0]].title + (r.issues.length > 1 ? " +" + (r.issues.length - 1) : "") : ATT_LABEL[r.state];
  return (
    <button type="button" className={cls("ip-q", on && "is-on")} style={{ "--i": Math.min(i, 14) } as CSSProperties} aria-pressed={on} onClick={onPick}>
      <PersonCell name={r.person ? r.person.name : "Not staffed"} sub={r.site.code + " · " + dayLabel(s.day).slice(0, 3) + " " + s.kind + " " + hhmm(s.start) + " to " + hhmm(s.end)} />
      <span className="ip-q-side">
        <Chip tone={r.state === "exception" ? "bad" : ATT_TONE[r.state]}>{title}</Chip>
        <small>{s.end <= now ? age(now - s.end) + " ago" : "Upcoming"}</small>
      </span>
    </button>
  );
}

function Unmatched() {
  const db = useIcts();
  const role = useRole();
  const [editing, setEditing] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const open = db.unmatched.filter((u) => !u.resolved);
  const done = db.unmatched.filter((u) => u.resolved);
  return (
    <Card title="Unmatched badge records" meta={open.length ? open.length + " to reconcile by hand" : "All reconciled"} actions={<SimBadge>ID card export</SimBadge>}>
      {!db.unmatched.length && <p className="ip-src-note">Every swipe matched an officer and a shift.</p>}
      <ul className="ip-um">
        {open.map((u) => (
          <li key={u.id}>
            <b>{u.text}</b>
            <p>{u.detail}</p>
            <small className="ip-dim">{stamp(u.at)}</small>
            {editing === u.id ? (
              <div className="ip-form is-tight">
                <textarea className="ip-input is-area" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
                <div className="ip-row is-end">
                  <Btn size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Btn>
                  <Btn size="sm" variant="primary" disabled={note.trim().length < 3} onClick={() => { resolveUnmatched(u.id, note.trim()); setEditing(null); }}>
                    Save
                  </Btn>
                </div>
              </div>
            ) : (
              <div className="ip-row is-end">
                <Btn
                  size="sm"
                  disabled={!role.can.resolveAttendance}
                  onClick={() => {
                    setEditing(u.id);
                    setNote(/not mapped/i.test(u.detail) ? "Reader mapped to the site and the record matched to the officer's shift by hand." : "Temporary gate card. Linked to the officer on post after checking the gate log.");
                  }}
                >
                  Reconcile
                </Btn>
              </div>
            )}
          </li>
        ))}
        {done.map((u) => (
          <li key={u.id} className="is-done">
            <b>{u.text}</b>
            <p>{u.resolved!.note}</p>
            <small className="ip-dim">Reconciled by {u.resolved!.by} · {stamp(u.resolved!.at)}</small>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function Attendance() {
  const db = useIcts();
  const [focus, clearFocus] = useFocus("Attendance");
  const [tab, setTab] = usePersist<Tab>("icts:att:tab", "open");
  const [q, setQ] = useState("");
  // Kept for the session, so a shift opened from another workspace survives a remount.
  const [sel, setSel] = usePersist<string | null>("icts:att:sel", null);
  const [run, setRun] = useState<{ run: ImportRun; fresh: number } | null>(null);

  const all = attendance(db);
  const exc = exceptions(db);
  const res = resolvedRows(db);
  const matched = all.filter((r) => r.state === "matched").length;
  const awaiting = all.filter((r) => r.state === "awaiting").length;
  const lastId = db.imports.filter((i) => i.source === "idcard").slice(-1)[0];

  // Opened from another workspace on one shift.
  useEffect(() => {
    if (!focus) return;
    const id = focus.shiftId;
    const r = typeof id === "string" ? all.find((x) => x.shift.id === id) : undefined;
    if (r) {
      setSel(r.shift.id);
      setTab(r.state === "exception" ? "open" : r.state === "resolved" ? "resolved" : "all");
      setQ("");
    }
    clearFocus();
  }, [focus?.t]);

  useEffect(() => {
    if (!run) return;
    const t = window.setTimeout(() => setRun(null), 9000);
    return () => window.clearTimeout(t);
  }, [run]);

  const list = useMemo(() => {
    const base = tab === "open" ? exc : tab === "resolved" ? res : all.filter((r) => r.shift.start <= db.now).slice().sort((a, b) => b.shift.end - a.shift.end);
    const n = q.trim().toLowerCase();
    if (!n) return base;
    return base.filter((r) =>
      [r.person?.name, r.site.code, r.site.sector, dayLabel(r.shift.day), r.shift.kind, ATT_LABEL[r.state], ...r.issues.map((i) => ISSUE_TEXT[i].title)]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(n),
    );
  }, [tab, q, exc, res, all, db.now]);

  const current = (sel && all.find((r) => r.shift.id === sel)) || null;
  // Keep something selected: the first row of the current list.
  useEffect(() => {
    // Not while a focus from another workspace is being applied: that picks the row.
    if (!current && list.length && !focus) setSel(list[0].shift.id);
  }, [current, list, focus]);

  const doImport = () => {
    const before = exceptions(getDb()).length;
    const r = runImport("idcard");
    if (r) setRun({ run: r, fresh: Math.max(0, exceptions(getDb()).length - before) });
  };

  const meta = [
    exc.length + " exception" + (exc.length === 1 ? "" : "s") + " open",
    matched + " matched",
    awaiting + " awaiting data",
    lastId ? "ID card import " + stamp(lastId.at) : "No ID card import yet",
  ].join(" · ");

  return (
    <div className="ui-page is-wide">
      <PageHead
        title="Attendance"
        sub={meta}
        actions={
          <Btn variant="primary" onClick={doImport} icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4.5v11 M7.5 11 12 15.5 16.5 11 M5 18.5h14" /></svg>}>
            Import ID card export
          </Btn>
        }
      />

      <div role="status" aria-live="polite">
        {run && (
          <div className="ip-run">
            <SimBadge />
            <span>
              <b>{run.run.file}</b> imported to {stamp(run.run.at)}. {run.run.records} rows, {run.run.matched} matched to the roster, {run.run.duplicates} repeated rows skipped, {run.run.unmatched} unmatched.{" "}
              {run.fresh ? run.fresh + " new exception" + (run.fresh === 1 ? "" : "s") + " to review." : "No new exceptions."}
            </span>
            <Btn size="sm" variant="ghost" onClick={() => setRun(null)}>Dismiss</Btn>
          </div>
        )}
      </div>

      <div className="ip-split">
        <div className="ip-col">
          <Card pad={false}>
            <div className="ip-q-bar">
              <Seg
                size="sm"
                label="Queue"
                value={tab}
                onPick={(id) => setTab(id as Tab)}
                items={[
                  { id: "open", label: "Exceptions", count: exc.length },
                  { id: "resolved", label: "Resolved", count: res.length },
                  { id: "all", label: "All shifts" },
                ]}
              />
              <SearchField value={q} onChange={setQ} placeholder="Search officer, site or issue" />
            </div>
            <div className="ip-q-list">
              {list.slice(0, CAP).map((r, i) => (
                <QueueRow key={r.shift.id} r={r} i={i} now={db.now} on={r.shift.id === sel} onPick={() => setSel(r.shift.id)} />
              ))}
              {list.length > CAP && <p className="ip-q-more">Showing {CAP} of {list.length}. Search to narrow.</p>}
              {!list.length && (
                <Empty
                  title={tab === "open" ? "No open exceptions" : tab === "resolved" ? "Nothing resolved yet" : "No shifts match"}
                  sub={tab === "open" ? "Every completed shift matches or is waiting for data." : undefined}
                />
              )}
            </div>
          </Card>
          <Unmatched />
        </div>

        <div className="ip-col">
          {current ? (
            <Evidence db={db} r={current} />
          ) : (
            <Card>
              <Empty title="Pick a shift" sub="Its roster, clocks, timesheet and Planet record show here." />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
