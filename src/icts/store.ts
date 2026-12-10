/* The one shared store for the ICTS workspaces. Session-only, like the rest of the
   template: it resets on reload. Every action writes an audit entry, keeps original
   evidence intact and records who did what. Nothing here talks to a real system. */
import { getPersist, setPersist, usePersist } from "../components/usePersist";
import { buildSeed, P, supervisorReply } from "./seed";
import {
  DAY, ROLES, roleOf, dayLabel, hhmm, eur,
  type Db, type Audit, type Clock, type Case, type CaseDraft, type IntegrationId, type ImportRun, type Module,
  type Person, type Resolution, type RoleId, type Settings, type Shift, type Task,
} from "./model";
import { attendance, attendanceOf, payLines, personOf, siteOf, shiftOf, shiftLabel, sourceClocks, supervisorName, exceptions } from "./derive";

const KEY = "icts:db";
const init = () => buildSeed();

export function useIcts(): Db {
  return usePersist<Db>(KEY, init)[0];
}
export const getDb = (): Db => getPersist<Db>(KEY, init);
/** Low-level: apply a change to the shared db. Page-local mutations use this with withAudit. */
export const write = (fn: (db: Db) => Db) => setPersist<Db>(KEY, (prev) => fn(prev));

/** The signed-in demo persona. */
export const useRole = () => roleOf(useIcts().role);
export const currentRole = () => roleOf(getDb().role);
export const PEOPLE_KEYS = P;
export const joeId = () => P.joe;

/* ── audit ────────────────────────────────────────────────────────────── */
function stampAt(db: Db) {
  const last = db.audit[0]?.at ?? 0;
  return Math.max(db.now, last + 1);
}
export function withAudit(db: Db, e: Omit<Audit, "id" | "at"> & { at?: number }): Db {
  const at = e.at ?? stampAt(db);
  const entry: Audit = { ...e, at, id: "a" + db.seq + "-" + at };
  return { ...db, seq: db.seq + 1, audit: [entry].concat(db.audit) };
}
const me = (db: Db) => roleOf(db.role).person;
export function logAgent(agent: string, module: Module, action: string, target: string, detail?: string) {
  write((db) => withAudit(db, { actor: agent, actorKind: "agent", module, action, target, detail }));
}
export function logPerson(module: Module, action: string, target: string, detail?: string) {
  write((db) => withAudit(db, { actor: me(db), actorKind: "person", module, action, target, detail }));
}

/* ── role ─────────────────────────────────────────────────────────────── */
export function setRole(id: RoleId) {
  write((db) => withAudit({ ...db, role: id }, { actor: roleOf(id).person, actorKind: "person", module: "Agents", action: "Switched workspace", target: roleOf(id).title }));
}
export { ROLES };

/* ── roster ───────────────────────────────────────────────────────────── */
const patchShift = (db: Db, id: string, fn: (s: Shift) => Shift): Db => ({ ...db, shifts: db.shifts.map((s) => (s.id === id ? fn(s) : s)) });

