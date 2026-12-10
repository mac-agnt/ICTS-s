/* The live walkthrough behind "Run demo": one officer, Joe Bloggs, from an open post on the
   roster to an approved pay line. It drives the real pages and the real store actions; the
   cursor and spotlight only show where each thing happens. Every import is simulated, and
   the only human checks are the roster decision and the one final approval. */
import { setPersist, usePersist, getPersist } from "../components/usePersist";
import { goTo } from "./nav";
import { agentSubmit, approveLines, assignShift, getDb, JOE_SHIFT, publishRoster, resetDemo, runImport, setRole, PEOPLE_KEYS } from "./store";
import { attendanceOf, payLines, suggestCover } from "./derive";
import { eur, hhmm, hrs } from "./model";

export type CheckId = "clock" | "timesheet" | "planet" | "final";
export type Scene = { title: string; actor: string; kind: "person" | "agent" | "system" };

export const SCENES: Scene[] = [
  { title: "Sick leave opens a night post", actor: "Roster Assistant", kind: "agent" },
  { title: "Cover ranked, Joe confirmed", actor: "Ciara Doyle", kind: "person" },
  { title: "Roster published", actor: "Ciara Doyle", kind: "person" },
  { title: "Joe badges in", actor: "ID card export", kind: "system" },
  { title: "Clocks matched to the roster", actor: "Attendance Reconciliation Agent", kind: "agent" },
  { title: "Supervisor timesheet reconciled", actor: "Attendance Reconciliation Agent", kind: "agent" },
  { title: "Planet pay record checked", actor: "Payroll Verification Agent", kind: "agent" },
  { title: "Line verified and queued", actor: "Payroll Verification Agent", kind: "agent" },
  { title: "Single final review", actor: "Alan McEvoy", kind: "person" },
];

export type DemoState = {
  status: "idle" | "running" | "paused" | "done";
  scene: number;
  caption: string;
  detail: string;
  checks: Record<CheckId, boolean>;
  speed: 1 | 2;
  acc: number;
  resumedAt: number;
  auditFrom: number;
  cursor: { x: number; y: number; on: boolean; press: number };
  spot: number;
};

const KEY = "icts:demo";
const IDLE: DemoState = {
  status: "idle", scene: -1, caption: "", detail: "", checks: { clock: false, timesheet: false, planet: false, final: false },
  speed: 1, acc: 0, resumedAt: 0, auditFrom: 0, cursor: { x: 0, y: 0, on: false, press: 0 }, spot: 0,
};

export const useDemo = () => usePersist<DemoState>(KEY, IDLE)[0];
const get = () => getPersist<DemoState>(KEY, IDLE);
const set = (patch: Partial<DemoState> | ((s: DemoState) => Partial<DemoState>)) =>
  setPersist<DemoState>(KEY, (s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));

/* ── spotlight target: a live element, read every frame by the overlay ── */
let spotEl: Element | null = null;
export const spotTarget = () => spotEl;
function spot(el: Element | null) {
  spotEl = el;
  set((s) => ({ spot: s.spot + 1 }));
}

/* ── timing: respects pause, speed and stop ─────────────────────────── */
class Abort extends Error {}
let runId = 0;
const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

async function wait(ms: number, id: number) {
  let left = ms;
  while (left > 0) {
    if (id !== runId) throw new Abort();
    await sleep(40);
    const s = get();
    if (s.status === "paused") continue;
    left -= 40 * s.speed;
  }
  if (id !== runId) throw new Abort();
}

const visible = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};
const txt = (el: Element) => (el.textContent || "").replace(/\s+/g, " ");

/** Poll for an element after a page change. */
async function find(fn: () => Element | null | undefined, id: number, timeout = 4000): Promise<Element | null> {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (id !== runId) throw new Abort();
    const el = fn();
    if (el && visible(el)) return el;
    await sleep(80);
  }
  return null;
}
const all = (sel: string) => Array.from(document.querySelectorAll(sel)).filter(visible);
const withText = (sel: string, re: RegExp) => all(sel).find((e) => re.test(txt(e)));

/** Glide the cursor to an element, light it up, and press it if asked. */
async function point(el: Element | null, id: number, opts: { press?: boolean; hold?: number } = {}) {
  if (!el) return false;
  el.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" });
  await wait(420, id);
  const r = el.getBoundingClientRect();
  set((s) => ({ cursor: { ...s.cursor, x: r.left + Math.min(r.width * 0.5, 60), y: r.top + r.height * 0.6, on: true } }));
  spot(el);
  await wait(opts.hold ?? 900, id);
  if (opts.press) {
    set((s) => ({ cursor: { ...s.cursor, press: s.cursor.press + 1 } }));
    await wait(160, id);
    (el as HTMLElement).click();
    await wait(350, id);
  }
  return true;
}

