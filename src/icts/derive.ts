/* The reconciliation engine. Pure functions over the shared records, memoised per
   database snapshot, so every workspace counts the same thing the same way.
   Four sources are joined per shift: the published roster, ID card clock records,
   the supervisor's timesheet and the Planet pay record. */
import {
  DAY, hash, isoToMin, isoLabel, ISSUE_TEXT, STAGES,
  type Db, type Shift, type Site, type Person, type Clock, type Timesheet, type PlanetRec, type IssueKind,
  type Resolution, type Qual, type QualRecord, type Case, type PayStatus,
} from "./model";

const memo = new WeakMap<Db, Map<string, unknown>>();
function cached<T>(db: Db, key: string, make: () => T): T {
  let m = memo.get(db);
  if (!m) memo.set(db, (m = new Map()));
  if (!m.has(key)) m.set(key, make());
  return m.get(key) as T;
}

/* ── lookups ──────────────────────────────────────────────────────────── */
export const idx = (db: Db) =>
  cached(db, "idx", () => {
    const people = new Map(db.people.map((p) => [p.id, p]));
    const sites = new Map(db.sites.map((s) => [s.id, s]));
    const shifts = new Map(db.shifts.map((s) => [s.id, s]));
    const byPerson = new Map<string, Shift[]>();
    db.shifts.forEach((s) => {
      if (!s.personId) return;
      const l = byPerson.get(s.personId) || [];
      l.push(s);
      byPerson.set(s.personId, l);
    });
    byPerson.forEach((l) => l.sort((a, b) => a.start - b.start));
    return { people, sites, shifts, byPerson };
  });
export const personOf = (db: Db, id?: string | null) => (id ? idx(db).people.get(id) || null : null);
export const siteOf = (db: Db, id?: string | null) => (id ? idx(db).sites.get(id) || null : null);
export const shiftOf = (db: Db, id?: string | null) => (id ? idx(db).shifts.get(id) || null : null);
export const shiftsOf = (db: Db, personId: string) => idx(db).byPerson.get(personId) || [];
export const supervisorName = (db: Db, siteId: string) => {
  const s = siteOf(db, siteId);
  const p = s ? personOf(db, s.supervisorId) : null;
  return p ? p.name : (s ? s.code + " supervisor" : "Site supervisor");
};
export const shiftLabel = (db: Db, s: Shift) => {
  const site = siteOf(db, s.siteId);
  return (site ? site.code : "") + " · " + ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][s.day] + " " + (s.kind === "day" ? "day" : "night");
};

/* ── the four sources for one shift ───────────────────────────────────── */
/** The swipes the ID card system holds (or will hold) for a shift. Ordinary shifts follow
    a steady pattern: in a few minutes early, out a few minutes after relief. */
export function sourceClocks(db: Db, s: Shift): Clock[] {
  if (db.clockOverride[s.id]) return db.clockOverride[s.id];
  if (!s.personId) return [];
  const site = siteOf(db, s.siteId)!;
  const h = hash(s.id + s.personId);
  const early = 1 + (h % 9);
  const late = (h >> 4) % 8;
  return [
    { id: "ck-" + s.id + "-i", personId: s.personId, siteId: s.siteId, at: s.start - early, dir: "in", source: "ID card", reader: site.code + "-GATE-01" },
    { id: "ck-" + s.id + "-o", personId: s.personId, siteId: s.siteId, at: s.end + late, dir: "out", source: "ID card", reader: site.code + "-GATE-02" },
  ];
}
/** Clock records imported so far, with any manual corrections added beside them. */
export function clocksFor(db: Db, s: Shift): Clock[] {
  const res = db.resolutions[s.id];
  const voided = new Set(res?.voided || []);
  const base = sourceClocks(db, s)
    .filter((c) => c.at <= db.clockCutoff)
    .map((c) => (voided.has(c.id) ? { ...c, voided: { by: res!.by, at: res!.at, reason: "Duplicate swipe" } } : c));
  return base.concat(res?.added || []).sort((a, b) => a.at - b.at);
}
export function timesheetFor(db: Db, s: Shift): Timesheet | null {
  if (!s.personId || s.end > db.timesheetCutoff) return null;
  const o = db.timesheetOverride[s.id] || {};
  return { shiftId: s.id, personId: o.personId || s.personId, minutes: o.minutes ?? s.end - s.start, breakMins: o.breakMins ?? db.settings.breakMins, by: supervisorName(db, s.siteId), note: o.note };
}
export function planetFor(db: Db, s: Shift): PlanetRec | null {
  if (!s.personId || s.end > db.planetCutoff) return null;
  const p = personOf(db, s.personId)!;
  const site = siteOf(db, s.siteId)!;
  const o = db.planetOverride[s.id] || {};
  return { shiftId: s.id, personId: s.personId, siteCode: o.siteCode || site.code, hours: o.hours ?? (s.end - s.start - db.settings.breakMins) / 60, rate: o.rate ?? p.rate, payCode: o.payCode || "BASIC" };
}

