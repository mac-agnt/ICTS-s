/* Resolve one attendance exception. The payable figure starts from the reconciliation's
   proposal, a note is required and the evidence is listed. A missing clock can be added
   as a manual record; it sits beside the original data and never replaces it. */
import { useState } from "react";
import { DAY, hhmm, hm, hrs, type Db, type Shift } from "../../../../icts/model";
import { personOf, type AttRow } from "../../../../icts/derive";
import { resolveException } from "../../../../icts/store";
import { Btn, Card, Check } from "../../../../components/ui";

const EVIDENCE = [
  "Supervisor confirmation (Teams)",
  "Occurrence book entry",
  "Control room sign-in sheet",
  "Supervisor timesheet",
  "Planet pay record",
  "Signed contract on file",
];

/** The minute a clock time belongs to, on the side of the shift it closes or opens. */
function atFor(s: Shift, dir: "in" | "out", t: string) {
  const [h, m] = t.split(":").map(Number);
  const ref = dir === "out" ? s.end : s.start;
  let at = Math.floor(ref / DAY) * DAY + (h || 0) * 60 + (m || 0);
  if (at - ref > DAY / 2) at -= DAY;
  else if (ref - at > DAY / 2) at += DAY;
  return at;
}

export function ResolveForm({ db, r, proposal }: { db: Db; r: AttRow; proposal: number }) {
  const s = r.shift;
  const reply = r.confirmation?.reply;
  const missDir: "in" | "out" | null = r.issues.includes("missing-out") ? "out" : r.issues.includes("missing-in") ? "in" : null;
  const said = reply?.text.match(/\b(\d{1,2}):(\d{2})\b/);
  const ins = r.clocks.filter((c) => c.dir === "in" && !c.voided && c.personId === s.personId);
  const dupIds = r.issues.includes("duplicate") ? ins.slice(1).map((c) => c.id) : [];
  const swapTo = r.issues.includes("roster-amended") ? r.foreign[0]?.personId : undefined;
  const swapName = swapTo ? personOf(db, swapTo)?.name : undefined;

  const [hours, setHours] = useState(String(proposal / 60));
  const [note, setNote] = useState("");
  const [evidence, setEvidence] = useState<string[]>(() => {
    const e: string[] = [];
    if (reply) e.push(EVIDENCE[0]);
    if (r.timesheet) e.push(EVIDENCE[3]);
    return e;
  });
  const [addClock, setAddClock] = useState(!!missDir);
  const [time, setTime] = useState(said ? said[1].padStart(2, "0") + ":" + said[2] : hhmm(missDir === "in" ? s.start : s.end));
  const [voidDup, setVoidDup] = useState(dupIds.length > 0);
  const [swap, setSwap] = useState(!!swapTo);

  const mins = Math.round(Number(hours) * 60);
  const valid = Number.isFinite(mins) && mins >= 0 && mins <= 24 * 60 && note.trim().length > 2 && evidence.length > 0;
  const toggle = (e: string, on: boolean) => setEvidence((xs) => (on ? xs.concat(e) : xs.filter((x) => x !== e)));

  const submit = () => {
    if (!valid) return;
    resolveException(s.id, {
      payableMins: mins,
      note: note.trim(),
      evidence,
      confirmedBy: reply?.by,
      addClock: missDir && addClock ? { dir: missDir, at: atFor(s, missDir, time) } : undefined,
      voidIds: voidDup && dupIds.length ? dupIds : undefined,
      swapTo: swap ? swapTo : undefined,
    });
  };

  return (
    <Card title="Resolve" meta="Recorded against your name in the audit trail. The original records stay as they are.">
      <div className="ip-form">
        <label className="ip-lbl">
          <span>Payable hours</span>
          <span className="ip-inline">
            <input className="ip-input is-num" type="number" min={0} max={24} step={0.25} value={hours} onChange={(e) => setHours(e.target.value)} />
            <small className="ip-dim">{Number.isFinite(mins) ? hm(mins) + " paid. Proposed " + hrs(proposal) + "." : "Enter hours"}</small>
          </span>
        </label>

        {missDir && (
          <div className="ip-lbl">
            <span>Missing clock-{missDir}</span>
            <span className="ip-inline">
              <Check checked={addClock} onChange={setAddClock} label={"Add a manual clock-" + missDir} />
              <span className="ip-dim">Add a manual clock-{missDir} at</span>
              <input className="ip-input is-time" type="time" value={time} disabled={!addClock} onChange={(e) => setTime(e.target.value)} />
            </span>
          </div>
        )}
        {dupIds.length > 0 && (
          <div className="ip-lbl">
            <span>Duplicate swipe</span>
            <span className="ip-inline">
              <Check checked={voidDup} onChange={setVoidDup} label="Void the second clock-in" />
              <span className="ip-dim">Void the second clock-in at {hhmm(ins[1].at)}. It stays in the history, marked void.</span>
            </span>
          </div>
        )}
        {swapTo && (
          <div className="ip-lbl">
            <span>Roster swap</span>
            <span className="ip-inline">
              <Check checked={swap} onChange={setSwap} label="Record the swap on the roster" />
              <span className="ip-dim">Record that {swapName} worked this shift. Logged as a roster amendment.</span>
            </span>
          </div>
        )}

        <label className="ip-lbl">
          <span>Note</span>
          <textarea className="ip-input is-area" rows={3} value={note} placeholder="What happened and who confirmed it" onChange={(e) => setNote(e.target.value)} />
          {reply && (
            <button type="button" className="ip-link" onClick={() => setNote("Confirmed by " + reply.by + ": " + reply.text)}>
              Use the supervisor's reply
            </button>
          )}
        </label>

        <div className="ip-lbl">
          <span>Evidence</span>
          <div className="ip-checks">
            {EVIDENCE.map((e) => (
              <label key={e} className="ip-checkrow">
                <Check checked={evidence.includes(e)} onChange={(on) => toggle(e, on)} label={e} />
                <span>{e}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="ip-row is-end">
          {!valid && <small className="ip-dim">A note and at least one piece of evidence are needed.</small>}
          <Btn variant="primary" disabled={!valid} onClick={submit}>
            Resolve at {Number.isFinite(mins) ? hrs(mins) : "0 h"}
          </Btn>
        </div>
      </div>
    </Card>
  );
}
