/* One HR case: the request, the records it links to, the notes timeline and the
   document assistant. Confidential detail follows role.can.viewHrConfidential. */
import { useState } from "react";
import { Avatar, Btn, Chip, Menu, type Tone } from "../../../../components/ui";
import { ActorFace } from "../../../../components/agent";
import { addCaseNote, updateCase, useIcts, useRole } from "../../../../icts/store";
import { attendanceOf, payLineOf, personOf, qualState, shiftLabel, siteOf, statusTone } from "../../../../icts/derive";
import { eur, hhmm, hrs, isoLabel, stamp, type Case, type CaseStatus } from "../../../../icts/model";
import { goTo } from "../../../../icts/nav";
import { PersonCell, SimBadge } from "../shared";
import { Ico } from "../../work/Ico";
import { ago, Block, dueText, Restricted } from "../people/common";
import DocAssistant from "./DocAssistant";
import { verifiedMins } from "./templates";

export const STATUS_TONE: Record<CaseStatus, Tone> = { New: "accent", "In progress": "neutral", "Awaiting approval": "warn", Resolved: "ok" };

export default function CaseView({ c }: { c: Case }) {
  const db = useIcts();
  const role = useRole();
  const p = personOf(db, c.personId);
  const canManage = role.can.manageCases;
  const canDetail = role.can.viewHrConfidential || !c.confidential;
  const canNotes = role.can.viewHrConfidential;
  const overdue = c.status !== "Resolved" && c.due < db.now;

  return (
    <div className="ih-case">
      <header className="ih-case-head">
        <div className="ih-case-title">
          <span className="ih-ref">{c.ref}</span>
          <h2>{canDetail ? c.subject : "Confidential case"}</h2>
          <div className="ih-case-meta">
            <Chip tone={STATUS_TONE[c.status]}>{c.status}</Chip>
            <Chip>{c.type}</Chip>
            {c.priority === "High" && <Chip tone="warn">High priority</Chip>}
            {c.confidential && <Chip tone="neutral"><Ico d="lock" size={11} sw={2} />Confidential</Chip>}
            <span>
              Opened {stamp(c.opened)} · {ago(db, c.opened)} old · <b className={overdue ? "ih-bad" : ""}>{c.status === "Resolved" ? "resolved" : dueText(db, c.due)}</b> · {c.assignee}
            </span>
          </div>
        </div>
        {canManage && c.status !== "Resolved" && (
          <Menu
            align="end"
            label="Case status"
            trigger={(open, toggle) => (
              <Btn size="sm" on={open} onClick={toggle}>
                Status <Ico d="chevronDown" size={12} sw={2} />
              </Btn>
            )}
            items={(["New", "In progress", "Awaiting approval"] as CaseStatus[])
              .filter((s) => s !== c.status)
              .map((s) => ({ label: "Move to " + s.toLowerCase(), onSelect: () => updateCase(c.id, { status: s }, "Changed status") }))
              .concat([{ label: c.priority === "High" ? "Set normal priority" : "Set high priority", onSelect: () => updateCase(c.id, { priority: c.priority === "High" ? "Normal" : "High" }, "Changed priority") }])}
          />
        )}
      </header>

      {!canDetail ? (
        <div className="ih-locked">
          <Restricted />
          <p>This case is marked confidential. The request, linked records, notes and drafts are visible to HR and the Managing Director. The {role.title} role sees the case reference, type, officer, status and dates only.</p>
          {p && <PersonCell name={p.name} sub={p.ref + " · " + (siteOf(db, p.siteId)?.code || "Relief pool")} />}
        </div>
      ) : (
        <>
          <Block title="The request" meta={p ? "From " + p.name : undefined}>
            <blockquote className="ih-quote">{c.message}</blockquote>
          </Block>

          <Block title="Linked records">
            <LinkedRecords c={c} />
          </Block>

          <DocAssistant c={c} />

          <Block title="Notes" meta={canNotes ? c.notes.length || "None" : undefined}>
            {canNotes ? <Notes c={c} canAdd={canManage && c.status !== "Resolved"} /> : (
              <p className="ip-hint"><Restricted /> Case notes are HR-confidential. {c.notes.length ? c.notes.length + (c.notes.length === 1 ? " note is" : " notes are") + " on file." : ""}</p>
            )}
          </Block>
        </>
      )}
    </div>
  );
}