/** Put a person on a shift. Records an amendment; the change stays a draft until published. */
export function assignShift(shiftId: string, personId: string, opts: { via?: "assistant" | "manual" | "journey"; reason?: string } = {}) {
  write((db) => {
    const s = shiftOf(db, shiftId);
    const p = personOf(db, personId);
    if (!s || !p) return db;
    const who = me(db);
    const prev = personOf(db, s.personId);
    const text = (prev ? prev.name + " replaced by " : "Assigned ") + p.name + (opts.reason ? ". " + opts.reason : "");
    let next = patchShift(db, shiftId, (x) => ({ ...x, personId, state: "draft", openReason: undefined, amendments: x.amendments.concat({ at: stampAt(db), by: who, text }) }));
    // Joe's demo shift records exactly twelve hours at the gate (18:58 to 06:58).
    if (personId === P.joe) {
      const site = siteOf(db, s.siteId)!;
      next = { ...next, clockOverride: { ...next.clockOverride, [s.id]: [
        { id: "ck-" + s.id + "-ji", personId, siteId: s.siteId, at: s.start - 2, dir: "in", source: "ID card", reader: site.code + "-GATE-01" },
        { id: "ck-" + s.id + "-jo", personId, siteId: s.siteId, at: s.end - 2, dir: "out", source: "ID card", reader: site.code + "-GATE-02" },
      ] } };
    }
    return withAudit(next, { actor: who, actorKind: "person", module: "Rostering", action: opts.via === "assistant" ? "Confirmed Roster Assistant suggestion" : "Assigned shift", target: shiftLabel(db, s), detail: text });
  });
}
export function unassignShift(shiftId: string, reason: string) {
  write((db) => {
    const s = shiftOf(db, shiftId);
    if (!s || !s.personId) return db;
    const p = personOf(db, s.personId)!;
    const who = me(db);
    const next = patchShift(db, shiftId, (x) => ({ ...x, personId: null, state: "draft", openReason: reason, amendments: x.amendments.concat({ at: stampAt(db), by: who, text: p.name + " removed. " + reason }) }));
    return withAudit(next, { actor: who, actorKind: "person", module: "Rostering", action: "Removed officer from shift", target: shiftLabel(db, s), detail: p.name + ". " + reason });
  });
}
export function addAdhocShift(siteId: string, day: number, kind: "day" | "night", reason: string) {
  let id = "";
  write((db) => {
    const site = siteOf(db, siteId);
    if (!site) return db;
    const start = day * DAY + (kind === "day" ? 7 * 60 : 19 * 60);
    id = "sh-" + site.code.toLowerCase() + "-" + day + kind[0] + "-x" + db.seq;
    const who = me(db);
    const s: Shift = { id, siteId, day, kind, start, end: start + 720, personId: null, state: "draft",
      adhoc: { reason, requestedBy: who, at: stampAt(db) }, openReason: "Ad hoc request, not yet staffed", amendments: [{ at: stampAt(db), by: who, text: "Ad hoc shift created. " + reason }] };
    return withAudit({ ...db, shifts: db.shifts.concat(s) }, { actor: who, actorKind: "person", module: "Rostering", action: "Created ad hoc shift", target: site.code + " · " + dayLabel(day) + " " + kind, detail: reason });
  });
  return id;
}
export function amendShiftTimes(shiftId: string, start: number, end: number, reason: string) {
  write((db) => {
    const s = shiftOf(db, shiftId);
    if (!s) return db;
    const who = me(db);
    const text = "Times changed from " + hhmm(s.start) + " to " + hhmm(s.end) + " → " + hhmm(start) + " to " + hhmm(end) + ". " + reason;
    const next = patchShift(db, shiftId, (x) => ({ ...x, start, end, state: "draft", amendments: x.amendments.concat({ at: stampAt(db), by: who, text }) }));
    return withAudit(next, { actor: who, actorKind: "person", module: "Rostering", action: "Amended shift times", target: shiftLabel(db, s), detail: text });
  });
}
export function publishRoster() {
  write((db) => {
    const drafts = db.shifts.filter((s) => s.state === "draft").length;
    if (!drafts) return db;
    const who = me(db);
    const v = db.rosterVersions.length + 1;
    const next: Db = { ...db, shifts: db.shifts.map((s) => (s.state === "draft" ? { ...s, state: "published" } : s)),
      rosterVersions: db.rosterVersions.concat({ id: "v" + v, label: "Version " + v, publishedAt: stampAt(db), by: who, changes: drafts }) };
    return withAudit(next, { actor: who, actorKind: "person", module: "Rostering", action: "Published roster version " + v, target: "Week 50 roster", detail: drafts + " change" + (drafts === 1 ? "" : "s") + ". Officers notified by text (simulated)." });
  });
}