/* ── attendance ───────────────────────────────────────────────────────── */
export type AttState = "upcoming" | "on-shift" | "open" | "matched" | "awaiting" | "exception" | "resolved";
export interface AttRow {
  shift: Shift;
  site: Site;
  person: Person | null;
  state: AttState;
  clocks: Clock[];
  /** swipes at this post by someone other than the rostered officer */
  foreign: Clock[];
  inAt: number | null;
  outAt: number | null;
  recordedMins: number | null;
  scheduledMins: number;
  breakMins: number;
  timesheet: Timesheet | null;
  planet: PlanetRec | null;
  issues: IssueKind[];
  /** source data still to arrive (not an exception) */
  awaiting: ("clock" | "timesheet" | "planet")[];
  /** hours the clock records support, before anyone confirms anything */
  clockPayable: number | null;
  payableMins: number | null;
  resolution?: Resolution;
  confirmation?: Db["confirmations"][string];
}

export function attendanceFor(db: Db, s: Shift): AttRow {
  const site = siteOf(db, s.siteId)!;
  const person = personOf(db, s.personId);
  const tol = db.settings.clockToleranceMins;
  const brk = db.settings.breakMins;
  const all = clocksFor(db, s);
  const live = all.filter((c) => !c.voided);
  const own = live.filter((c) => c.personId === s.personId);
  const foreign = live.filter((c) => c.personId !== s.personId);
  const ins = own.filter((c) => c.dir === "in");
  const outs = own.filter((c) => c.dir === "out");
  const inAt = ins.length ? ins[0].at : null;
  const outAt = outs.length ? outs[outs.length - 1].at : null;
  const row: AttRow = {
    shift: s, site, person, state: "upcoming", clocks: all, foreign, inAt, outAt,
    recordedMins: inAt != null && outAt != null ? outAt - inAt : null,
    scheduledMins: s.end - s.start, breakMins: brk,
    timesheet: timesheetFor(db, s), planet: planetFor(db, s),
    issues: [], awaiting: [], clockPayable: null, payableMins: null,
    resolution: db.resolutions[s.id], confirmation: db.confirmations[s.id],
  };
  if (!s.personId) {
    row.state = "open";
    return row;
  }
  if (s.start > db.now) return row;
  if (s.end > db.now) {
    row.state = "on-shift";
    return row;
  }
  // Completed shift: reconcile.
  if (s.end > db.clockCutoff) row.awaiting.push("clock");
  if (!row.timesheet) row.awaiting.push("timesheet");
  if (!row.planet) row.awaiting.push("planet");
  const issues: IssueKind[] = [];
  if (!row.awaiting.includes("clock")) {
    if (!own.length && foreign.length) issues.push("roster-amended");
    else {
      if (!ins.length) issues.push("missing-in");
      if (!outs.length) issues.push("missing-out");
      if (ins.length > 1) issues.push("duplicate");
    }
    if (inAt != null && outAt != null) {
      const from = inAt <= s.start + tol ? s.start : inAt;
      const to = outAt >= s.end - tol && outAt <= s.end + 30 ? s.end : outAt;
      row.clockPayable = Math.max(0, to - from - brk);
      if (outAt > s.end + 30) issues.push("overtime");
      else if (inAt > s.start + tol || outAt < s.end - tol) issues.push("short");
    }
  }
  const clean = !issues.length && row.clockPayable != null;
  if (row.timesheet && clean && Math.abs(row.timesheet.minutes - (s.end - s.start)) > tol) issues.push("timesheet-mismatch");
  if (row.planet && row.clockPayable != null && person) {
    if (Math.abs(row.planet.hours * 60 - row.clockPayable) > 1) issues.push("planet-mismatch");
    if (Math.abs(row.planet.rate - person.rate) > 0.001) issues.push("planet-rate");
  }
  row.issues = issues;
  if (row.resolution) {
    row.state = "resolved";
    row.payableMins = row.resolution.payableMins;
  } else if (issues.length) {
    row.state = "exception";
  } else if (row.awaiting.length) {
    row.state = "awaiting";
    row.payableMins = row.clockPayable;
  } else {
    row.state = "matched";
    row.payableMins = row.clockPayable;
  }
  return row;
}

