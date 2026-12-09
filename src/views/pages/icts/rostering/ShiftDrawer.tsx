/* One shift in full: where and when, who is on it and whether they should be, its
   change history, and the roster actions a person can take. Agents only suggest. */
import { useEffect, useMemo, useState } from "react";
import { DAY, dayLabel, hhmm, isoLabel, stamp, type Db, type Role } from "../../../../icts/model";
import { qualState, rosterChecks, shiftLabel, shiftOf, suggestCover, weekHours } from "../../../../icts/derive";
import { amendShiftTimes, assignShift, logAgent, unassignShift } from "../../../../icts/store";
import { goTo } from "../../../../icts/nav";
import { Btn, Card, Chip, Drawer, SearchField, type Tone } from "../../../../components/ui";
import { AgentLine, Fact, PersonCell } from "../shared";
import { checkWords, dayName, kindWord, onceProposed, parseHm, restAround, shiftInfos, toneWord, whenText } from "./rosterModel";
import { CandidateRow, whyText, type Candidate } from "./Cover";

type Mode = "none" | "cover" | "unassign" | "times";

const QUAL_TONE: Record<string, Tone> = { valid: "ok", expiring: "warn", expired: "bad", missing: "bad" };

export function ShiftDrawer({ db, shiftId, role, onClose }: { db: Db; shiftId: string | null; role: Role; onClose: () => void }) {
  const s = shiftOf(db, shiftId);
  const info = s ? shiftInfos(db).get(s.id) : undefined;
  const [mode, setMode] = useState<Mode>("none");
  const [reason, setReason] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    setMode("none");
    setReason("");
    setQ("");
    setDone(null);
    const sh = shiftOf(db, shiftId);
    if (sh) {
      setFrom(hhmm(sh.start));
      setTo(hhmm(sh.end));
    }
    // Reset only when a different shift opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shiftId]);

  const ranked = useMemo<Candidate[]>(() => (s ? suggestCover(db, s.id).filter((c) => c.person.id !== s.personId).slice(0, 5) : []), [db, s]);
  const found = useMemo<Candidate[]>(() => {
    const qq = q.trim().toLowerCase();
    if (!s || qq.length < 2) return [];
    const skip = new Set(ranked.map((c) => c.person.id).concat(s.personId || []));
    return db.people
      .filter((p) => !skip.has(p.id) && (p.name.toLowerCase().includes(qq) || p.ref.toLowerCase().includes(qq)))
      .slice(0, 6)
      .map((p) => ({ person: p, checks: rosterChecks(db, p.id, s.id).filter((c) => c.level !== "ok"), why: [Math.round(weekHours(db, p.id)) + " h rostered this week"] }));
  }, [db, s, q, ranked]);

  if (!s || !info) return <Drawer open={false} onClose={onClose} title=""><span /></Drawer>;

  const site = info.site;
  const person = info.person;
  const canEdit = role.can.editRoster;
  const startsLater = s.start > db.now;
  const editable = canEdit && startsLater;
  const roleWhy = canEdit ? undefined : "Read only for the " + role.title;

  const assign = (personId: string, note?: string, via: "assistant" | "manual" = "assistant") => {
    const c = ranked.concat(found).find((x) => x.person.id === personId);
    if (!c) return;
    if (via === "assistant" && onceProposed(s.id + ":" + personId)) {
      logAgent("Roster Assistant", "Rostering", "Proposed cover", shiftLabel(db, s), c.person.name + ": " + whyText(c.why));
    }
    assignShift(s.id, personId, { via, reason: note });
    setMode("none");
    setQ("");
    setDone(c.person.name + " is on " + shiftLabel(db, s) + " as a draft. Publish the roster to issue it to the officer.");
  };
  const openCover = () => {
    setMode("cover");
    setDone(null);
    const top = ranked[0];
    if (top && !top.checks.some((c) => c.level === "conflict") && onceProposed(s.id + ":" + top.person.id)) {
      logAgent("Roster Assistant", "Rostering", "Proposed cover", shiftLabel(db, s), top.person.name + ": " + whyText(top.why));
    }
  };

  const fromM = parseHm(from);
  const toM = parseHm(to);
  const newStart = fromM == null ? null : s.day * DAY + fromM;
  let newEnd = toM == null ? null : s.day * DAY + toM;
  if (newStart != null && newEnd != null && newEnd <= newStart) newEnd += DAY;
  const len = newStart != null && newEnd != null ? (newEnd - newStart) / 60 : 0;
  const timesOk = newStart != null && newEnd != null && newStart > db.now && len >= 4 && len <= 14 && (newStart !== s.start || newEnd !== s.end);
  const timesWhy =
    newStart == null || newEnd == null ? "Enter both times as HH:MM." : newStart <= db.now ? "The new start has already passed." : len < 4 || len > 14 ? "A shift runs between 4 and 14 hours." : "";

  const rest = person ? restAround(db, person.id, s) : null;
  const avail = person ? person.availability[s.day] : "available";
  const hours = person ? weekHours(db, person.id) : 0;
  const quals = person ? db.quals.filter((qq) => site.requires.includes(qq.id)) : [];

  const timing = info.past ? "Finished" : info.live ? "On shift now" : "Starts " + stamp(s.start);

  return (
    <Drawer
      open={!!s}
      onClose={onClose}
      width={600}
      title={shiftLabel(db, s)}
      sub={whenText(s) + " · " + info.post}
      actions={
        (info.past || info.live) && (
          <Btn size="sm" onClick={() => { onClose(); goTo("Attendance", { shiftId: s.id }); }}>
            View attendance
          </Btn>
        )
      }
    >
      <div className="rs-dw-chips">
        {s.state === "draft" ? <Chip tone="accent" dot>Draft, not yet published</Chip> : <Chip dot>Published</Chip>}
        {s.adhoc && <Chip tone="info">Ad hoc</Chip>}
        <Chip tone={info.tone === "clear" ? "ok" : info.tone === "warning" ? "warn" : "bad"}>{info.tone === "clear" ? "Checks clear" : toneWord[info.tone]}</Chip>
        <Chip>{timing}</Chip>
      </div>

      {done && <div className="rs-done" role="status">{done}</div>}

      <Card title="Shift">
        <Fact k="Site">{site.code}, {site.sector.toLowerCase()}, {site.region}</Fact>
        <Fact k="Date">{dayLabel(s.day)}</Fact>
        <Fact k="Times">{hhmm(s.start)} to {hhmm(s.end)} ({(s.end - s.start) / 60} h, {db.settings.breakMins} min unpaid break)</Fact>
        <Fact k="Post">{kindWord(s)} · {info.post}</Fact>
        {s.adhoc && <Fact k="Ad hoc request">{s.adhoc.reason}. Asked by {s.adhoc.requestedBy}, {stamp(s.adhoc.at)}</Fact>}
        {!person && s.openReason && <Fact k="Why it is open">{s.openReason}</Fact>}
      </Card>

      {person && (
        <Card title="Assigned officer" actions={editable && mode === "none" ? <Btn size="sm" onClick={openCover}>Change officer</Btn> : undefined}>
          <PersonCell name={person.name} sub={person.role + ", " + (person.relief ? "relief pool" : "home site " + (db.sites.find((x) => x.id === person.siteId)?.code || "")) + ", " + person.ref} size={32} />
          <div className="rs-dw-facts">
            <Fact k={"Availability on " + dayName(s.day)}>
              {avail === "available" ? "Available" : avail === "leave" ? (person.leave?.type || "Leave") + (person.leave ? ", " + dayLabel(person.leave.from) + " to " + dayLabel(person.leave.to) : "") : "Marked unavailable"}
            </Fact>
            <Fact k="Hours this week">
              <span className={hours > db.settings.maxWeeklyHours ? "rs-bad" : undefined}>{Math.round(hours)} h of the {db.settings.maxWeeklyHours} h limit</span>
            </Fact>
            <Fact k="Rest before">
              {rest?.prev ? <span className={rest.before! < db.settings.minRestHours ? "rs-bad" : undefined}>{rest.before} h after {shiftLabel(db, rest.prev)}</span> : "No earlier shift this week"}
            </Fact>
            <Fact k="Rest after">
              {rest?.next ? <span className={rest.after! < db.settings.minRestHours ? "rs-bad" : undefined}>{rest.after} h before {shiftLabel(db, rest.next)}</span> : "No later shift this week"}
            </Fact>
          </div>
          <div className="rs-dw-sub">Qualifications {site.code} needs</div>
          <ul className="rs-quals">
            {quals.map((qq) => {
              const rec = person.quals[qq.id];
              const st = qualState(db, rec, s.start);
              const text =
                st.state === "missing" ? "No evidence on file" : st.state === "expired" ? "Expired " + isoLabel(rec?.expires) : rec?.expires ? (st.state === "expiring" ? "Expires " + isoLabel(rec.expires) : "Valid to " + isoLabel(rec.expires)) : "Does not expire";
              return (
                <li key={qq.id}>
                  <span>{qq.name}</span>
                  <Chip tone={QUAL_TONE[st.state]}>{text}</Chip>
                </li>
              );
            })}
          </ul>
          <div className="rs-dw-sub">Roster checks</div>
          {info.checks.length ? (
            <ul className="rs-cand-flags">
              {info.checks.map((c) => (
                <li key={c.text} className={c.level === "warning" ? "is-warn" : "is-bad"}>{checkWords(c)}</li>
              ))}
            </ul>
          ) : (
            <p className="rs-dw-note">All clear: available, at least {db.settings.minRestHours} h rest either side, within {db.settings.maxWeeklyHours} h, and evidence current for {site.code}.</p>
          )}
        </Card>
      )}

      {!canEdit && <p className="rs-dw-note">Read only. The {role.title} can view the roster; changes need the Roster Administrator or the Director of Operations.</p>}
      {canEdit && !startsLater && (
        <p className="rs-dw-note">{info.past ? "This shift has finished." : "This shift is under way."} Hours and corrections are handled in Attendance, where the original clock records are kept.</p>
      )}

      {startsLater && (!person || (editable && mode === "cover")) && (
        <Card title={person ? "Change officer" : "Find cover"} meta={"Relief officers ranked for " + shiftLabel(db, s)}>
          <AgentLine agent="Roster Assistant" state={ranked[0] && !ranked[0].checks.some((c) => c.level === "conflict") ? "waiting" : "attention"}>
            {ranked[0]
              ? "I checked availability, rest, weekly hours and evidence for everyone in the relief pool. " + ranked[0].person.name + " fits best. Nothing is assigned until you confirm."
              : "No relief officer is free for this shift."}
          </AgentLine>
          <div className="rs-cands">
            {ranked.map((c, i) => (
              <CandidateRow key={c.person.id} db={db} shift={s} c={c} rank={i + 1} primary={i === 0} disabledWhy={roleWhy} onAssign={(pid, note) => assign(pid, note, "assistant")} />
            ))}
          </div>
          {canEdit && (
            <>
              <div className="rs-dw-sub">Or find any officer</div>
              <SearchField value={q} onChange={setQ} placeholder="Name or staff number" />
              {found.length > 0 && (
                <div className="rs-cands">
                  {found.map((c) => (
                    <CandidateRow key={c.person.id} db={db} shift={s} c={c} onAssign={(pid, note) => assign(pid, note, "manual")} />
                  ))}
                </div>
              )}
              {q.trim().length >= 2 && !found.length && <p className="rs-dw-note">No other officer matches "{q.trim()}".</p>}
            </>
          )}
          {person && <div className="rs-confirm-row"><Btn size="sm" variant="ghost" onClick={() => setMode("none")}>Keep {person.first}</Btn></div>}
        </Card>
      )}

      {editable && mode === "none" && (
        <div className="rs-dw-actions">
          <Btn size="sm" onClick={() => setMode("times")}>Amend times</Btn>
          {person && <Btn size="sm" variant="ghost" onClick={() => setMode("unassign")}>Remove {person.first}</Btn>}
        </div>
      )}

      {editable && mode === "unassign" && person && (
        <Card title={"Remove " + person.name}>
          <label className="rs-field">
            <span>Reason (kept on the shift history)</span>
            <textarea className="rs-textarea" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: certified sick leave to Friday" />
          </label>
          <p className="rs-dw-note">The post becomes open and shows in the Roster Assistant's list. Nothing changes for the officer until you publish.</p>
          <div className="rs-confirm-row">
            <Btn size="sm" variant="ghost" onClick={() => setMode("none")}>Cancel</Btn>
            <Btn
              size="sm"
              variant="danger"
              disabled={reason.trim().length < 4}
              onClick={() => {
                unassignShift(s.id, reason.trim());
                setMode("none");
                setReason("");
                setDone(person.name + " removed. The post is open as a draft.");
              }}
            >
              Remove officer
            </Btn>
          </div>
        </Card>
      )}

      {editable && mode === "times" && (
        <Card title="Amend times">
          <div className="rs-times-row">
            <label className="rs-field">
              <span>Start</span>
              <input className="rs-input" type="time" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="rs-field">
              <span>Finish</span>
              <input className="rs-input" type="time" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
            <div className="rs-times-len">{len ? len.toFixed(2).replace(/\.?0+$/, "") + " h" + (newEnd != null && Math.floor(newEnd / DAY) > s.day ? ", finishes next day" : "") : ""}</div>
          </div>
          <label className="rs-field">
            <span>Reason (kept on the shift history)</span>
            <textarea className="rs-textarea" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: client asked for an earlier start" />
          </label>
          {timesWhy && <p className="rs-dw-note">{timesWhy}</p>}
          <div className="rs-confirm-row">
            <Btn size="sm" variant="ghost" onClick={() => setMode("none")}>Cancel</Btn>
            <Btn
              size="sm"
              variant="primary"
              disabled={!timesOk || reason.trim().length < 4}
              onClick={() => {
                amendShiftTimes(s.id, newStart!, newEnd!, reason.trim());
                setMode("none");
                setReason("");
                setDone("Times changed to " + hhmm(newStart!) + " to " + hhmm(newEnd!) + " as a draft.");
              }}
            >
              Save as draft
            </Btn>
          </div>
        </Card>
      )}

      <Card title="Change history" meta={s.amendments.length ? s.amendments.length + " change" + (s.amendments.length === 1 ? "" : "s") : undefined}>
        {s.amendments.length ? (
          <ol className="rs-hist">
            {s.amendments.slice().reverse().map((a, i) => (
              <li key={i}>
                <span>{stamp(a.at)}</span>
                <b>{a.by}</b>
                <p>{a.text}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rs-dw-note">No changes since the roster was issued.</p>
        )}
      </Card>
    </Drawer>
  );
}