/* ── attendance ───────────────────────────────────────────────────────── */
/** Ask the site supervisor to confirm the facts. The reply arrives through Teams (simulated). */
export function requestConfirmation(shiftId: string) {
  write((db) => {
    const s = shiftOf(db, shiftId);
    if (!s || db.confirmations[shiftId]) return db;
    const who = me(db);
    const next = { ...db, confirmations: { ...db.confirmations, [shiftId]: { requestedBy: who, at: stampAt(db) } } };
    return withAudit(next, { actor: who, actorKind: "person", module: "Attendance", action: "Asked supervisor to confirm", target: shiftLabel(db, s), detail: "Sent to " + supervisorName(db, s.siteId) + " in Microsoft Teams (simulated)" });
  });
  window.setTimeout(() => {
    write((db) => {
      const c = db.confirmations[shiftId];
      if (!c || c.reply) return db;
      const r = attendanceOf(db, shiftId);
      const s = shiftOf(db, shiftId)!;
      const by = supervisorName(db, s.siteId);
      const text = supervisorReply(r?.issues[0] || "", r?.person?.name || "The officer", siteOf(db, s.siteId)?.code || "");
      const next = { ...db, confirmations: { ...db.confirmations, [shiftId]: { ...c, reply: { by, at: stampAt(db), text } } } };
      return withAudit(next, { actor: by, actorKind: "person", module: "Attendance", action: "Supervisor confirmed", target: shiftLabel(db, s), detail: text });
    });
  }, 1400);
}

/** Resolve an exception. Original records stay; a manual record or a void flag is added beside them. */
export function resolveException(shiftId: string, o: { payableMins: number; note: string; evidence: string[]; addClock?: { dir: "in" | "out"; at: number }; voidIds?: string[]; swapTo?: string; confirmedBy?: string }) {
  write((db) => {
    let s = shiftOf(db, shiftId);
    if (!s) return db;
    const who = me(db);
    let next = db;
    if (o.swapTo && o.swapTo !== s.personId) {
      const from = personOf(db, s.personId);
      const to = personOf(db, o.swapTo)!;
      next = patchShift(next, shiftId, (x) => ({ ...x, personId: o.swapTo!, amendments: x.amendments.concat({ at: stampAt(db), by: who, text: (from ? from.name : "Officer") + " swapped with " + to.name + " (recorded after the shift from clock evidence)" }) }));
      s = shiftOf(next, shiftId)!;
    }
    const added: Clock[] = o.addClock ? [{ id: "ck-" + shiftId + "-m" + db.seq, personId: s.personId!, siteId: s.siteId, at: o.addClock.at, dir: o.addClock.dir, source: "Manual correction", reader: "Entered by " + who }] : [];
    const res: Resolution = { shiftId, at: stampAt(db), by: who, confirmedBy: o.confirmedBy, note: o.note, evidence: o.evidence, payableMins: o.payableMins, added, voided: o.voidIds };
    next = { ...next, resolutions: { ...next.resolutions, [shiftId]: res } };
    const p = personOf(next, s.personId);
    return withAudit(next, { actor: who, actorKind: "person", module: "Attendance", action: "Resolved attendance exception", target: (p ? p.name + " · " : "") + shiftLabel(db, s),
      detail: o.note + " Payable " + (o.payableMins / 60).toFixed(2).replace(/\.?0+$/, "") + " h." + (added.length ? " Manual " + added[0].dir + " at " + hhmm(added[0].at) + " added; original records kept." : "") });
  });
}
export function reopenException(shiftId: string) {
  write((db) => {
    if (!db.resolutions[shiftId]) return db;
    const r = { ...db.resolutions };
    delete r[shiftId];
    const s = shiftOf(db, shiftId)!;
    return withAudit({ ...db, resolutions: r }, { actor: me(db), actorKind: "person", module: "Attendance", action: "Reopened exception", target: shiftLabel(db, s) });
  });
}

