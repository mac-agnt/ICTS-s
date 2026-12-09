/* Open a case by hand: who it is for, what kind, what they asked. */
import { useState } from "react";
import { Btn, Check, Drawer, SearchField, Seg } from "../../../../components/ui";
import { createCase, useIcts, useRole } from "../../../../icts/store";
import { siteOf } from "../../../../icts/derive";
import { DAY, type CaseType } from "../../../../icts/model";
import { PersonCell } from "../shared";

const TYPES: CaseType[] = ["Pay query", "Employment query", "Leave request", "Absence", "Contract", "Correspondence", "General"];

export default function NewCase({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const db = useIcts();
  const role = useRole();
  const [q, setQ] = useState("");
  const [personId, setPersonId] = useState<string | null>(null);
  const [type, setType] = useState<CaseType>("Pay query");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState("Normal");
  const [confidential, setConfidential] = useState(false);
  const [days, setDays] = useState("3");

  const reset = () => {
    setQ(""); setPersonId(null); setType("Pay query"); setSubject(""); setMessage(""); setPriority("Normal"); setConfidential(false); setDays("3");
  };
  const needle = q.trim().toLowerCase();
  const matches = needle ? db.people.filter((p) => (p.name + " " + p.ref).toLowerCase().includes(needle)).slice(0, 6) : [];
  const person = db.people.find((p) => p.id === personId) || null;
  const ready = !!person && subject.trim().length > 2 && message.trim().length > 2;

  const create = () => {
    if (!person) return;
    const id = createCase({
      type, personId: person.id, subject: subject.trim(), message: message.trim(),
      due: db.now + Number(days) * DAY, status: "New", assignee: role.person,
      priority: priority as "High" | "Normal" | "Low", confidential, links: {},
    });
    reset();
    onCreated(id);
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="New case"
      sub="Logged against your name in the audit trail"
      width={520}
      actions={<Btn variant="primary" size="sm" disabled={!ready} onClick={create}>Open case</Btn>}
    >
      <div className="ih-form">
        <label className="ih-label">Officer</label>
        {person ? (
          <div className="ih-picked">
            <PersonCell name={person.name} sub={person.ref + " · " + (siteOf(db, person.siteId)?.code || "Relief pool")} />
            <Btn size="sm" variant="ghost" onClick={() => setPersonId(null)}>Change</Btn>
          </div>
        ) : (
          <>
            <SearchField value={q} onChange={setQ} placeholder="Search by name or staff number" autoFocus />
            {matches.length > 0 && (
              <ul className="ih-pick">
                {matches.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => { setPersonId(p.id); setQ(""); }}>
                      <PersonCell name={p.name} sub={p.ref + " · " + (siteOf(db, p.siteId)?.code || "Relief pool")} size={24} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        <label className="ih-label" htmlFor="ih-type">Type</label>
        <select id="ih-type" className="ip-input" value={type} onChange={(e) => setType(e.target.value as CaseType)}>
          {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>

        <label className="ih-label" htmlFor="ih-subj">Subject</label>
        <input id="ih-subj" className="ip-input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="One line on what it is about" />

        <label className="ih-label" htmlFor="ih-msg">What the officer asked</label>
        <textarea id="ih-msg" className="ih-body" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="In their words, as received" />

        <label className="ih-label">Priority</label>
        <Seg label="Priority" size="sm" value={priority} onPick={setPriority} items={["Low", "Normal", "High"].map((x) => ({ id: x, label: x }))} />

        <label className="ih-label">Respond within</label>
        <Seg label="Respond within" size="sm" value={days} onPick={setDays} items={[{ id: "1", label: "1 day" }, { id: "3", label: "3 days" }, { id: "5", label: "5 days" }]} />

        <div className="ih-check">
          <Check checked={confidential} onChange={setConfidential} label="Confidential" />
          <span>Confidential. Only HR and the Managing Director see the request, notes and drafts.</span>
        </div>
      </div>
    </Drawer>
  );
}
