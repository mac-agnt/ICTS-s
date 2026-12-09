/* The evidence for one shift: the four sources side by side, what the Attendance
   Reconciliation Agent makes of them, the supervisor's confirmation and the resolution.
   Original records are never changed: voided swipes stay visible and manual records sit
   beside them, marked as such. */
import type { ReactNode } from "react";
import { DAY, ISSUE_TEXT, dayLabel, dayOf, eur, hhmm, hm, hrs, stamp, type Clock, type Db } from "../../../../icts/model";
import { explain, personOf, proposedPayable, shiftLabel, supervisorName, type AttRow } from "../../../../icts/derive";
import { reopenException, requestConfirmation, useRole } from "../../../../icts/store";
import { goTo } from "../../../../icts/nav";
import { ActorFace } from "../../../../components/agent";
import { Btn, Card, Chip } from "../../../../components/ui";
import { AgentLine, Fact, PersonCell, SimBadge } from "../shared";
import { ATT_LABEL, ATT_TONE, cls } from "../payroll/common";
import { ResolveForm } from "./ResolveForm";

const AGENT = "Attendance Reconciliation Agent";
const CLOCK_ISSUES = new Set(["missing-in", "missing-out", "duplicate", "overtime", "short", "roster-amended"]);

function Source({ title, note, off, wait, children }: { title: string; note?: ReactNode; off?: boolean; wait?: boolean; children: ReactNode }) {
  return (
    <div className={cls("ip-src", off && "is-off", wait && "is-wait")}>
      <div className="ip-src-head">
        <b>{title}</b>
        {off && <Chip tone="bad">Differs</Chip>}
        {note}
      </div>
      {children}
    </div>
  );
}

function ClockLine({ db, c, rostered }: { db: Db; c: Clock; rostered: string | null }) {
  const manual = c.source === "Manual correction";
  const other = c.personId !== rostered ? personOf(db, c.personId) : null;
  return (
    <li className={cls("ip-clk", c.voided && "is-void", manual && "is-manual")}>
      <span className="ip-clk-dir">{c.dir === "in" ? "In" : "Out"}</span>
      <b className="ip-num">{hhmm(c.at)}</b>
      <small>{dayLabel(dayOf(c.at)).slice(0, 3)}</small>
      <span className="ip-clk-src">{c.reader}</span>
      {c.voided && <Chip>Voided, kept on file</Chip>}
      {manual && <Chip tone="accent">Manual record, added</Chip>}
      {other && <Chip tone="warn">{other.name}</Chip>}
    </li>
  );
}