/* ── payroll ──────────────────────────────────────────────────────────── */
export function submitLines(personIds: string[]) {
  write((db) => {
    const who = me(db);
    const lines = payLines(db).filter((l) => personIds.includes(l.person.id) && l.status === "Verified");
    if (!lines.length) return db;
    const pay = { ...db.pay };
    lines.forEach((l) => (pay[l.person.id] = { status: "submitted", by: who, at: stampAt(db), mins: l.verifiedMins }));
    const next: Db = { ...db, pay, batch: { ...db.batch, status: "Awaiting final approval", submittedBy: who, submittedAt: stampAt(db) } };
    return withAudit(next, { actor: who, actorKind: "person", module: "Payroll", action: "Submitted lines for final approval", target: db.batch.id,
      detail: lines.length === 1 ? lines[0].person.name + ", " + (lines[0].verifiedMins / 60) + " h" : lines.length + " verified lines" });
  });
}
/** The Payroll Verification Agent queues lines that passed every automated check for the
    one human review left: final approval. It only queues; it never approves or pays. */
export function agentSubmit(personIds: string[], agent = "Payroll Verification Agent") {
  write((db) => {
    const lines = payLines(db).filter((l) => personIds.includes(l.person.id) && l.status === "Verified");
    if (!lines.length) return db;
    const pay = { ...db.pay };
    lines.forEach((l) => (pay[l.person.id] = { status: "submitted", by: agent, at: stampAt(db), mins: l.verifiedMins }));
    const next: Db = { ...db, pay, batch: { ...db.batch, status: "Awaiting final approval", submittedBy: agent, submittedAt: stampAt(db) } };
    return withAudit(next, { actor: agent, actorKind: "agent", module: "Payroll", action: "Queued verified line for final approval", target: db.batch.id,
      detail: lines.map((l) => l.person.name + ", " + hrs1(l.verifiedMins) + " h").join("; ") + ". Roster, ID card, timesheet and Planet all agree." });
  });
}
const hrs1 = (m: number) => (m / 60).toFixed(2).replace(/\.?0+$/, "");
export function approveLines(personIds: string[]) {
  write((db) => {
    const role = roleOf(db.role);
    if (!role.can.approvePay) return db;
    const lines = payLines(db).filter((l) => personIds.includes(l.person.id) && l.status === "Submitted");
    if (!lines.length) return db;
    const pay = { ...db.pay };
    lines.forEach((l) => (pay[l.person.id] = { status: "approved", by: role.person, at: stampAt(db), mins: l.verifiedMins }));
    let next: Db = { ...db, pay };
    const remaining = payLines(next).filter((l) => l.status === "Submitted").length;
    next = { ...next, batch: { ...next.batch, status: remaining ? "Awaiting final approval" : "Approved", approvedBy: role.person, approvedAt: stampAt(db) } };
    const gross = lines.reduce((t, l) => t + l.gross, 0);
    return withAudit(next, { actor: role.person, actorKind: "person", module: "Sign-off", action: "Final approval", target: db.batch.id,
      detail: (lines.length === 1 ? lines[0].person.name : lines.length + " lines") + ", illustrative gross " + eur(gross) + ". Unresolved lines stay open and visible." });
  });
}
export function holdLine(personId: string, note: string) {
  write((db) => {
    const l = payLines(db).find((x) => x.person.id === personId);
    if (!l) return db;
    const who = me(db);
    return withAudit({ ...db, pay: { ...db.pay, [personId]: { status: "held", by: who, at: stampAt(db), note, mins: l.verifiedMins } } },
      { actor: who, actorKind: "person", module: "Payroll", action: "Held line for review", target: l.person.name, detail: note });
  });
}
export function releaseLine(personId: string) {
  write((db) => {
    const pay = { ...db.pay };
    delete pay[personId];
    const p = personOf(db, personId);
    return withAudit({ ...db, pay }, { actor: me(db), actorKind: "person", module: "Payroll", action: "Released line", target: p?.name || personId });
  });
}
export function exportBatch() {
  write((db) => {
    const who = me(db);
    const n = payLines(db).filter((l) => l.status === "Approved").length;
    return withAudit({ ...db, batch: { ...db.batch, status: db.batch.status === "Approved" ? "Exported" : db.batch.status, exportedAt: stampAt(db) } },
      { actor: who, actorKind: "person", module: "Payroll", action: "Exported approved lines (simulated)", target: db.batch.id, detail: n + " approved lines written to a Planet import file. Nothing was sent to a live system." });
  });
}
/** A CSV of approved lines in the shape a Planet import might take. Demo only. */
export function exportCsv(db: Db): string {
  const rows = payLines(db).filter((l) => l.status === "Approved");
  const head = "employee_ref,name,pay_period,verified_hours,rate_eur,illustrative_gross_eur,approved_by";
  return [head].concat(rows.map((l) => [l.person.ref, '"' + l.person.name + '"', "2026-W50", (l.verifiedMins / 60).toFixed(2), l.rate.toFixed(2), l.gross.toFixed(2), '"' + (l.pay?.by || "") + '"'].join(","))).join("\n");
}