export const attendance = (db: Db) => cached(db, "att", () => db.shifts.map((s) => attendanceFor(db, s)));
export const attendanceOf = (db: Db, shiftId: string) => attendance(db).find((r) => r.shift.id === shiftId) || null;
export const exceptions = (db: Db) =>
  cached(db, "exc", () => attendance(db).filter((r) => r.state === "exception").sort((a, b) => a.shift.end - b.shift.end));
export const resolvedRows = (db: Db) => cached(db, "res", () => attendance(db).filter((r) => r.state === "resolved"));

/** What the reconciliation proposes as payable once a supervisor confirms, for an exception. */
export function proposedPayable(db: Db, r: AttRow): number {
  const brk = db.settings.breakMins;
  const s = r.shift;
  if (r.issues.includes("overtime") && r.timesheet) return r.timesheet.minutes - brk;
  if (r.issues.includes("short") && r.outAt != null) return Math.max(0, r.outAt - s.start - brk);
  return s.end - s.start - brk;
}

/** One line of plain explanation for an exception. */
export function explain(db: Db, r: AttRow): string {
  const who = r.person ? r.person.first : "The officer";
  const k = r.issues[0];
  if (!k) return "All four sources agree.";
  const s = r.shift;
  switch (k) {
    case "missing-out": return who + " clocked in at " + hhmmS(r.inAt) + ". No clock-out followed, so recorded hours can't be calculated.";
    case "missing-in": return who + " clocked out at " + hhmmS(r.outAt) + " but no clock-in was recorded for the shift.";
    case "duplicate": return who + " has two clock-ins " + (r.clocks.filter((c) => c.dir === "in").length > 1 ? Math.abs(r.clocks.filter((c) => c.dir === "in")[1].at - r.clocks.filter((c) => c.dir === "in")[0].at) : 0) + " minutes apart. Counting both would double the shift start.";
    case "overtime": return who + " clocked out at " + hhmmS(r.outAt) + ", " + Math.round(((r.outAt || 0) - s.end) / 6) / 10 + " h after the rostered finish, with no approved amendment.";
    case "short": return who + " clocked out at " + hhmmS(r.outAt) + ", before the rostered finish of " + hhmmS(s.end) + ".";
    case "roster-amended": {
      const f = r.foreign[0] ? personOf(db, r.foreign[0].personId) : null;
      return (f ? f.name : "Another officer") + " clocked in and out for this post. " + (r.person ? r.person.name : "The rostered officer") + " has no records.";
    }
    case "timesheet-mismatch": return "The supervisor's timesheet says " + hm2(r.timesheet?.minutes || 0) + "; the clock records show the full " + hm2(s.end - s.start) + ".";
    case "planet-mismatch": return "Planet holds " + (r.planet?.hours ?? 0) + " h. The clock records support " + ((r.clockPayable || 0) / 60).toFixed(2).replace(/\.?0+$/, "") + " h payable.";
    case "planet-rate": return "Planet pays €" + r.planet?.rate.toFixed(2) + " an hour. The configured contract rate is €" + r.person?.rate.toFixed(2) + ".";
  }
  return ISSUE_TEXT[k as IssueKind].why;
}
const hhmmS = (m: number | null) => (m == null ? "--:--" : String(Math.floor((((m % DAY) + DAY) % DAY) / 60)).padStart(2, "0") + ":" + String(((m % 60) + 60) % 60).padStart(2, "0"));
const hm2 = (m: number) => Math.floor(m / 60) + "h" + (m % 60 ? " " + String(m % 60).padStart(2, "0") + "m" : "");