function LinkedRecords({ c }: { c: Case }) {
  const db = useIcts();
  const role = useRole();
  const p = personOf(db, c.personId);
  const line = c.links.payroll && p ? payLineOf(db, p.id) : null;
  const qual = c.links.qualId ? db.quals.find((q) => q.id === c.links.qualId) : null;
  return (
    <ul className="ih-links">
      {p && (
        <li>
          <span className="ih-link-k">Officer</span>
          <PersonCell name={p.name} sub={p.ref + " · " + p.role + " · " + (siteOf(db, p.siteId)?.code || "Relief pool")} size={24} />
          <Btn size="sm" variant="ghost" onClick={() => goTo("Personnel", { personId: p.id })}>Personnel</Btn>
        </li>
      )}
      {(c.links.shiftIds || []).map((id) => {
        const r = attendanceOf(db, id);
        if (!r) return null;
        const own = r.clocks.filter((k) => !k.voided && k.personId === r.shift.personId);
        return (
          <li key={id} className="is-shift">
            <span className="ih-link-k">Shift</span>
            <div className="ih-link-main">
              <b>{shiftLabel(db, r.shift)}, rostered {hhmm(r.shift.start)} to {hhmm(r.shift.end)}</b>
              <div className="ih-evidence">
                <span><em>Clocks</em>{own.length ? own.map((k) => k.dir + " " + hhmm(k.at)).join(", ") : "None"}</span>
                <span><em>Timesheet</em>{r.timesheet ? hrs(r.timesheet.minutes) : "Not yet in"}</span>
                <span><em>Planet</em>{r.planet ? r.planet.hours + " h · " + r.planet.payCode + (role.can.viewPay ? " · " + eur(r.planet.rate) + "/h" : "") : "Not yet in"} <SimBadge /></span>
                <span><em>Payable</em>{hrs(verifiedMins(db, r))}{r.state === "exception" ? " proposed" : ""}</span>
              </div>
              {r.timesheet?.note && <small>Supervisor: {r.timesheet.note}</small>}
            </div>
            <Chip tone={r.state === "exception" ? "bad" : r.state === "resolved" || r.state === "matched" ? "ok" : "neutral"}>
              {r.state === "exception" ? "Exception" : r.state === "resolved" ? "Resolved" : r.state === "matched" ? "Matched" : "Awaiting data"}
            </Chip>
            <Btn size="sm" variant="ghost" onClick={() => goTo("Attendance", { shiftId: id })}>Attendance</Btn>
          </li>
        );
      })}
      {line && (
        <li>
          <span className="ih-link-k">Pay line</span>
          <div className="ih-link-main">
            <b>{db.batch.label}</b>
            <small>
              {hrs(line.verifiedMins)} verified{line.pendingMins ? " · " + hrs(line.pendingMins) + " held for review" : ""}
              {role.can.viewPay && line.gross > 0 ? " · " + eur(line.gross) + " verified gross" : ""}
            </small>
          </div>
          <Chip tone={statusTone(line.status)}>{line.status}</Chip>
          <Btn size="sm" variant="ghost" onClick={() => goTo("Payroll", { personId: line.person.id })}>Payroll</Btn>
        </li>
      )}
      {qual && p && (
        <li>
          <span className="ih-link-k">Evidence</span>
          <div className="ih-link-main">
            <b>{qual.name}</b>
            <small>{(() => { const st = qualState(db, p.quals[qual.id]); return p.quals[qual.id]?.expires ? "Expires " + isoLabel(p.quals[qual.id].expires) + (st.days != null ? " (" + st.days + " days)" : "") : "No evidence on file"; })()}</small>
          </div>
          <Btn size="sm" variant="ghost" onClick={() => goTo("Training", { personId: p.id })}>Training</Btn>
        </li>
      )}
      {!c.links.shiftIds?.length && !line && !qual && <li className="ih-link-none">No shifts or pay lines linked to this case.</li>}
    </ul>
  );
}

function Notes({ c, canAdd }: { c: Case; canAdd: boolean }) {
  const [text, setText] = useState("");
  const add = () => {
    if (!text.trim()) return;
    addCaseNote(c.id, text.trim());
    setText("");
  };
  return (
    <>
      <ol className="ih-notes">
        {c.notes.map((n, i) => (
          <li key={i} className={"is-" + (n.kind || "note")}>
            {n.kind === "agent" ? <ActorFace name={n.by} size={24} state="complete" /> : <Avatar name={n.by} size={24} />}
            <div>
              <div className="ih-note-who">
                <b>{n.by}</b>
                <span>{stamp(n.at)}</span>
                {n.kind === "employee" && <Chip>From the officer</Chip>}
              </div>
              <p>{n.text}</p>
            </div>
          </li>
        ))}
      </ol>
      {c.notes.length === 0 && <p className="ip-empty">No notes yet.</p>}
      {canAdd && (
        <div className="ip-edit">
          <input className="ip-input" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Add a note for HR" />
          <Btn size="sm" disabled={!text.trim()} onClick={add}>Add note</Btn>
        </div>
      )}
    </>
  );
}
