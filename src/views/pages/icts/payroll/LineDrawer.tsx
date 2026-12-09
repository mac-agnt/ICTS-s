/* One officer's pay line: every shift in it, what each source said and how the payable
   hours were worked out. Exceptions link back to Attendance. Hold and release live here. */
import { useState } from "react";
import { ISSUE_TEXT, STAGES, dayLabel, eur, hhmm, hm, hrs, stamp, type Db } from "../../../../icts/model";
import { statusTone, type AttRow, type PayLine } from "../../../../icts/derive";
import { holdLine, releaseLine, submitLines, useRole } from "../../../../icts/store";
import { goTo } from "../../../../icts/nav";
import { Btn, Chip, Drawer } from "../../../../components/ui";
import { Fact } from "../shared";
import { ATT_LABEL, ATT_TONE, lineSites } from "./common";

/** How the payable figure for one shift was reached, in a sentence. */
export function derivation(db: Db, r: AttRow): string {
  const brk = r.breakMins;
  const s = r.shift;
  const tol = db.settings.clockToleranceMins;
  if (r.state === "resolved" && r.resolution) {
    const x = r.resolution;
    return "Resolved by " + x.by + (x.confirmedBy ? ", confirmed by " + x.confirmedBy : "") + ". " + hrs(x.payableMins) + " payable. " + x.note;
  }
  if (r.state === "exception") return r.issues.map((i) => ISSUE_TEXT[i].title).join(", ") + ". Held back until a person resolves it.";
  if (r.inAt != null && r.outAt != null && r.clockPayable != null) {
    const snapped = r.inAt <= s.start + tol && r.outAt >= s.end - tol && r.outAt <= s.end + 30;
    const base = "Clocked " + hhmm(r.inAt) + " to " + hhmm(r.outAt) + ". ";
    const mid = snapped ? "Within the " + tol + " min tolerance, so paid to the rostered " + hhmm(s.start) + " to " + hhmm(s.end) + ", " : "Paid as clocked, ";
    const tail = "less " + hm(brk) + " unpaid break = " + hrs(r.clockPayable) + ".";
    const wait = r.awaiting.length ? " Waiting for " + r.awaiting.map((a) => (a === "timesheet" ? "the timesheet" : a === "planet" ? "Planet" : "clocks")).join(" and ") + "." : "";
    return base + mid + tail + wait;
  }
  if (r.awaiting.includes("clock")) return "Waiting for the ID card export.";
  return "Not enough data yet.";
}

export function LineDrawer({ db, line, onClose }: { db: Db; line: PayLine | null; onClose: () => void }) {
  const role = useRole();
  const [holding, setHolding] = useState(false);
  const [reason, setReason] = useState("");
  if (!line) return null;
  const l = line;
  const pay = role.can.viewPay;
  const held = l.pay?.status === "held";
  const canAct = role.can.preparePay;

  return (
    <Drawer
      open
      onClose={onClose}
      width={640}
      title={l.person.name}
      sub={l.person.ref + " · " + l.person.role + " · " + lineSites(l).join(", ") + " · stage " + l.stage + " of " + STAGES.length}
      actions={<Chip tone={statusTone(l.status)}>{l.status}</Chip>}
    >
      <div className="ip-dfacts">
        <Fact k="Verified payable">{hrs(l.verifiedMins)}</Fact>
        {l.pendingMins > 0 && <Fact k="Still pending">{hrs(l.pendingMins)}</Fact>}
        <Fact k="Rostered">{hrs(l.scheduledMins)} over {l.rows.length} shift{l.rows.length === 1 ? "" : "s"}</Fact>
        <Fact k="Variance against roster">{(l.varianceMins > 0 ? "+" : "") + hm(l.varianceMins)}</Fact>
        {pay && <Fact k="Configured rate">{eur(l.rate)} an hour</Fact>}
        {pay && (
          <Fact k="Illustrative gross">
            {hrs(l.verifiedMins)} × {eur(l.rate)} = {eur(l.gross)}
          </Fact>
        )}
        <Fact k="Evidence on file">{l.evidence} records</Fact>
        {l.pay && (
          <Fact k={l.pay.status === "held" ? "Held by" : l.pay.status === "approved" ? "Approved by" : "Submitted by"}>
            {l.pay.by} · {stamp(l.pay.at)}
          </Fact>
        )}
        {l.pay?.note && <Fact k="Reason">{l.pay.note}</Fact>}
        {l.changed && <Fact k="Changed">Verified hours moved after approval. Needs approving again.</Fact>}
      </div>

      <h3 className="ip-h3">Shifts</h3>
      <div className="ip-shifts">
        {l.rows.map((r) => (
          <div key={r.shift.id} className="ip-shift">
            <div className="ip-shift-top">
              <b>
                {r.site.code} · {dayLabel(r.shift.day)} {r.shift.kind}
              </b>
              <Chip tone={ATT_TONE[r.state]}>{ATT_LABEL[r.state]}</Chip>
              <span className="ip-num ip-shift-pay">{r.payableMins != null ? hrs(r.payableMins) : "Pending"}</span>
            </div>
            <div className="ip-shift-src">
              <span>Roster {hhmm(r.shift.start)} to {hhmm(r.shift.end)}</span>
              <span>Clocks {r.inAt != null ? hhmm(r.inAt) : "none"} to {r.outAt != null ? hhmm(r.outAt) : "none"}</span>
              <span>Timesheet {r.timesheet ? hrs(r.timesheet.minutes) : "pending"}</span>
              <span>Planet {r.planet ? hrs(r.planet.hours * 60) : "pending"}</span>
            </div>
            <p className="ip-src-note">{derivation(db, r)}</p>
            {(r.state === "exception" || r.state === "resolved") && (
              <Btn size="sm" variant="ghost" onClick={() => { onClose(); goTo("Attendance", { shiftId: r.shift.id }); }}>
                Open in Attendance
              </Btn>
            )}
          </div>
        ))}
      </div>

      {canAct ? (
        <div className="ip-dactions">
          {holding ? (
            <div className="ip-form is-tight">
              <label className="ip-lbl">
                <span>Why hold this line</span>
                <input className="ip-input" value={reason} autoFocus placeholder="For example: pay query open with HR" onChange={(e) => setReason(e.target.value)} />
              </label>
              <div className="ip-row is-end">
                <Btn size="sm" variant="ghost" onClick={() => setHolding(false)}>Cancel</Btn>
                <Btn size="sm" variant="primary" disabled={reason.trim().length < 3} onClick={() => { holdLine(l.person.id, reason.trim()); setHolding(false); setReason(""); }}>
                  Hold line
                </Btn>
              </div>
            </div>
          ) : (
            <div className="ip-row is-end">
              {held ? (
                <Btn onClick={() => releaseLine(l.person.id)}>Release line</Btn>
              ) : (
                l.status !== "Approved" && <Btn onClick={() => setHolding(true)}>Hold for review</Btn>
              )}
              {l.status === "Verified" && (
                <Btn variant="primary" onClick={() => submitLines([l.person.id])}>
                  Submit for approval
                </Btn>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="ip-src-note">Preparing pay lines sits with the payroll administrator and the Director of Operations.</p>
      )}
    </Drawer>
  );
}