/* ── payroll ──────────────────────────────────────────────────────────── */
export type LineStatus = "Exception" | "Awaiting data" | "Verified" | "Submitted" | "Approved" | "Held";
export interface PayLine {
  person: Person;
  rows: AttRow[];
  scheduledMins: number;
  recordedMins: number;
  verifiedMins: number;
  /** minutes still held behind an exception or missing data */
  pendingMins: number;
  rate: number;
  gross: number;
  /** verified payable hours minus rostered payable hours, in minutes */
  varianceMins: number;
  /** how many of the six stages the line has passed */
  stage: number;
  status: LineStatus;
  openIssues: { shiftId: string; kind: IssueKind }[];
  resolvedCount: number;
  evidence: number;
  pay?: Db["pay"][string];
  /** approved before, and the verified hours have since changed */
  changed: boolean;
  autoMatched: boolean;
}

export const payLines = (db: Db) =>
  cached(db, "pay", () => {
    const att = attendance(db).filter((r) => r.person && r.shift.end <= db.now);
    const by = new Map<string, AttRow[]>();
    att.forEach((r) => {
      const l = by.get(r.person!.id) || [];
      l.push(r);
      by.set(r.person!.id, l);
    });
    const lines: PayLine[] = [];
    by.forEach((rows, pid) => {
      const person = personOf(db, pid)!;
      const brk = db.settings.breakMins;
      const scheduledMins = rows.reduce((t, r) => t + r.scheduledMins, 0);
      const recordedMins = rows.reduce((t, r) => t + (r.recordedMins || 0), 0);
      const ok = rows.filter((r) => r.state === "matched" || r.state === "resolved");
      const verifiedMins = ok.reduce((t, r) => t + (r.payableMins || 0), 0);
      const pendingRows = rows.filter((r) => r.state !== "matched" && r.state !== "resolved");
      const pendingMins = pendingRows.reduce((t, r) => t + r.scheduledMins - brk, 0);
      const openIssues = rows.filter((r) => r.state === "exception").flatMap((r) => r.issues.map((kind) => ({ shiftId: r.shift.id, kind })));
      const awaiting = rows.some((r) => r.state === "awaiting");
      const pay = db.pay[pid];
      const changed = !!pay && pay.status === "approved" && pay.mins !== verifiedMins;
      const s1 = rows.every((r) => r.shift.state === "published") && !openIssues.some((i) => ISSUE_TEXT[i.kind].stage === 1);
      const s2 = s1 && !openIssues.some((i) => ISSUE_TEXT[i.kind].stage === 2) && !rows.some((r) => r.awaiting.includes("clock"));
      const s3 = s2 && !rows.some((r) => r.awaiting.includes("timesheet")) && !openIssues.some((i) => ISSUE_TEXT[i.kind].stage === 3);
      const s4 = s3 && !rows.some((r) => r.awaiting.includes("planet")) && !openIssues.some((i) => ISSUE_TEXT[i.kind].stage === 4);
      const s5 = s4 && !openIssues.length;
      const s6 = s5 && pay?.status === "approved" && !changed;
      const stage = [s1, s2, s3, s4, s5, s6].filter(Boolean).length;
      let status: LineStatus;
      if (openIssues.length) status = "Exception";
      else if (awaiting) status = "Awaiting data";
      else if (pay && !changed && pay.mins === verifiedMins) status = pay.status === "approved" ? "Approved" : pay.status === "held" ? "Held" : "Submitted";
      else if (pay?.status === "held") status = "Held";
      else status = "Verified";
      const evidence = rows.reduce((t, r) => t + r.clocks.length + (r.timesheet ? 1 : 0) + (r.planet ? 1 : 0) + (r.resolution ? r.resolution.evidence.length : 0), 0);
      lines.push({
        person, rows, scheduledMins, recordedMins, verifiedMins, pendingMins, rate: person.rate,
        gross: Math.round((verifiedMins / 60) * person.rate * 100) / 100,
        varianceMins: verifiedMins - ok.reduce((t, r) => t + r.scheduledMins - brk, 0),
        stage, status, openIssues, resolvedCount: rows.filter((r) => r.state === "resolved").length, evidence, pay, changed,
        autoMatched: rows.every((r) => r.state === "matched"),
      });
    });
    const rank: Record<LineStatus, number> = { Exception: 0, Held: 1, "Awaiting data": 2, Verified: 3, Submitted: 4, Approved: 5 };
    return lines.sort((a, b) => rank[a.status] - rank[b.status] || a.person.last.localeCompare(b.person.last));
  });