export function Evidence({ db, r }: { db: Db; r: AttRow }) {
  const role = useRole();
  const s = r.shift;
  const k = r.issues[0];
  const sup = supervisorName(db, s.siteId);
  const brk = r.breakMins;
  const proposal = r.state === "exception" ? proposedPayable(db, r) : r.payableMins;
  const label = shiftLabel(db, s);
  const offClock = r.issues.some((i) => CLOCK_ISSUES.has(i));
  const offTs = r.issues.includes("timesheet-mismatch") || (!!r.timesheet && r.timesheet.minutes !== r.scheduledMins);
  const offPl = r.issues.includes("planet-mismatch") || r.issues.includes("planet-rate");
  const missIn = r.issues.includes("missing-in");
  const missOut = r.issues.includes("missing-out");
  const conf = r.confirmation;
  const res = r.resolution;
  const trail = db.audit
    .filter((a) => (a.module === "Attendance" || a.module === "Rostering") && a.target.includes(label) && (!r.person || !a.target.includes(" · " + label) || a.target.startsWith(r.person.name)))
    .slice(0, 8);
  const done = r.state === "matched" || r.state === "resolved";

  return (
    <div className="ip-ev">
      <Card>
        <div className="ip-ev-head">
          <PersonCell name={r.person ? r.person.name : "Not staffed"} sub={r.site.code + " · " + r.site.sector + " · " + dayLabel(s.day) + ", " + (s.kind === "day" ? "day" : "night") + " shift " + hhmm(s.start) + " to " + hhmm(s.end)} size={34} />
          <Chip tone={ATT_TONE[r.state]}>{ATT_LABEL[r.state]}</Chip>
        </div>
        {r.issues.length > 0 && (
          <div className="ip-issues">
            {r.issues.map((i) => (
              <Chip key={i} tone={r.state === "resolved" ? "neutral" : "bad"}>{ISSUE_TEXT[i].title}</Chip>
            ))}
          </div>
        )}

        <div className="ip-src-grid">
          <Source title="Roster" note={<small className="ip-dim">{s.state === "published" ? "Published" : "Draft change"}</small>}>
            <Fact k="Officer">{r.person ? r.person.name : "None"}</Fact>
            <Fact k="Shift">{hhmm(s.start)} to {hhmm(s.end)}</Fact>
            <Fact k="Rostered">{hrs(r.scheduledMins)}</Fact>
            <Fact k="Payable after break">{hrs(r.scheduledMins - brk)}</Fact>
            {s.amendments.length > 0 && <p className="ip-src-note">{s.amendments[s.amendments.length - 1].text}</p>}
          </Source>

          <Source title="ID card clocks" off={offClock && r.state === "exception"} wait={r.awaiting.includes("clock")} note={<SimBadge>Simulated import</SimBadge>}>
            {r.awaiting.includes("clock") ? (
              <p className="ip-src-note">Not imported yet. Records arrive with the next ID card export.</p>
            ) : (
              <ul className="ip-clks">
                {missIn && (
                  <li className="ip-clk is-gap">
                    <span className="ip-clk-dir">In</span>
                    <b>No record</b>
                  </li>
                )}
                {r.clocks.map((c) => (
                  <ClockLine key={c.id} db={db} c={c} rostered={s.personId} />
                ))}
                {missOut && !r.clocks.some((c) => c.dir === "out" && !c.voided) && (
                  <li className="ip-clk is-gap">
                    <span className="ip-clk-dir">Out</span>
                    <b>No record</b>
                  </li>
                )}
                {!r.clocks.length && !missIn && !missOut && <li className="ip-src-note">No swipes for this shift.</li>}
              </ul>
            )}
            {!r.awaiting.includes("clock") && (
              <Fact k="Recorded">
                <span className={cls(r.recordedMins == null && "ip-off")}>{r.recordedMins == null ? "Can't calculate" : hrs(r.recordedMins)}</span>
              </Fact>
            )}
          </Source>

          <Source title="Supervisor timesheet" off={r.issues.includes("timesheet-mismatch") && r.state === "exception"} wait={!r.timesheet} note={<SimBadge>Excel</SimBadge>}>
            {r.timesheet ? (
              <>
                <Fact k="Signed off by">{r.timesheet.by}</Fact>
                <Fact k="Worked">
                  <span className={cls(offTs && "ip-off")}>{hrs(r.timesheet.minutes)}</span>
                </Fact>
                <Fact k="Unpaid break">{hm(r.timesheet.breakMins)}</Fact>
                {r.timesheet.personId !== s.personId && <Fact k="Officer on sheet">{personOf(db, r.timesheet.personId)?.name || "Unknown"}</Fact>}
                {r.timesheet.note && <p className="ip-src-note">“{r.timesheet.note}”</p>}
              </>
            ) : (
              <p className="ip-src-note">Workbook not uploaded for this shift yet.</p>
            )}
          </Source>

          <Source title="Planet record" off={offPl && r.state === "exception"} wait={!r.planet} note={<SimBadge>Read only</SimBadge>}>
            {r.planet ? (
              <>
                <Fact k="Hours">
                  <span className={cls(r.issues.includes("planet-mismatch") && "ip-off")}>{hrs(r.planet.hours * 60)}</span>
                </Fact>
                {role.can.viewPay && (
                  <Fact k="Rate">
                    <span className={cls(r.issues.includes("planet-rate") && "ip-off")}>{eur(r.planet.rate)}</span>
                  </Fact>
                )}
                <Fact k="Pay code">{r.planet.payCode}</Fact>
                <Fact k="Site code">{r.planet.siteCode}</Fact>
              </>
            ) : (
              <p className="ip-src-note">Not in the Planet export yet.</p>
            )}
          </Source>
        </div>
      </Card>

      <AgentLine agent={AGENT} state={r.state === "exception" ? "attention" : done ? "complete" : "waiting"}>
        {r.state === "exception" && k ? (
          <>
            {explain(db, r)} {ISSUE_TEXT[k].path}
          </>
        ) : r.state === "resolved" ? (
          <>Resolved and recorded. The original records are unchanged and the correction sits beside them.</>
        ) : r.state === "matched" ? (
          <>All four sources agree. Nothing for a person to do.</>
        ) : r.state === "awaiting" ? (
          <>The clocks match the roster. Waiting for {r.awaiting.map((a) => (a === "clock" ? "ID card records" : a === "timesheet" ? "the supervisor timesheet" : "the Planet export")).join(" and ")}.</>
        ) : (
          <>Nothing to reconcile until the shift is over.</>
        )}
      </AgentLine>

      {r.state === "exception" && proposal != null && (
        <Card title="Proposed payable" meta="What the reconciliation supports once the supervisor confirms. A person decides.">
          <div className="ip-proposal">
            <b className="ip-big">{hrs(proposal)}</b>
            <span className="ip-dim">
              {hm(proposal + brk)} on site less {hm(brk)} unpaid break
              {role.can.viewPay && r.person ? " · " + hrs(proposal) + " × " + eur(r.person.rate) + " = " + eur(Math.round((proposal / 60) * r.person.rate * 100) / 100) : ""}
            </span>
          </div>
        </Card>
      )}

      {(r.state === "exception" || conf) && (
        <Card
          title="Supervisor confirmation"
          meta={sup + ", " + r.site.code}
          actions={<SimBadge>Microsoft Teams</SimBadge>}
        >
          {!conf ? (
            <div className="ip-row">
              <p className="ip-src-note">Ask {sup} to confirm what happened. The request goes through Teams and the reply is filed against this shift.</p>
              <Btn variant="primary" disabled={!role.can.resolveAttendance} title={role.can.resolveAttendance ? undefined : role.title + " can't action attendance"} onClick={() => requestConfirmation(s.id)}>
                Request supervisor confirmation
              </Btn>
            </div>
          ) : (
            <div className="ip-thread">
              <div className="ip-msg">
                <ActorFace name={conf.requestedBy} size={22} />
                <div>
                  <small>{conf.requestedBy} · {stamp(conf.at)}</small>
                  <p>Can you confirm {r.person ? r.person.first + "'s" : "the"} {s.kind} shift on {dayLabel(s.day)}? {k ? ISSUE_TEXT[k].why : ""}</p>
                </div>
              </div>
              {conf.reply ? (
                <div className="ip-msg is-reply">
                  <ActorFace name={conf.reply.by} size={22} />
                  <div>
                    <small>{conf.reply.by} · {stamp(conf.reply.at)}</small>
                    <p>{conf.reply.text}</p>
                  </div>
                </div>
              ) : (
                <div className="ip-msg is-wait" role="status">
                  <span className="ip-typing" aria-hidden="true"><i /><i /><i /></span>
                  <small>Waiting for {sup}</small>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {r.state === "exception" && (
        role.can.resolveAttendance ? (
          <ResolveForm key={s.id + (conf?.reply ? ":r" : "")} db={db} r={r} proposal={proposal ?? s.end - s.start - brk} />
        ) : (
          <Card>
            <p className="ip-src-note">Resolving attendance sits with the Director of Operations, roster and payroll administrators. You are signed in as {role.title}.</p>
          </Card>
        )
      )}

      {res && (
        <Card
          title="Resolution"
          meta={"By " + res.by + " · " + stamp(res.at)}
          actions={role.can.resolveAttendance ? <Btn size="sm" onClick={() => reopenException(s.id)}>Reopen</Btn> : undefined}
        >
          <Fact k="Payable">{hrs(res.payableMins)}</Fact>
          {res.confirmedBy && <Fact k="Confirmed by">{res.confirmedBy}</Fact>}
          {res.added?.map((c) => (
            <Fact key={c.id} k="Manual record">
              Clock-{c.dir} at {hhmm(c.at)} {dayLabel(Math.floor(c.at / DAY)).slice(0, 3)}, beside the original data
            </Fact>
          ))}
          {res.voided?.length ? <Fact k="Voided">{res.voided.length} swipe{res.voided.length === 1 ? "" : "s"}, still on file</Fact> : null}
          <p className="ip-src-note">“{res.note}”</p>
          <div className="ip-issues">
            {res.evidence.map((e) => (
              <Chip key={e} tone="ok">{e}</Chip>
            ))}
          </div>
        </Card>
      )}

      <Card title="Audit trail" meta={trail.length ? "Who did what on this shift" : "Nothing recorded against this shift yet"}>
        {s.amendments.length > 0 && (
          <ul className="ip-trail">
            {s.amendments.map((a, i) => (
              <li key={"am" + i}>
                <ActorFace name={a.by} size={20} />
                <span>
                  <b>{a.by}</b> amended the roster. {a.text}
                  <small>{stamp(a.at)}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
        {trail.length > 0 && (
          <ul className="ip-trail">
            {trail.map((a) => (
              <li key={a.id}>
                <ActorFace name={a.actor} size={20} />
                <span>
                  <b>{a.actor}</b> {a.action.charAt(0).toLowerCase() + a.action.slice(1)}. {a.detail || ""}
                  <small>{stamp(a.at)}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
        {r.person && done && (
          <div className="ip-row is-end">
            <Btn size="sm" variant="ghost" onClick={() => goTo("Payroll", { personId: r.person!.id })}>
              Open {r.person.first}'s pay line
            </Btn>
          </div>
        )}
      </Card>
    </div>
  );
}
