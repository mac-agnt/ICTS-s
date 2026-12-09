/* One officer: profile, evidence, this week's shifts and what is open against them.
   Pay rate shows only with can.viewPay; HR cases only with can.viewHrConfidential. */
import { useEffect, useState } from "react";
import { Btn, Chip, Drawer, type Tone } from "../../../../components/ui";
import { updatePerson, useIcts, useRole } from "../../../../icts/store";
import { attendanceOf, explain, openCases, personOf, requiredQuals, qualState, shiftLabel, shiftsOf, siteOf, weekHours, type AttState } from "../../../../icts/derive";
import { DAY_SHORT, eur, hhmm, isoLabel, stamp, type Avail } from "../../../../icts/model";
import { goTo } from "../../../../icts/nav";
import { Fact } from "../shared";
import { availSummary, Block, QUAL_LABEL, QUAL_TONE, Restricted } from "./common";

const ATT: Record<AttState, { label: string; tone: Tone }> = {
  upcoming: { label: "Upcoming", tone: "neutral" },
  "on-shift": { label: "On shift", tone: "accent" },
  open: { label: "Open", tone: "warn" },
  matched: { label: "Matched", tone: "ok" },
  awaiting: { label: "Awaiting data", tone: "neutral" },
  exception: { label: "Exception", tone: "bad" },
  resolved: { label: "Resolved", tone: "ok" },
};