export const payLineOf = (db: Db, personId: string) => payLines(db).find((l) => l.person.id === personId) || null;

export const payrollSummary = (db: Db) =>
  cached(db, "paysum", () => {
    const lines = payLines(db);
    const c = (s: LineStatus) => lines.filter((l) => l.status === s).length;
    const verifiedMins = lines.reduce((t, l) => t + l.verifiedMins, 0);
    const gross = lines.reduce((t, l) => t + l.gross, 0);
    const ready = c("Verified") + c("Submitted") + c("Approved");
    const stageCounts = STAGES.map((_, i) => lines.filter((l) => l.stage > i).length);
    return {
      lines: lines.length, exception: c("Exception"), awaiting: c("Awaiting data"), verified: c("Verified"),
      submitted: c("Submitted"), approved: c("Approved"), held: c("Held"),
      autoMatched: lines.filter((l) => l.autoMatched).length,
      ready, readiness: lines.length ? Math.round((ready / lines.length) * 100) : 0,
      verifiedMins, gross: Math.round(gross * 100) / 100, stageCounts,
      exceptionShifts: exceptions(db).length,
    };
  });

/* ── coverage ─────────────────────────────────────────────────────────── */
export const coverage = (db: Db) =>
  cached(db, "cov", () => {
    const all = db.shifts;
    const open = all.filter((s) => !s.personId).sort((a, b) => a.start - b.start);
    const upcomingOpen = open.filter((s) => s.end > db.now);
    const perDay = Array.from({ length: 7 }, (_, d) => {
      const day = all.filter((s) => s.day === d);
      return { day: d, required: day.length, filled: day.filter((s) => s.personId).length };
    });
    const perSite = db.sites.map((site) => {
      const ss = all.filter((s) => s.siteId === site.id);
      return { site, required: ss.length, filled: ss.filter((s) => s.personId).length, open: ss.filter((s) => !s.personId && s.end > db.now).length };
    });
    const filled = all.length - open.length;
    return { required: all.length, filled, pct: Math.round((filled / all.length) * 1000) / 10, open: upcomingOpen, perDay, perSite,
      drafts: all.filter((s) => s.state === "draft").length, adhoc: all.filter((s) => s.adhoc).length };
  });

/* ── training ─────────────────────────────────────────────────────────── */
export type QualState = "valid" | "expiring" | "expired" | "missing";
export const todayIso = (db: Db) => {
  const d = new Date(Date.UTC(2026, 11, 7) + Math.floor(db.now / DAY) * DAY * 60000);
  return d.toISOString().slice(0, 10);
};
export function qualState(db: Db, rec: QualRecord | undefined, at?: number): { state: QualState; days: number | null } {
  if (!rec || !rec.completed) return { state: "missing", days: null };
  if (!rec.expires) return { state: "valid", days: null };
  const ref = at ?? Math.floor(db.now / DAY) * DAY;
  const days = Math.floor((isoToMin(rec.expires) - ref) / DAY);
  if (days < 0) return { state: "expired", days };
  if (days <= db.settings.expiryWarnDays) return { state: "expiring", days };
  return { state: "valid", days };
}
/** The qualifications a person needs: their site's, or for relief officers, the common set plus DC and aviation. */
export function requiredQuals(db: Db, p: Person): Qual[] {
  const site = siteOf(db, p.siteId);
  const ids = site ? site.requires : ["psa", "induction", "dp", "manual", "dcaccess", "avsec"];
  return db.quals.filter((q) => ids.includes(q.id));
}
export const trainingRows = (db: Db) =>
  cached(db, "train", () =>
    db.people.map((p) => {
      const quals = requiredQuals(db, p).map((q) => ({ qual: q, rec: p.quals[q.id], ...qualState(db, p.quals[q.id]) }));
      const worst = quals.some((q) => q.state === "expired") ? "expired" : quals.some((q) => q.state === "missing") ? "missing" : quals.some((q) => q.state === "expiring") ? "expiring" : "valid";
      const rostered = shiftsOf(db, p.id).filter((s) => s.end > db.now);
      return { person: p, quals, worst: worst as QualState, rostered };
    }),
  );