function say(scene: number, caption: string, detail = "") {
  set({ scene, caption, detail });
}
const tick = (c: CheckId) => set((s) => ({ checks: { ...s.checks, [c]: true } }));

/* ── the walkthrough ────────────────────────────────────────────────── */
async function walk(id: number) {
  const joe = PEOPLE_KEYS.joe;

  // A fresh copy of week 50, signed in as the Roster Administrator.
  resetDemo();
  ["icts:roster:attention"].forEach((k) => setPersist(k, false));
  setPersist("icts:roster:division", "all");
  setRole("roster");
  set({ auditFrom: getDb().audit.length });
  goTo("Rostering");

  // 1. The gap.
  const s0 = getDb().shifts.find((s) => s.id === JOE_SHIFT)!;
  say(0, "Wednesday 08:00. Michael Tierney is on certified sick leave, so DC-05 Wednesday night (" + hhmm(s0.start) + " to " + hhmm(s0.end) + ") has no officer.",
    "The Roster Assistant picked the gap up from the leave record. Nobody had to spot it.");
  const row = await find(() => all(".rs-assist-list > *").find((e) => /DC-05 · Wed night/.test(txt(e))), id);
  await point(row, id, { hold: 2600 });

  // 2. Cover ranked; Ciara confirms.
  const ranked = suggestCover(getDb(), JOE_SHIFT);
  const top = ranked[0];
  say(1, "Roster Assistant checked " + ranked.length + " officers for licence, DC-05 induction, rest since the last shift and the 48 h week. Joe Bloggs ranks first.",
    top ? top.why.join(". ") + "." : "");
  await wait(2600, id);
  say(1, "Ciara Doyle, Roster Administrator, confirms the suggestion.", "The assistant suggests; a person decides. Nothing is assigned on its own.");
  const assign = row ? Array.from(row.querySelectorAll("button")).find((b) => /^Assign Joe/.test(txt(b))) : null;
  if (!(await point(assign || null, id, { press: true, hold: 1100 }))) assignShift(JOE_SHIFT, joe, { via: "assistant" });
  await wait(900, id);

  // 3. Publish.
  say(2, "Ciara publishes the roster. Joe gets the shift by text (simulated).", "A new roster version is issued and the change is on the record with who made it and why.");
  const pub = await find(() => withText("button", /^Publish roster$/), id);
  if (!(await point(pub, id, { press: true, hold: 1000 }))) publishRoster();
  await point(await find(() => document.querySelector(".rs-notice") || document.querySelector(".rs-draftline"), id, 1500), id, { hold: 2200 });

  // 4. Clock in: the 19:30 export. From here on the agents do the checking; Niall only watches.
  setRole("payroll");
  goTo("Integrations");
  say(3, "Wednesday 19:30. The scheduled ID card export arrives.", "Niall Brennan, Payroll Administrator, is signed in but touches nothing from here. The agents do the checks.");
  await wait(1400, id);
  const r1 = runImport("idcard", { by: "Scheduled import" });
  if (r1) {
    say(3, "Wednesday 19:30. " + r1.records + " badge records read.",
      r1.matched + " matched to the roster, " + r1.duplicates + " rows repeated from the last file skipped, " + r1.unmatched + " unknown badge set aside for a person.");
    await point(await find(() => withText(".ui-tr", new RegExp(r1.file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))), id), id, { hold: 2600 });
  }
  goTo("Attendance", { shiftId: JOE_SHIFT });
  const a1 = attendanceOf(getDb(), JOE_SHIFT);
  say(3, "Joe badged in at " + (a1?.inAt != null ? hhmm(a1.inAt) : "18:58") + " at DC-05-GATE-01.", "Matched to his post automatically. The shift is still running, so the agent waits for the clock-out.");
  await point(await find(() => document.querySelector(".ip-ev .ui-card"), id), id, { hold: 2800 });

  // 5. Clock out: the 07:30 export.
  say(4, "Thursday 07:30. The next export lands.", "");
  await wait(1200, id);
  runImport("idcard", { by: "Scheduled import" });
  await wait(500, id);
  const a2 = attendanceOf(getDb(), JOE_SHIFT);
  const tol = getDb().settings.clockToleranceMins;
  say(4, "Clocked out " + (a2?.outAt != null ? hhmm(a2.outAt) : "06:58") + ". 12 h on site, inside the " + tol + " min tolerance, so paid to the roster less the 30 min unpaid break: " +
    (a2?.clockPayable != null ? hrs(a2.clockPayable) : "11.5 h") + ".", "Check 1 done by the agent: roster against ID card.");
  tick("clock");
  await point(await find(() => document.querySelector(".ip-ev .ui-card"), id), id, { hold: 3200 });

  // 6. Supervisor timesheet.
  say(5, "Site timesheets come in from the supervisors' Excel workbook.", "");
  await wait(1100, id);
  runImport("excel", { by: "Site supervisors (Excel)" });
  await wait(400, id);
  const a3 = attendanceOf(getDb(), JOE_SHIFT);
  say(5, "DC-05's supervisor signed for " + (a3?.timesheet ? hrs(a3.timesheet.minutes) : "12 h") + ", the same as the ID card.", "Check 2 done by the agent: ID card against timesheet.");
  tick("timesheet");
  await point(await find(() => document.querySelector(".ip-src-grid") || document.querySelector(".ip-ev .ui-card"), id), id, { hold: 2800 });

  // 7. Planet.
  say(6, "The Planet shift export is read. Read only: nothing goes back to Planet.", "");
  await wait(1100, id);
  runImport("planet", { by: "Scheduled import" });
  await wait(400, id);
  const a4 = attendanceOf(getDb(), JOE_SHIFT);
  say(6, "Planet holds " + (a4?.planet ? hrs(a4.planet.hours * 60) : "11.5 h") + " payable after the break. It agrees.", "Check 3 done by the agent: timesheet against Planet.");
  tick("planet");
  await point(await find(() => document.querySelector(".ip-src-grid") || document.querySelector(".ip-ev .ui-card"), id), id, { hold: 2800 });

  // 8. Verified and queued.
  goTo("Payroll");
  say(7, "Payroll Verification Agent: every stage passed for Joe's line.", "Roster, ID card, timesheet and Planet all agree, so no one has to compare them by hand.");
  await point(await find(() => document.querySelector(".ip-pipe"), id), id, { hold: 2400 });
  goTo("Payroll", { personId: joe });
  const line = payLines(getDb()).find((l) => l.person.id === joe);
  say(7, line ? "Verified: " + hrs(line.verifiedMins) + " × " + eur(line.rate) + " = " + eur(line.gross) + "." : "Verified.", "Every figure is traced to its source record. The originals are kept as they arrived.");
  await point(await find(() => document.querySelector(".ip-dfacts"), id), id, { hold: 3000 });
  agentSubmit([joe]);
  say(7, "The agent queues the line for final approval.", "No manual checks so far. One review left.");
  await point(await find(() => document.querySelector(".ui-sheet-actions .ui-chip"), id, 1500), id, { hold: 2200 });

  // 9. The one review.
  setRole("dirops");
  goTo("SignOff");
  say(8, "Alan McEvoy, Director of Operations. One review, with the evidence and the sum in front of him.", "The only check a person makes in the whole validation flow.");
  await point(await find(() => withText(".ip-grp-row", /Joe Bloggs/), id), id, { hold: 3000 });
  const approve = await find(() => withText("button", /^Approve 1 line$/), id);
  if (!(await point(approve, id, { press: true, hold: 1000 }))) approveLines([joe]);
  tick("final");
  say(8, "Approved. Joe's line is ready for the Planet import file.", "Payroll itself still runs in Planet. Every step above is in the audit trail.");
  await point(await find(() => withText(".ui-card", /^Who prepared and verified/), id, 2000), id, { hold: 2600 });

  spot(null);
  set((s) => ({ status: "done", cursor: { ...s.cursor, on: false }, acc: s.acc + (Date.now() - s.resumedAt) }));
}

export function startDemo() {
  const id = ++runId;
  spot(null);
  set({ ...IDLE, speed: get().speed, status: "running", resumedAt: Date.now(), spot: get().spot + 1 });
  walk(id).catch((e) => {
    if (!(e instanceof Abort)) {
      console.error(e);
      set({ status: "idle" });
    }
  });
}
export function pauseDemo() {
  set((s) => (s.status === "running" ? { status: "paused", acc: s.acc + (Date.now() - s.resumedAt) } : {}));
}
export function resumeDemo() {
  set((s) => (s.status === "paused" ? { status: "running", resumedAt: Date.now() } : {}));
}
export function stopDemo() {
  runId++;
  spot(null);
  set((s) => ({ ...IDLE, speed: s.speed }));
}
export function setDemoSpeed(speed: 1 | 2) {
  set({ speed });
}
export const elapsedMs = (s: DemoState) => s.acc + (s.status === "running" ? Date.now() - s.resumedAt : 0);