export default function PersonDrawer({ personId, onClose }: { personId: string | null; onClose: () => void }) {
  const db = useIcts();
  const role = useRole();
  const p = personOf(db, personId);
  const [draft, setDraft] = useState<Avail[]>([]);
  const [reason, setReason] = useState("");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    setDraft(p ? p.availability.slice() : []);
    setReason("");
    setSaved("");
  }, [personId]);

  if (!p) return null;
  const site = siteOf(db, p.siteId);
  const shifts = shiftsOf(db, p.id);
  const rows = shifts.map((s) => attendanceOf(db, s.id)).filter((r): r is NonNullable<typeof r> => !!r);
  const exc = rows.filter((r) => r.state === "exception");
  const quals = requiredQuals(db, p).map((q) => ({ q, rec: p.quals[q.id], ...qualState(db, p.quals[q.id]) }));
  const tasks = db.tasks.filter((t) => t.personId === p.id && t.source === "Training");
  const cases = openCases(db).filter((c) => c.personId === p.id);
  const canEdit = role.can.editRoster || role.can.manageCases;
  const changed = draft.some((a, d) => a !== p.availability[d]);
  const av = availSummary(p);

  const save = () => {
    const what = draft
      .map((a, d) => (a !== p.availability[d] ? DAY_SHORT[d] + " " + a : ""))
      .filter(Boolean)
      .join(", ");
    updatePerson(p.id, { availability: draft.slice() }, "Availability: " + what + ". Reason: " + reason.trim());
    setSaved("Saved. " + what.charAt(0).toUpperCase() + what.slice(1) + ". Recorded in the audit log.");
    setReason("");
  };

  return (
    <Drawer
      open
      onClose={onClose}
      width={620}
      title={p.name}
      sub={p.ref + " · " + p.role + " · " + (p.relief ? "Relief pool" : site?.code + " " + site?.sector.toLowerCase())}
      actions={
        <Btn size="sm" variant="primary" onClick={() => goTo("Rostering", p.siteId ? { siteId: p.siteId, personId: p.id } : { personId: p.id })}>
          Open in rostering
        </Btn>
      }
    >
      <Block title="Profile">
        <div className="ip-facts2">
          <Fact k="Division">{p.division}</Fact>
          <Fact k="Home site">{p.relief ? "Relief pool, any site" : site?.code + " · " + site?.region}</Fact>
          <Fact k="Contract">{p.contract}</Fact>
          <Fact k="Pattern">{p.pattern}</Fact>
          <Fact k="Started">{isoLabel(p.startDate)}</Fact>
          <Fact k="ID card badge">{p.badge}</Fact>
          <Fact k="Rostered this week">{Math.round(weekHours(db, p.id) * 10) / 10} h of {p.contractHours} h contracted</Fact>
          <Fact k="Pay rate">{role.can.viewPay ? eur(p.rate) + " an hour (illustrative)" : <Restricted>Restricted to payroll</Restricted>}</Fact>
        </div>
      </Block>

      <Block title="Availability this week" meta={av.text}>
        <div className="ip-avail">
          {draft.map((a, d) => (
            <button
              key={d}
              type="button"
              className={"ip-avail-day is-" + a}
              disabled={!canEdit || a === "leave"}
              title={a === "leave" ? "Leave is recorded through HR" : canEdit ? "Switch between available and unavailable" : ""}
              onClick={() => setDraft((xs) => xs.map((x, i) => (i === d ? (x === "available" ? "unavailable" : "available") : x)))}
            >
              <span>{DAY_SHORT[d]}</span>
              <b>{a === "available" ? "In" : a === "leave" ? "Leave" : "Off"}</b>
            </button>
          ))}
        </div>
        {canEdit ? (
          changed ? (
            <div className="ip-edit">
              <input className="ip-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for the change (kept in the audit log)" />
              <Btn size="sm" variant="primary" disabled={!reason.trim()} onClick={save}>Save availability</Btn>
              <Btn size="sm" variant="ghost" onClick={() => setDraft(p.availability.slice())}>Undo</Btn>
            </div>
          ) : (
            <p className="ip-hint">{saved || "Press a day to mark it available or unavailable. Leave days are managed through HR."}</p>
          )
        ) : (
          <p className="ip-hint">The {role.title} role can view availability but not change it.</p>
        )}
      </Block>

      <Block title="Qualifications" meta={quals.filter((x) => x.state !== "valid").length ? quals.filter((x) => x.state !== "valid").length + " to review" : "All current"}>
        <ul className="ip-quallist">
          {quals.map(({ q, rec, state, days }) => (
            <li key={q.id}>
              <div>
                <b>{q.name}</b>
                <small>
                  {rec?.completed ? "Completed " + isoLabel(rec.completed) : "No evidence on file"}
                  {rec?.expires ? " · expires " + isoLabel(rec.expires) : rec?.completed ? " · does not expire" : ""}
                  {rec?.evidence ? " · " + rec.evidence : ""}
                </small>
              </div>
              <Chip tone={QUAL_TONE[state]}>
                {state === "expiring" && days != null ? "Expires in " + days + (days === 1 ? " day" : " days") : state === "expired" && days != null ? "Expired " + -days + " days ago" : QUAL_LABEL[state]}
              </Chip>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="This week's shifts" meta={shifts.length || "None"}>
        {shifts.length === 0 && <p className="ip-empty">Not rostered this week.</p>}
        <ul className="ip-list">
          {rows.map((r) => (
            <li key={r.shift.id}>
              <Chip tone={ATT[r.state].tone}>{ATT[r.state].label}</Chip>
              <div className="ip-list-main">
                <b>{shiftLabel(db, r.shift)}</b>
                <small>
                  {hhmm(r.shift.start)} to {hhmm(r.shift.end)}
                  {r.inAt != null ? " · in " + hhmm(r.inAt) : ""}
                  {r.outAt != null ? " · out " + hhmm(r.outAt) : ""}
                </small>
              </div>
              <Btn size="sm" variant="ghost" onClick={() => goTo("Attendance", { shiftId: r.shift.id })}>Attendance</Btn>
            </li>
          ))}
        </ul>
      </Block>

      {exc.length > 0 && (
        <Block title="Attendance exceptions" meta={exc.length}>
          <ul className="ip-list">
            {exc.map((r) => (
              <li key={r.shift.id}>
                <Chip tone="bad">Exception</Chip>
                <div className="ip-list-main">
                  <b>{shiftLabel(db, r.shift)}</b>
                  <small>{explain(db, r)}</small>
                </div>
                <Btn size="sm" onClick={() => goTo("Attendance", { shiftId: r.shift.id })}>Review</Btn>
              </li>
            ))}
          </ul>
        </Block>
      )}

      <Block title="Open HR cases" meta={role.can.viewHrConfidential ? cases.length || "None" : undefined}>
        {role.can.viewHrConfidential ? (
          cases.length ? (
            <ul className="ip-list">
              {cases.map((c) => (
                <li key={c.id}>
                  <Chip tone={c.confidential ? "warn" : "neutral"}>{c.type}</Chip>
                  <div className="ip-list-main">
                    <b>{c.ref} · {c.subject}</b>
                    <small>{c.status} · {c.notes.length ? "Last note: " + c.notes[c.notes.length - 1].text : "No notes yet"}</small>
                  </div>
                  <Btn size="sm" onClick={() => goTo("HR", { caseId: c.id })}>Open case</Btn>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ip-empty">No open cases.</p>
          )
        ) : (
          <p className="ip-hint"><Restricted /> Case links and notes are visible to HR and the Managing Director.</p>
        )}
      </Block>

      <Block
        title="Training tasks"
        meta={tasks.filter((t) => t.status === "Open").length ? tasks.filter((t) => t.status === "Open").length + " open" : "None open"}
        action={<Btn size="sm" variant="ghost" onClick={() => goTo("Training", { personId: p.id })}>Training</Btn>}
      >
        {tasks.length === 0 && <p className="ip-empty">No training tasks.</p>}
        <ul className="ip-list">
          {tasks.map((t) => (
            <li key={t.id}>
              <Chip tone={t.status === "Open" ? "warn" : "ok"}>{t.status}</Chip>
              <div className="ip-list-main">
                <b>{t.title}</b>
                <small>{t.detail} Due {stamp(t.due)} · {t.owner}</small>
              </div>
            </li>
          ))}
        </ul>
      </Block>
    </Drawer>
  );
}