/* ── integrations: simulated imports ──────────────────────────────────── */
const nextCut = (db: Db) => {
  // The next scheduled export point: 07:30 or 19:30 after the current cut-off.
  const day = Math.floor(db.clockCutoff / DAY);
  const t = db.clockCutoff - day * DAY;
  return t < 19 * 60 + 30 ? day * DAY + 19 * 60 + 30 : (day + 1) * DAY + 7 * 60 + 30;
};
export const nextClockCut = () => nextCut(getDb());

/** Run a simulated import. Returns the run so the caller can show what happened. */
export function runImport(source: IntegrationId, opts: { cutoff?: number; by?: string } = {}): ImportRun | null {
  let run: ImportRun | null = null;
  write((db) => {
    const who = opts.by || me(db);
    const id = "im-" + source + "-" + db.seq;
    let next: Db = db;
    if (source === "idcard") {
      const cut = opts.cutoff ?? nextCut(db);
      if (cut <= db.clockCutoff) return db;
      const prev = db.clockCutoff;
      const all = db.shifts.flatMap((s) => sourceClocks(db, s));
      const fresh = all.filter((c) => c.at > prev && c.at <= cut);
      const overlap = all.filter((c) => c.at > prev - 60 && c.at <= prev).length; // the file repeats the last hour
      const matched = fresh.filter((c) => db.shifts.some((s) => s.personId === c.personId && c.at >= s.start - 120 && c.at <= s.end + 240)).length;
      const unmatchedNew = fresh.length ? 1 : 0;
      run = { id, source, at: cut, file: "badge_export_" + isoName(cut) + ".csv", records: fresh.length + overlap + unmatchedNew, matched, duplicates: overlap, unmatched: unmatchedNew + (fresh.length - matched), errors: 0, by: who,
        note: "Simulated export. " + overlap + " rows repeated from the previous file were recognised and skipped." };
      next = { ...db, clockCutoff: cut, now: Math.max(db.now, cut), imports: db.imports.concat(run),
        unmatched: unmatchedNew ? db.unmatched.concat({ id: "um-" + db.seq, source, importId: id, at: cut - 95, text: "Badge 40917 at DC-02-GATE-01", detail: "Badge 40917 is not linked to any officer. Likely a temporary card issued at the gate. Link it to a person or dismiss it." }) : db.unmatched };
      const before = exceptions(db).length;
      const after = exceptions(next).length;
      next = withAudit(next, { actor: who, actorKind: "person", module: "Integrations", action: "Imported ID card records (simulated)", target: "To " + dayLabel(Math.floor(cut / DAY)) + " " + hhmm(cut), detail: fresh.length + " new records, " + overlap + " duplicates skipped" });
      next = withAudit(next, { actor: "Attendance Reconciliation Agent", actorKind: "agent", module: "Attendance", action: "Matched new attendance", target: "To " + hhmm(cut) + " " + dayLabel(Math.floor(cut / DAY)), detail: matched + " records matched to the roster. " + Math.max(0, after - before) + " new exception" + (after - before === 1 ? "" : "s") + " for review." });
      return next;
    }
    if (source === "excel") {
      if (db.timesheetCutoff >= db.clockCutoff) return db;
      const n = db.shifts.filter((s) => s.personId && s.end > db.timesheetCutoff && s.end <= db.clockCutoff).length;
      run = { id, source, at: db.clockCutoff + 10, file: "Site timesheets week 50 (to " + dayLabel(Math.floor(db.clockCutoff / DAY)).slice(0, 3) + ").xlsx", records: n, matched: n, duplicates: 0, unmatched: 0, errors: 0, by: who, note: "Simulated workbook upload from 13 site supervisors." };
      next = { ...db, timesheetCutoff: db.clockCutoff, imports: db.imports.concat(run) };
      return withAudit(next, { actor: who, actorKind: "person", module: "Integrations", action: "Uploaded site timesheets (simulated)", target: n + " shifts", detail: "Supervisor sign-off for every completed shift" });
    }
    if (source === "planet") {
      if (db.planetCutoff >= db.clockCutoff) return db;
      const n = db.shifts.filter((s) => s.personId && s.end > db.planetCutoff && s.end <= db.clockCutoff).length;
      run = { id, source, at: db.clockCutoff + 15, file: "planet_shift_export_" + isoName(db.clockCutoff) + ".csv", records: n, matched: n, duplicates: 0, unmatched: 0, errors: 0, by: who, note: "Simulated Planet export. Read only: nothing is written back to Planet." };
      next = { ...db, planetCutoff: db.clockCutoff, imports: db.imports.concat(run) };
      return withAudit(next, { actor: who, actorKind: "person", module: "Integrations", action: "Imported Planet records (simulated)", target: n + " shift pay records" });
    }
    if (source === "articulate") {
      run = { id, source, at: db.now, file: "Articulate360_completions_" + isoName(db.now) + ".csv", records: 41, matched: 40, duplicates: 1, unmatched: 0, errors: 0, by: who, note: "Simulated completion export. 1 completion already on file was skipped." };
      return withAudit({ ...db, imports: db.imports.concat(run) }, { actor: who, actorKind: "person", module: "Integrations", action: "Imported Articulate 360 completions (simulated)", target: "41 records" });
    }
    run = { id, source, at: db.now, file: "HR letters library (SharePoint, simulated)", records: 18, matched: 18, duplicates: 0, unmatched: 0, errors: 0, by: who };
    return withAudit({ ...db, imports: db.imports.concat(run) }, { actor: who, actorKind: "person", module: "Integrations", action: "Refreshed Microsoft 365 documents (simulated)", target: "18 templates" });
  });
  return run;
}
const isoName = (m: number) => {
  const d = new Date(Date.UTC(2026, 11, 7) + m * 60000);
  return d.toISOString().slice(0, 10) + "_" + hhmm(m).replace(":", "");
};
export function resolveUnmatched(id: string, note: string) {
  write((db) => {
    const u = db.unmatched.find((x) => x.id === id);
    if (!u || u.resolved) return db;
    const who = me(db);
    return withAudit({ ...db, unmatched: db.unmatched.map((x) => (x.id === id ? { ...x, resolved: { by: who, at: stampAt(db), note } } : x)) },
      { actor: who, actorKind: "person", module: "Integrations", action: "Reconciled unmatched record", target: u.text, detail: note });
  });
}

