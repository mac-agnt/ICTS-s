/* A ranked cover candidate: who, why the Roster Assistant suggests them, which checks
   passed, which need a person to agree, and one button. Nothing assigns until it is pressed. */
import { useState } from "react";
import type { Db, Person, Shift } from "../../../../icts/model";
import type { Check } from "../../../../icts/derive";
import { Btn, Chip } from "../../../../components/ui";
import { PersonCell } from "../shared";

export interface Candidate {
  person: Person;
  checks: Check[];
  why: string[];
}

export const lowerFirst = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);
export const whyText = (why: string[]) => why.map((w, i) => (i ? lowerFirst(w) : w)).join(", ");

/** The four checks a person sees before confirming, each passed or flagged. */
export function passedChecks(db: Db, checks: Check[]) {
  const flags = checks.filter((c) => c.level !== "ok");
  const has = (k: Check["kind"] | Check["kind"][]) => flags.some((c) => ([] as string[]).concat(k).includes(c.kind));
  const out: { ok: boolean; text: string }[] = [
    { ok: !has(["availability", "overlap"]), text: "Available" },
    { ok: !has("rest"), text: "Rest " + db.settings.minRestHours + " h or more" },
    { ok: !has("hours"), text: "Within " + db.settings.maxWeeklyHours + " h" },
    { ok: !has("qual"), text: "Evidence current" },
  ];
  return out;
}

export function PassedChips({ db, checks }: { db: Db; checks: Check[] }) {
  return (
    <span className="rs-passed">
      {passedChecks(db, checks).map((p) => (
        <Chip key={p.text} tone={p.ok ? "ok" : "warn"}>
          {p.ok ? (
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          ) : null}
          {p.text}
        </Chip>
      ))}
    </span>
  );
}

export function CandidateRow({ db, shift, c, rank, primary, disabledWhy, onAssign }: {
  db: Db;
  shift: Shift;
  c: Candidate;
  rank?: number;
  primary?: boolean;
  /** set when the person cannot assign at all (role) */
  disabledWhy?: string;
  onAssign: (personId: string, note?: string) => void;
}) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const conflicts = c.checks.filter((x) => x.level === "conflict");
  const flags = c.checks.filter((x) => x.level === "review" || x.level === "warning");
  const blocked = conflicts.length > 0;
  const press = () => {
    if (flags.length) setAsking(true);
    else onAssign(c.person.id);
  };
  return (
    <div className={"rs-cand" + (blocked ? " is-blocked" : "")}>
      <div className="rs-cand-top">
        {rank != null && <span className="rs-cand-rank">{rank}</span>}
        <PersonCell name={c.person.name} sub={c.person.role + (c.person.relief ? ", relief pool" : "")} />
        <span className="ui-spacer" />
        <Btn
          size="sm"
          variant={primary && !blocked && !flags.length ? "primary" : "secondary"}
          disabled={blocked || !!disabledWhy || asking}
          onClick={press}
          title={blocked ? conflicts[0].text : disabledWhy}
        >
          Assign {c.person.first}
        </Btn>
      </div>
      {c.why.length > 0 && <p className="rs-cand-why">{whyText(c.why)}.</p>}
      <PassedChips db={db} checks={c.checks} />
      {(conflicts.length > 0 || flags.length > 0) && (
        <ul className="rs-cand-flags">
          {conflicts.concat(flags).map((x) => (
            <li key={x.text} className={x.level === "warning" ? "is-warn" : "is-bad"}>
              {x.text}
              {x.level === "conflict" ? ". Cannot be assigned." : x.level === "review" ? ". Needs review." : "."}
            </li>
          ))}
        </ul>
      )}
      {asking && (
        <div className="rs-confirm">
          <label className="rs-field">
            <span>
              {c.person.first} has {flags.length} flag{flags.length === 1 ? "" : "s"} for {shift.kind === "day" ? "this day shift" : "this night shift"}. Say why you are assigning anyway.
            </span>
            <textarea className="rs-textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: agreed extra hours with the officer by phone" />
          </label>
          <div className="rs-confirm-row">
            <Btn size="sm" variant="ghost" onClick={() => { setAsking(false); setNote(""); }}>Cancel</Btn>
            <Btn size="sm" variant="primary" disabled={note.trim().length < 4} onClick={() => onAssign(c.person.id, note.trim())}>
              Confirm assignment
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}