export const trainingSummary = (db: Db) =>
  cached(db, "trainsum", () => {
    const rows = trainingRows(db);
    const recs = rows.flatMap((r) => r.quals);
    const c = (s: QualState) => recs.filter((q) => q.state === s).length;
    const flagged = rows.filter((r) => r.worst !== "valid");
    const rosterFlags = flagged.filter((r) => r.rostered.some((s) => rosterChecks(db, r.person.id, s.id, true).some((x) => x.kind === "qual" && (x.level === "review" || x.level === "conflict"))));
    return { records: recs.length, valid: c("valid"), expiring: c("expiring"), expired: c("expired"), missing: c("missing"),
      completion: Math.round((c("valid") + c("expiring")) / recs.length * 1000) / 10, flaggedPeople: flagged.length, rosterFlags: rosterFlags.length };
  });

/* ── roster checks ────────────────────────────────────────────────────── */
export interface Check { level: "conflict" | "review" | "warning" | "ok"; kind: "availability" | "overlap" | "rest" | "hours" | "qual" | "info"; text: string }
/** Everything a roster administrator should see before putting this person on this shift.
    `existing` = the person is already on it (checks run without counting it twice). */
export function rosterChecks(db: Db, personId: string, shiftId: string, existing = false): Check[] {
  const p = personOf(db, personId);
  const s = shiftOf(db, shiftId);
  if (!p || !s) return [];
  const out: Check[] = [];
  const site = siteOf(db, s.siteId)!;
  const avail = p.availability[s.day];
  if (avail === "leave") out.push({ level: "conflict", kind: "availability", text: (p.leave?.type || "Leave") + " on " + ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][s.day] });
  else if (avail === "unavailable") out.push({ level: "conflict", kind: "availability", text: "Marked unavailable on " + ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][s.day] });
  const others = shiftsOf(db, p.id).filter((x) => x.id !== s.id);
  const rest = db.settings.minRestHours * 60;
  others.forEach((o) => {
    if (o.start < s.end && s.start < o.end) out.push({ level: "conflict", kind: "overlap", text: "Already rostered " + shiftLabel(db, o) + " (overlaps)" });
    else {
      const gap = o.end <= s.start ? s.start - o.end : o.start - s.end;
      if (gap < rest) out.push({ level: "conflict", kind: "rest", text: "Only " + Math.round(gap / 60) + " h rest next to " + shiftLabel(db, o) + " (minimum " + db.settings.minRestHours + " h)" });
    }
  });
  const weekMins = others.reduce((t, o) => t + o.end - o.start, 0) + (s.end - s.start);
  if (weekMins / 60 > db.settings.maxWeeklyHours) out.push({ level: "warning", kind: "hours", text: Math.round(weekMins / 60) + " h this week, above the " + db.settings.maxWeeklyHours + " h working-time setting" });
  site.requires.forEach((qid) => {
    const q = db.quals.find((x) => x.id === qid)!;
    const st = qualState(db, p.quals[qid], s.start);
    if (st.state === "missing") out.push({ level: "review", kind: "qual", text: q.name + ": no evidence on file" });
    else if (st.state === "expired") out.push({ level: "review", kind: "qual", text: q.name + ": evidence expired " + isoLabel(p.quals[qid].expires) });
    else {
      const days = Math.floor((isoToMin(p.quals[qid].expires || "2999-01-01") - Math.floor(db.now / DAY) * DAY) / DAY);
      if (p.quals[qid].expires && days <= db.settings.expiryWarnDays) out.push({ level: "warning", kind: "qual", text: q.name + ": expires in " + days + " days" });
    }
  });
  if (!existing && p.siteId && p.siteId !== s.siteId) out.push({ level: "ok", kind: "info", text: "Home site is " + (siteOf(db, p.siteId)?.code || "") });
  return out;
}
export const weekHours = (db: Db, personId: string) => shiftsOf(db, personId).reduce((t, s) => t + s.end - s.start, 0) / 60;

