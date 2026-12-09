/* ICTS Ireland operations demo: shared types, constants and time helpers.
   Every ICTS workspace (Rostering, Attendance, Payroll, Sites, Personnel, HR, Training,
   Integrations, Intelligence, Sign-off) reads the same records from src/icts/store.ts.
   All people, sites, rates and figures are fictional demonstration data. */

/* ── time ─────────────────────────────────────────────────────────────────
   Time is minutes from Monday 7 December 2026 00:00 (the demo week, week 50).
   Day 0 = Mon 7 Dec ... day 6 = Sun 13 Dec. */
export const DAY = 1440;
export const WEEK_START_ISO = "2026-12-07";
export const WEEK_LABEL = "Week 50 · 7 to 13 Dec 2026";
export const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const DAY_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const WEEK0 = Date.UTC(2026, 11, 7);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const pad2 = (n: number) => (n < 10 ? "0" : "") + n;
/** 07:00 from minutes (any day). */
export const hhmm = (min: number) => {
  const m = ((Math.round(min) % DAY) + DAY) % DAY;
  return pad2(Math.floor(m / 60)) + ":" + pad2(m % 60);
};
export const dayOf = (min: number) => Math.floor(min / DAY);
/** "Mon 7 Dec" for a day index (can be outside the week). */
export const dayLabel = (d: number) => {
  const dt = new Date(WEEK0 + d * DAY * 60000);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dt.getUTCDay()] + " " + dt.getUTCDate() + " " + MONTHS[dt.getUTCMonth()];
};
/** "Tue 8 Dec, 19:04" */
export const stamp = (min: number) => dayLabel(dayOf(min)) + ", " + hhmm(min);
/** ISO date (YYYY-MM-DD) to minutes from the week start (at 00:00). */
export const isoToMin = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - WEEK0) / 60000);
};
export const minToIso = (min: number) => {
  const dt = new Date(WEEK0 + min * 60000);
  return dt.getUTCFullYear() + "-" + pad2(dt.getUTCMonth() + 1) + "-" + pad2(dt.getUTCDate());
};
/** "18 Dec 2026" */
export const isoLabel = (iso?: string) => {
  if (!iso) return "None";
  const [y, m, d] = iso.split("-").map(Number);
  return d + " " + MONTHS[m - 1] + " " + y;
};
/** 690 → "11.5 h"; 724 → "12.07 h" */
export const hrs = (mins: number, dp = 2) => {
  const h = mins / 60;
  const r = Number(h.toFixed(dp));
  return r.toLocaleString("en-IE", { maximumFractionDigits: dp }) + " h";
};
/** 690 → "11h 30m" */
export const hm = (mins: number) => {
  const sign = mins < 0 ? "-" : "";
  const a = Math.abs(Math.round(mins));
  const h = Math.floor(a / 60), m = a % 60;
  return sign + (h ? h + "h" + (m ? " " + pad2(m) + "m" : "") : m + "m");
};
export const eur = (n: number) => "€" + n.toLocaleString("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const eur0 = (n: number) => "€" + Math.round(n).toLocaleString("en-IE");

/* ── deterministic randomness ─────────────────────────────────────────── */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/* ── records ──────────────────────────────────────────────────────────── */
export type RoleId = "dirops" | "roster" | "payroll" | "hr" | "training" | "md";
export type Division = "Corporate" | "Aviation";
export type Sector = "Data centre" | "Pharmaceutical" | "Financial services" | "Corporate office" | "Aviation";
export type ShiftKind = "day" | "night";

export interface Site {
  id: string;
  /** Anonymous fictional identifier, e.g. DC-03. No client names or facility detail. */
  code: string;
  name: string;
  division: Division;
  sector: Sector;
  region: string;
  /** officers needed per shift */
  posts: { day: number; night: number };
  /** qualification ids every officer on this site needs evidence for */
  requires: string[];
  supervisorId: string;
  docs: { name: string; kind: string; updated: string }[];
}

export interface Qual {
  id: string;
  name: string;
  short: string;
  /** months the evidence stays current; 0 = does not expire */
  validityMonths: number;
  /** where the evidence comes from */
  source: "Articulate 360" | "Certificate" | "Licence record" | "Classroom";
  /** "all" or the sectors that require it */
  appliesTo: "all" | Sector[];
}

export interface QualRecord {
  completed?: string;
  expires?: string;
  evidence?: string;
  source: string;
}

export type Avail = "available" | "unavailable" | "leave";

export interface Person {
  id: string;
  ref: string;
  first: string;
  last: string;
  name: string;
  initials: string;
  role: "Security officer" | "Senior security officer" | "Site supervisor" | "Relief officer";
  division: Division;
  /** home site; null for the relief pool */
  siteId: string | null;
  relief: boolean;
  contract: string;
  /** contracted weekly hours */
  contractHours: number;
  /** configured hourly rate, illustrative only */
  rate: number;
  pattern: string;
  startDate: string;
  /** one entry per day of the demo week */
  availability: Avail[];
  leave?: { from: number; to: number; type: string };
  quals: Record<string, QualRecord>;
  /** fictional badge number in the ID card system */
  badge: string;
}

export interface Amendment {
  at: number;
  by: string;
  text: string;
}

export interface Shift {
  id: string;
  siteId: string;
  day: number;
  kind: ShiftKind;
  /** minutes from week start */
  start: number;
  end: number;
  personId: string | null;
  /** published = on the issued roster; draft = changed since the last publish */
  state: "published" | "draft";
  adhoc?: { reason: string; requestedBy: string; at: number };
  /** why the shift is open, when it is */
  openReason?: string;
  amendments: Amendment[];
}

export interface Clock {
  id: string;
  personId: string;
  siteId: string;
  at: number;
  dir: "in" | "out";
  source: "ID card" | "Manual correction";
  reader: string;
  /** set when an administrator voids a record; the record itself is kept */
  voided?: { by: string; at: number; reason: string };
}

export interface Timesheet {
  shiftId: string;
  personId: string;
  /** minutes worked as signed off by the site supervisor, before the break */
  minutes: number;
  breakMins: number;
  by: string;
  note?: string;
}

export interface PlanetRec {
  shiftId: string;
  personId: string;
  siteCode: string;
  hours: number;
  rate: number;
  payCode: string;
}

export type IssueKind =
  | "missing-in"
  | "missing-out"
  | "duplicate"
  | "overtime"
  | "short"
  | "roster-amended"
  | "timesheet-mismatch"
  | "planet-mismatch"
  | "planet-rate";

export interface Resolution {
  shiftId: string;
  at: number;
  by: string;
  /** who confirmed the facts (site supervisor) */
  confirmedBy?: string;
  note: string;
  evidence: string[];
  payableMins: number;
  /** a manual record added alongside the original evidence */
  added?: Clock[];
  /** ids of original records voided (kept, marked) */
  voided?: string[];
}

export type PayStatus = "submitted" | "approved" | "held";

export interface PayState {
  status: PayStatus;
  by: string;
  at: number;
  note?: string;
  /** verified minutes at the moment of the decision */
  mins: number;
}

export interface Batch {
  id: string;
  label: string;
  payDate: string;
  status: "In preparation" | "Awaiting final approval" | "Approved" | "Exported";
  submittedBy?: string;
  submittedAt?: number;
  approvedBy?: string;
  approvedAt?: number;
  exportedAt?: number;
}

export type CaseType =
  | "Pay query"
  | "Employment query"
  | "Leave request"
  | "Absence"
  | "Contract"
  | "Correspondence"
  | "General";
export type CaseStatus = "New" | "In progress" | "Awaiting approval" | "Resolved";

export interface CaseNote {
  at: number;
  by: string;
  text: string;
  kind?: "note" | "agent" | "system" | "employee";
}

export interface CaseDraft {
  type: string;
  title: string;
  body: string;
  status: "Draft" | "Approved";
  by: string;
  at: number;
  approvedBy?: string;
  approvedAt?: number;
}

export interface Case {
  id: string;
  ref: string;
  type: CaseType;
  personId: string;
  subject: string;
  /** what the employee wrote, in their words */
  message: string;
  opened: number;
  due: number;
  status: CaseStatus;
  assignee: string;
  priority: "High" | "Normal" | "Low";
  confidential: boolean;
  links: { shiftIds?: string[]; payroll?: boolean; qualId?: string };
  notes: CaseNote[];
  draft?: CaseDraft;
  outcome?: string;
}

export interface Task {
  id: string;
  title: string;
  detail: string;
  personId?: string;
  siteId?: string;
  qualId?: string;
  due: number;
  status: "Open" | "Done";
  source: string;
  owner: string;
  created: number;
}

export type IntegrationId = "planet" | "idcard" | "m365" | "excel" | "articulate";

export interface ImportRun {
  id: string;
  source: IntegrationId;
  at: number;
  file: string;
  records: number;
  matched: number;
  duplicates: number;
  unmatched: number;
  errors: number;
  by: string;
  note?: string;
}

export interface UnmatchedRecord {
  id: string;
  source: IntegrationId;
  importId: string;
  text: string;
  detail: string;
  at: number;
  resolved?: { by: string; at: number; note: string };
}

export type Module =
  | "Rostering"
  | "Attendance"
  | "Payroll"
  | "Sites"
  | "Personnel"
  | "HR"
  | "Training"
  | "Integrations"
  | "Intelligence"
  | "Agents"
  | "Sign-off";

export interface Audit {
  id: string;
  at: number;
  actor: string;
  actorKind: "person" | "agent" | "system";
  module: Module;
  action: string;
  target: string;
  detail?: string;
}

export interface RosterVersion {
  id: string;
  label: string;
  publishedAt: number;
  by: string;
  changes: number;
}

export interface Settings {
  maxWeeklyHours: number;
  minRestHours: number;
  clockToleranceMins: number;
  breakMins: number;
  expiryWarnDays: number;
}

export interface Db {
  sites: Site[];
  quals: Qual[];
  people: Person[];
  shifts: Shift[];
  /** clock records that differ from the plain generated pattern (exceptions, swaps, duplicates) */
  clockOverride: Record<string, Clock[]>;
  /** supervisor timesheets that differ from the rostered hours */
  timesheetOverride: Record<string, Partial<Timesheet>>;
  /** Planet records that differ from what the roster implies */
  planetOverride: Record<string, Partial<PlanetRec>>;
  /** the ID card system has been imported up to here */
  clockCutoff: number;
  /** supervisor timesheets (Excel workbooks) imported up to here */
  timesheetCutoff: number;
  /** Planet pay records imported up to here */
  planetCutoff: number;
  /** demo clock: data is "as of" this minute */
  now: number;
  resolutions: Record<string, Resolution>;
  /** supervisor confirmations requested / received, by shift id */
  confirmations: Record<string, { requestedBy: string; at: number; reply?: { by: string; at: number; text: string } }>;
  pay: Record<string, PayState>;
  batch: Batch;
  cases: Case[];
  tasks: Task[];
  imports: ImportRun[];
  unmatched: UnmatchedRecord[];
  audit: Audit[];
  rosterVersions: RosterVersion[];
  settings: Settings;
  role: RoleId;
  seq: number;
}

/* ── roles ────────────────────────────────────────────────────────────── */
export interface Role {
  id: RoleId;
  title: string;
  person: string;
  first: string;
  initials: string;
  /** rail key of the page this role lands on */
  home: string;
  blurb: string;
  can: {
    viewPay: boolean;
    approvePay: boolean;
    preparePay: boolean;
    editRoster: boolean;
    viewHrConfidential: boolean;
    manageCases: boolean;
    manageTraining: boolean;
    resolveAttendance: boolean;
  };
}

/* Alan McEvoy is the demo recipient. The other five are fictional HQ administrators. */
export const ROLES: Role[] = [
  {
    id: "dirops", title: "Director of Operations", person: "Alan McEvoy", first: "Alan", initials: "AM", home: "Home",
    blurb: "Executive briefing, exceptions and decisions",
    can: { viewPay: true, approvePay: true, preparePay: true, editRoster: true, viewHrConfidential: false, manageCases: false, manageTraining: false, resolveAttendance: true },
  },
  {
    id: "roster", title: "Roster Administrator", person: "Ciara Doyle", first: "Ciara", initials: "CD", home: "Rostering",
    blurb: "Full-width workforce scheduling",
    can: { viewPay: false, approvePay: false, preparePay: false, editRoster: true, viewHrConfidential: false, manageCases: false, manageTraining: false, resolveAttendance: true },
  },
  {
    id: "payroll", title: "Payroll Administrator", person: "Niall Brennan", first: "Niall", initials: "NB", home: "Payroll",
    blurb: "Reconciliation and the approval queue",
    can: { viewPay: true, approvePay: false, preparePay: true, editRoster: false, viewHrConfidential: false, manageCases: false, manageTraining: false, resolveAttendance: true },
  },
  {
    id: "hr", title: "HR Administrator", person: "Sinéad Kavanagh", first: "Sinéad", initials: "SK", home: "HR",
    blurb: "Case inbox and document drafting",
    can: { viewPay: true, approvePay: false, preparePay: false, editRoster: false, viewHrConfidential: true, manageCases: true, manageTraining: true, resolveAttendance: false },
  },
  {
    id: "training", title: "Training Administrator", person: "Declan Hughes", first: "Declan", initials: "DH", home: "Training",
    blurb: "Training matrix and expiry management",
    can: { viewPay: false, approvePay: false, preparePay: false, editRoster: false, viewHrConfidential: false, manageCases: false, manageTraining: true, resolveAttendance: false },
  },
  {
    id: "md", title: "Managing Director", person: "Eoin Gallagher", first: "Eoin", initials: "EG", home: "SignOff",
    blurb: "Approval-focused executive review",
    can: { viewPay: true, approvePay: true, preparePay: false, editRoster: false, viewHrConfidential: true, manageCases: false, manageTraining: false, resolveAttendance: false },
  },
];
export const roleOf = (id: RoleId) => ROLES.find((r) => r.id === id) || ROLES[0];

/* ── integrations ─────────────────────────────────────────────────────── */
export interface Integration {
  id: IntegrationId;
  name: string;
  purpose: string;
  owner: string;
  /** what the platform reads and what stays the system of record */
  holds: string;
  feeds: Module[];
  mode: string;
}

/* Every connection in this demo is simulated. Nothing here claims a confirmed API. */
export const INTEGRATIONS: Integration[] = [
  { id: "planet", name: "Planet", purpose: "Payroll and site record reconciliation", owner: "Payroll team",
    holds: "Pay records per shift: hours, rate, pay code, site code. Planet stays the pay system of record.",
    feeds: ["Payroll", "Sites"], mode: "Simulated export file (daily)" },
  { id: "idcard", name: "ID card clocking", purpose: "Attendance record imports", owner: "Operations",
    holds: "Badge swipes: officer badge, reader, time, direction. Original swipes are never edited.",
    feeds: ["Attendance", "Payroll"], mode: "Simulated export file (on demand)" },
  { id: "m365", name: "Microsoft 365", purpose: "Documents and administrative workflows", owner: "HQ administration",
    holds: "Letters, policies and supervisor confirmations sent through Outlook and Teams.",
    feeds: ["HR", "Attendance", "Sites"], mode: "Simulated (document storage and messages)" },
  { id: "excel", name: "Excel", purpose: "Legacy spreadsheet imports and exports", owner: "Site supervisors",
    holds: "Weekly site timesheet workbooks, signed off by each site supervisor.",
    feeds: ["Attendance", "Payroll"], mode: "Simulated workbook upload" },
  { id: "articulate", name: "Articulate 360", purpose: "Training information through an approved export", owner: "Training team",
    holds: "Course completions and dates from the training platform's reporting export.",
    feeds: ["Training", "Rostering"], mode: "Simulated completion export (to confirm in discovery)" },
];

export const ISSUE_TEXT: Record<IssueKind, { title: string; stage: number; why: string; path: string }> = {
  "missing-in": { title: "Missing clock-in", stage: 2, why: "No ID card clock-in matches this rostered shift.", path: "Ask the site supervisor to confirm the start time, then add a manual record beside the original data." },
  "missing-out": { title: "Missing clock-out", stage: 2, why: "The officer clocked in but no clock-out was recorded.", path: "Ask the site supervisor to confirm when the officer was relieved, then add a manual clock-out beside the original data." },
  duplicate: { title: "Duplicate attendance record", stage: 2, why: "Two clock-ins a few minutes apart for the same officer.", path: "Void the second swipe. Both records stay in the history." },
  overtime: { title: "Unexpected overtime", stage: 2, why: "Recorded hours run past the rostered shift with no approved amendment.", path: "Confirm the reason with the supervisor and approve or reject the extra time." },
  short: { title: "Incorrect recorded hours", stage: 2, why: "Recorded hours fall short of the rostered shift.", path: "Confirm the actual finish with the supervisor and pay the hours worked." },
  "roster-amended": { title: "Roster amendment not recorded", stage: 1, why: "Clock records belong to a different officer than the one rostered.", path: "Record the swap on the roster so each officer is paid for the shift they worked." },
  "timesheet-mismatch": { title: "Timesheet does not match", stage: 3, why: "The supervisor's timesheet disagrees with the clock records.", path: "Confirm which figure is right with the supervisor and record the verified hours." },
  "planet-mismatch": { title: "Planet hours differ", stage: 4, why: "The Planet pay record holds different hours from the verified attendance.", path: "Pay the verified hours and flag the Planet record for correction." },
  "planet-rate": { title: "Planet rate differs", stage: 4, why: "The Planet rate differs from the configured contract rate.", path: "Confirm the contract rate and flag the Planet record for correction." },
};

export const STAGES = ["Roster confirmed", "Attendance matched", "Timesheet reconciled", "Planet record checked", "Exceptions reviewed", "Final approval"];