/* ── HR ───────────────────────────────────────────────────────────────── */
export function updateCase(id: string, patch: Partial<Case>, action?: string) {
  write((db) => {
    const c = db.cases.find((x) => x.id === id);
    if (!c) return db;
    const next = { ...db, cases: db.cases.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
    return action ? withAudit(next, { actor: me(db), actorKind: "person", module: "HR", action, target: c.ref, detail: patch.status ? "Status: " + patch.status : undefined }) : next;
  });
}
export function addCaseNote(id: string, text: string, kind: "note" | "agent" | "system" = "note", by?: string) {
  write((db) => {
    const c = db.cases.find((x) => x.id === id);
    if (!c) return db;
    const author = by || me(db);
    const next = { ...db, cases: db.cases.map((x) => (x.id === id ? { ...x, notes: x.notes.concat({ at: stampAt(db), by: author, text, kind }) } : x)) };
    return withAudit(next, { actor: author, actorKind: kind === "agent" ? "agent" : "person", module: "HR", action: kind === "agent" ? "Added investigation summary" : "Added case note", target: c.ref });
  });
}
export function saveDraft(id: string, draft: Omit<CaseDraft, "by" | "at" | "status">, submit = false) {
  write((db) => {
    const c = db.cases.find((x) => x.id === id);
    if (!c) return db;
    const who = me(db);
    const d: CaseDraft = { ...draft, status: "Draft", by: who, at: stampAt(db) };
    const next = { ...db, cases: db.cases.map((x) => (x.id === id ? { ...x, draft: d, status: submit ? "Awaiting approval" as const : x.status === "New" ? "In progress" as const : x.status } : x)) };
    return withAudit(next, { actor: who, actorKind: "person", module: "HR", action: submit ? "Sent draft for approval" : "Saved draft", target: c.ref, detail: d.title });
  });
}
export function approveDraft(id: string) {
  write((db) => {
    const c = db.cases.find((x) => x.id === id);
    if (!c || !c.draft) return db;
    const who = me(db);
    const next = { ...db, cases: db.cases.map((x) => (x.id === id ? { ...x, draft: { ...x.draft!, status: "Approved" as const, approvedBy: who, approvedAt: stampAt(db) } } : x)) };
    return withAudit(next, { actor: who, actorKind: "person", module: "HR", action: "Approved document", target: c.ref, detail: c.draft.title + ". Internal record only: nothing was sent externally." });
  });
}
export function resolveCase(id: string, outcome: string) {
  write((db) => {
    const c = db.cases.find((x) => x.id === id);
    if (!c) return db;
    const who = me(db);
    const next = { ...db, cases: db.cases.map((x) => (x.id === id ? { ...x, status: "Resolved" as const, outcome, notes: x.notes.concat({ at: stampAt(db), by: who, text: "Resolved: " + outcome, kind: "system" as const }) } : x)) };
    return withAudit(next, { actor: who, actorKind: "person", module: "HR", action: "Resolved case", target: c.ref, detail: outcome });
  });
}
export function createCase(c: Omit<Case, "id" | "ref" | "opened" | "notes">) {
  let id = "";
  write((db) => {
    id = "c" + (500 + db.seq);
    const ref = "HR-2026-0" + (419 + db.cases.filter((x) => +x.id.slice(1) >= 500).length);
    const next = { ...db, cases: ([{ ...c, id, ref, opened: stampAt(db), notes: [] }] as Case[]).concat(db.cases) };
    return withAudit(next, { actor: me(db), actorKind: "person", module: "HR", action: "Opened case", target: ref, detail: c.subject });
  });
  return id;
}

/* ── training and tasks ───────────────────────────────────────────────── */
export function recordCompletion(personId: string, qualId: string, completedIso: string, evidence: string) {
  write((db) => {
    const p = personOf(db, personId);
    const q = db.quals.find((x) => x.id === qualId);
    if (!p || !q) return db;
    const [y, m, d] = completedIso.split("-").map(Number);
    const expires = q.validityMonths ? new Date(Date.UTC(y, m - 1 + q.validityMonths, d)).toISOString().slice(0, 10) : undefined;
    const people = db.people.map((x) => (x.id === personId ? { ...x, quals: { ...x.quals, [qualId]: { completed: completedIso, expires, evidence, source: q.source } } } : x));
    const tasks = db.tasks.map((t) => (t.personId === personId && t.qualId === qualId && t.status === "Open" ? { ...t, status: "Done" as const } : t));
    return withAudit({ ...db, people, tasks }, { actor: me(db), actorKind: "person", module: "Training", action: "Recorded completion", target: p.name + " · " + q.name, detail: "Evidence: " + evidence });
  });
}
export function createTask(t: Omit<Task, "id" | "created" | "status">, actor?: { name: string; kind: "agent" | "person" }) {
  let id = "";
  write((db) => {
    id = "t" + (100 + db.seq);
    const next = { ...db, tasks: ([{ ...t, id, created: stampAt(db), status: "Open" }] as Task[]).concat(db.tasks) };
    return withAudit(next, { actor: actor?.name || me(db), actorKind: actor?.kind || "person", module: t.source as Module, action: "Created follow-up task", target: t.title, detail: "Owner: " + t.owner });
  });
  return id;
}
export function completeTask(id: string) {
  write((db) => {
    const t = db.tasks.find((x) => x.id === id);
    if (!t || t.status === "Done") return db;
    return withAudit({ ...db, tasks: db.tasks.map((x) => (x.id === id ? { ...x, status: "Done" as const } : x)) }, { actor: me(db), actorKind: "person", module: t.source as Module, action: "Completed task", target: t.title });
  });
}

/* ── people and settings ──────────────────────────────────────────────── */
export function updatePerson(id: string, patch: Partial<Person>, what: string) {
  write((db) => {
    const p = personOf(db, id);
    if (!p) return db;
    return withAudit({ ...db, people: db.people.map((x) => (x.id === id ? { ...x, ...patch } : x)) }, { actor: me(db), actorKind: "person", module: "Personnel", action: "Edited record", target: p.name, detail: what });
  });
}
export function updateSettings(patch: Partial<Settings>) {
  write((db) => withAudit({ ...db, settings: { ...db.settings, ...patch } }, { actor: me(db), actorKind: "person", module: "Rostering", action: "Changed working-time settings", target: "Settings", detail: Object.entries(patch).map(([k, v]) => k + " = " + v).join(", ") }));
}
export function resetDemo() {
  setPersist<Db>(KEY, buildSeed());
}

/* ── Joe Bloggs: the roster-to-payroll journey ────────────────────────── */
export const JOE_SHIFT = "sh-dc-05-2n2";
export function joeProgress(db: Db) {
  const s = shiftOf(db, JOE_SHIFT)!;
  const r = attendanceOf(db, JOE_SHIFT);
  const line = payLines(db).find((l) => l.person.id === P.joe) || null;
  const assigned = s.personId === P.joe;
  const published = assigned && s.state === "published";
  const clocked = assigned && !!r && r.clocks.filter((c) => c.personId === P.joe).length >= 2 && s.end <= db.now;
  const matched = clocked && !!r && (r.state === "matched" || r.state === "awaiting") && !r.issues.length;
  const timesheet = matched && !!r?.timesheet;
  const planet = timesheet && !!r?.planet;
  const verified = planet && !!line && line.status !== "Exception" && line.status !== "Awaiting data";
  const submitted = verified && (line!.status === "Submitted" || line!.status === "Approved");
  const approved = submitted && line!.status === "Approved";
  return { shift: s, row: r, line, assigned, published, clocked, matched, timesheet, planet, verified, submitted, approved };
}
export const stillOpen = (db: Db) => attendance(db).filter((r) => r.state === "exception").length;