/** Relief officers ranked for an open shift, with the reasons. Nothing is assigned here. */
export function suggestCover(db: Db, shiftId: string) {
  const s = shiftOf(db, shiftId);
  if (!s) return [];
  const site = siteOf(db, s.siteId)!;
  return db.people
    .filter((p) => p.relief)
    .map((p) => {
      const checks = rosterChecks(db, p.id, s.id);
      const conflicts = checks.filter((c) => c.level === "conflict");
      const reviews = checks.filter((c) => c.level === "review");
      const warnings = checks.filter((c) => c.level === "warning");
      const hrs = weekHours(db, p.id);
      const score = conflicts.length * 100 + reviews.length * 20 + warnings.length * 8 + hrs / 12;
      const why: string[] = [];
      if (!conflicts.length) why.push("Available " + ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][s.day]);
      why.push(Math.round(hrs) + " h rostered this week");
      if (!reviews.length && !checks.some((c) => c.kind === "qual")) why.push("All evidence current for " + site.code);
      const prev = shiftsOf(db, p.id).filter((o) => o.end <= s.start).pop();
      if (prev && !conflicts.length) why.push(Math.round((s.start - prev.end) / 60) + " h rest after " + shiftLabel(db, prev));
      return { person: p, checks, conflicts, reviews, warnings, hrs, score, why };
    })
    .sort((a, b) => a.score - b.score);
}

/* ── HR ───────────────────────────────────────────────────────────────── */
export const openCases = (db: Db) => db.cases.filter((c) => c.status !== "Resolved");
export const overdueCases = (db: Db) => openCases(db).filter((c) => c.due < db.now);
export const caseLinksPay = (c: Case) => !!c.links.payroll;

/* ── approvals queue: every decision waiting on an authorised person ──── */
export interface Decision { id: string; kind: "payroll" | "roster" | "document" | "overtime" | "training"; title: string; meta: string; page: string; extra?: Record<string, unknown>; urgent?: boolean }
export const decisions = (db: Db) =>
  cached(db, "dec", () => {
    const out: Decision[] = [];
    const ps = payrollSummary(db);
    if (ps.submitted) out.push({ id: "pay-final", kind: "payroll", title: "Final approval: " + ps.submitted + " verified payroll lines", meta: db.batch.label + (ps.exception ? " · " + ps.exception + " lines held back with exceptions" : ""), page: "SignOff", urgent: true });
    const ot = exceptions(db).filter((r) => r.issues.includes("overtime"));
    ot.forEach((r) => out.push({ id: "ot-" + r.shift.id, kind: "overtime", title: "Overtime to approve: " + (r.person?.name || ""), meta: shiftLabel(db, r.shift) + " · clocked out " + hhmmS(r.outAt), page: "Attendance", extra: { shiftId: r.shift.id } }));
    const cov = coverage(db);
    if (cov.drafts) out.push({ id: "roster-pub", kind: "roster", title: "Publish " + cov.drafts + " roster change" + (cov.drafts === 1 ? "" : "s"), meta: "Draft changes since version " + db.rosterVersions[db.rosterVersions.length - 1].id.slice(1), page: "Rostering" });
    db.cases.filter((c) => c.draft && c.draft.status === "Draft" && c.status === "Awaiting approval").forEach((c) =>
      out.push({ id: "doc-" + c.id, kind: "document", title: "Approve draft: " + c.draft!.title, meta: c.ref + " · " + (personOf(db, c.personId)?.name || ""), page: "HR", extra: { caseId: c.id } }));
    return out;
  });

/* ── history for Intelligence (illustrative, generated, labelled as such) ─ */
export const HISTORY_WEEKS = Array.from({ length: 12 }, (_, i) => 39 + i);
export function history() {
  return HISTORY_WEEKS.map((wk, i) => {
    const h = hash("wk" + wk);
    const j = (n: number) => ((h >> n) % 100) / 100;
    return {
      week: wk,
      label: "W" + wk,
      adminHours: Math.round(118 + j(1) * 22 + (i > 8 ? 6 : 0)),
      discrepancies: Math.round(14 + j(3) * 12),
      corrections: Math.round(9 + j(5) * 9),
      verifyHours: Math.round((31 + j(7) * 8) * 10) / 10,
      overtimeHours: Math.round(96 + j(9) * 70),
      trainingCompletion: Math.round((92.5 + j(11) * 4.5) * 10) / 10,
      openCases: Math.round(9 + j(13) * 8),
    };
  });
}

export const statusTone = (s: LineStatus | PayStatus | string): "ok" | "warn" | "bad" | "accent" | "neutral" | "info" =>
  s === "Approved" || s === "approved" ? "ok" : s === "Exception" ? "bad" : s === "Held" || s === "held" ? "warn" : s === "Submitted" || s === "submitted" ? "accent" : s === "Verified" ? "info" : "neutral";
