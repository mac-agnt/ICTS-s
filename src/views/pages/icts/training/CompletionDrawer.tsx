/* Record a completion with its evidence. The record is added to the officer's file and any
   open refresher task for the same qualification closes. Nothing is certified automatically. */
import { useMemo, useState } from "react";
import { Btn, Chip, Drawer } from "../../../../components/ui";
import { recordCompletion } from "../../../../icts/store";
import { personOf, qualState, requiredQuals, todayIso } from "../../../../icts/derive";
import { isoLabel, type Db } from "../../../../icts/model";
import { Fact } from "../shared";
import { STATE_LABEL } from "./Matrix";

const EVIDENCE = ["Certificate (PDF)", "Articulate 360 completion export", "Classroom attendance register", "Licence card copy (PDF)"];

const addMonths = (iso: string, months: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + months, d)).toISOString().slice(0, 10);
};
const TONE = { valid: "ok", expiring: "warn", expired: "bad", missing: "bad" } as const;

export function CompletionDrawer({ db, open, onClose, personId: p0, qualId: q0, canEdit }: {
  db: Db;
  open: boolean;
  onClose: () => void;
  personId?: string;
  qualId?: string;
  canEdit: boolean;
}) {
  const people = useMemo(() => db.people.slice().sort((a, b) => a.last.localeCompare(b.last) || a.first.localeCompare(b.first)), [db.people]);
  const [personId, setPersonId] = useState(p0 || "");
  const [qualId, setQualId] = useState(q0 || "");
  const [date, setDate] = useState(todayIso(db));
  const [evidence, setEvidence] = useState(() => {
    const q = db.quals.find((x) => x.id === q0);
    return q?.source === "Articulate 360" ? EVIDENCE[1] : q?.source === "Classroom" ? EVIDENCE[2] : q?.source === "Licence record" ? EVIDENCE[3] : EVIDENCE[0];
  });
  const [ref, setRef] = useState("");
  const [done, setDone] = useState<string | null>(null);

  const person = personOf(db, personId);
  const qual = db.quals.find((q) => q.id === qualId) || null;
  const required = person ? requiredQuals(db, person).some((q) => q.id === qualId) : false;
  const rec = person && qual ? person.quals[qual.id] : undefined;
  const now = person && qual ? qualState(db, rec) : null;
  const newExpiry = qual && date ? (qual.validityMonths ? addMonths(date, qual.validityMonths) : null) : null;
  const future = date > todayIso(db);
  const ok = canEdit && !!person && !!qual && !!date && !future;

  const save = () => {
    if (!ok || !person || !qual) return;
    recordCompletion(person.id, qual.id, date, evidence + (ref.trim() ? ", ref " + ref.trim() : ""));
    setDone(person.name + ": " + qual.name + " recorded" + (newExpiry ? ", current to " + isoLabel(newExpiry) : "") + ".");
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Record completion"
      sub="Adds the evidence to the officer's record. Any open refresher task for it closes."
      width={500}
      actions={done ? <Btn size="sm" onClick={onClose}>Close</Btn> : <Btn variant="primary" size="sm" disabled={!ok} onClick={save}>Save record</Btn>}
    >
      {done ? (
        <div className="ib-note is-accent">
          <span>
            <b>Saved.</b> {done} The change is in the audit log under your name.
          </span>
        </div>
      ) : (
        <div className="ib-form">
          {!canEdit && (
            <div className="ib-note is-warn">
              <span>Your role can see training records. Recording a completion needs the Training Administrator or HR Administrator role.</span>
            </div>
          )}
          <label className="ib-field">
            <span>Officer</span>
            <select className="ib-select" value={personId} onChange={(e) => setPersonId(e.target.value)}>
              <option value="">Choose an officer</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.last + ", " + p.first + " (" + (db.sites.find((s) => s.id === p.siteId)?.code || "Relief") + ")"}
                </option>
              ))}
            </select>
          </label>
          <label className="ib-field">
            <span>Qualification</span>
            <select className="ib-select" value={qualId} onChange={(e) => setQualId(e.target.value)}>
              <option value="">Choose a qualification</option>
              {db.quals.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.name}
                </option>
              ))}
            </select>
            {person && qual && !required && <small>Not required for this officer's site. It will still be kept on file.</small>}
          </label>
          {person && qual && now && (
            <div className="ib-facts">
              <Fact k="On file now">
                <Chip tone={TONE[now.state]} dot>
                  {STATE_LABEL[now.state]}
                </Chip>
              </Fact>
              <Fact k="Completed">{rec?.completed ? isoLabel(rec.completed) : "No record"}</Fact>
              <Fact k="Expires">{rec?.expires ? isoLabel(rec.expires) : rec?.completed ? "Does not expire" : "No record"}</Fact>
              <Fact k="Evidence">{rec?.evidence || "None on file"}</Fact>
            </div>
          )}
          <label className="ib-field">
            <span>Completed on</span>
            <input className="ib-input" type="date" value={date} max={todayIso(db)} onChange={(e) => setDate(e.target.value)} />
            {future && <small>A completion date can't be in the future.</small>}
            {qual && !future && <small>{newExpiry ? "Current to " + isoLabel(newExpiry) + " (" + qual.validityMonths + " months)." : "This qualification does not expire."}</small>}
          </label>
          <label className="ib-field">
            <span>Evidence</span>
            <select className="ib-select" value={evidence} onChange={(e) => setEvidence(e.target.value)}>
              {EVIDENCE.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="ib-field">
            <span>Certificate or course reference</span>
            <input className="ib-input" value={ref} placeholder="Optional, for example OFA-2026-1182" onChange={(e) => setRef(e.target.value)} />
            <small>The platform keeps the record and the evidence. Whether an officer is fit for a post stays a decision for a person.</small>
          </label>
        </div>
      )}
    </Drawer>
  );
}
