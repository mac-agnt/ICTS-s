/* Agents › Org chart seed for ICTS Ireland: security operations across 13 anonymous sites
   (data centres, pharmaceutical, financial services, corporate office and aviation), run from HQ.
   All names, sites and figures are fictional demonstration data.

   Same schema as the org chart design, so its original data can be pasted in:
   DEPTS, ORCH, AGENTS (built with A), EX, ACT, SCENARIOS and DATA.
   Pulse adds a few optional fields, all safe to leave out:
   - DEPTS[].lead: the team lead's id when it is not the team's own id.
   - shape, tint on any agent: its AgentFace. An agent whose id is an AGENT_DEFS id
     takes that agent's real shape and tint, and Message opens its chat in Agents › Team.
   - ask on any other agent: what its Message button asks Helios instead.
   Team colours are the agent tints in FACE_TINTS, so the chart adds no new colours. */
import { AGENT_DEFS, FACE_SHAPES, FACE_TINTS } from "./data";

const TINT = Object.fromEntries(FACE_TINTS.map((t) => [t[1], { tint: t[0], color: t[2] }]));
const REAL = Object.fromEntries(AGENT_DEFS.map((a) => [a.id, a]));

/* The six ICTS agents keep the same looks as src/icts/agents.ts, even before AGENT_DEFS loads them. */
const LOOK = {
  roster: { shape: "crown-pebble", tint: "#1b2430" },
  attendance: { shape: "shield", tint: "#16241f" },
  payroll: { shape: "control-cube", tint: "#191c1f" },
  hradmin: { shape: "offset-pebble", tint: "#241b2e" },
  training: { shape: "low-dome", tint: "#2a2118" },
  exec: { shape: "executive-capsule", tint: "#10282a" },
};
const roleOf = (id, fallback) => (REAL[id] && REAL[id].role) || fallback;

/* Left to right as the week runs: the roster, then attendance and pay, HR, training and the directors' view. */
export const DEPTS = [
  { id: "rostering", short: "Rostering", name: "Rostering", lead: "roster", ...TINT.Sky },
  { id: "attpay", short: "Attendance", name: "Attendance & Payroll", lead: "attendance", ...TINT.Mint },
  { id: "hr", short: "HR", name: "HR", lead: "hradmin", ...TINT.Violet },
  { id: "training", short: "Training", name: "Training", lead: "training", ...TINT.Tangerine },
  { id: "exec", short: "Executive", name: "Executive", lead: "exec", ...TINT.Teal },
];

const leadOf = (dept) => {
  const d = DEPTS.find((x) => x.id === dept);
  return d ? d.lead || d.id : dept;
};

export const STATUS = { live: "Live", idle: "Idle", approval: "Waiting on a person", planned: "Planned" };

export const ORCH = {
  id: "orch", kind: "orch", dept: null, name: "Helios", status: "live",
  role: "Routes every signal to the right team",
  summary: "Reads every import, email and Teams message as it lands, decides which team owns it and hands it over with the record attached. It tracks each one to done. Anything that changes a published roster, approves pay or goes to a member of staff waits for a person.",
  triggers: ["ID card import at 07:30", "Planet daily export", "Excel timesheet upload", "Email or Teams message to HQ", "A team lead escalates"],
  tools: ["Planet", "ID card system", "Microsoft 365", "Excel", "Articulate 360"],
  outputs: "A routed task with an owner, a due time and the record it belongs to.",
  gate: "Assignments, pay approvals and anything sent to staff wait for a person. Payroll is never run from here.",
  handoffs: [],
  shape: "wide-eyed", tint: TINT.Lime.tint,
};

/* What the orchestrator does, for its card. */
export const DUTIES = [
  ["Reads every import, email and Teams message", "M4 6h16v12H4z M4 7l8 6 8-6"],
  ["Routes each task to the team that owns it", "M16 3h5v5 M4 20 21 3 M21 16v5h-5 M15 15l6 6 M4 4l5 5"],
  ["Holds every decision for a person", "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z M9 12l2 2 4-4"],
];

const A = (id, dept, name, role, status, summary, triggers, tools, outputs, handoffs, gate, extra) => {
  const real = REAL[id];
  const look = LOOK[id];
  return {
    id, dept, kind: id === leadOf(dept) ? "head" : "sub", name, role, status, summary, triggers, tools, outputs,
    handoffs: handoffs || [], gate: gate || "",
    shape: (extra && extra.shape) || (real && real.shape) || (look && look.shape) || "",
    tint: (extra && extra.tint) || (real && real.tint) || (look && look.tint) || "",
    ...(extra || {}),
  };
};

export const AGENTS = [
  /* Rostering */
  A("roster", "rostering", "Roster Assistant", roleOf("roster", "Finds cover and proposes assignments"), "approval",
    "Finds cover for open shifts and checks rest, weekly hours, qualifications and availability before proposing anyone. DC-05 Wednesday night has nobody on it; it proposes Joe Bloggs from the relief pool and waits for Ciara Doyle to confirm.",
    ["A shift is still open 48 hours out", "An officer is marked unavailable", "An ad hoc shift is requested"], ["Planet", "Articulate 360", "Microsoft 365"],
    "A ranked shortlist for each open shift, with the reasons, ready for a person to confirm.", ["rostering.cover", "rostering.checks"],
    "A person confirms every assignment. Published shifts are never changed by an agent."),
  A("rostering.cover", "rostering", "Cover Finder", "Ranks the relief pool for open shifts", "live",
    "Ranks the 18 relief officers for each open shift. For the DC-02 Thursday night ad hoc shift, Fiona Byrne is clear, Mark Kinsella would pass 60 hours and Adebayo Okafor has no DC induction on file.",
    ["A shift opens", "An ad hoc shift is added"], ["Planet", "Articulate 360"],
    "A shortlist with every check shown beside each name.", ["roster"], "",
    { ask: "Who can cover the DC-02 Thursday night shift?" }),
  A("rostering.checks", "rostering", "Rest & Hours Check", "Checks working-time rules on every change", "live",
    "Checks each proposed change against the 11 hour rest rule and the 48 hour weekly setting, and flags anything a person should look at before publishing.",
    ["A shift is assigned or moved", "A swap is requested"], ["Planet"],
    "A clear list of conflicts, reviews and warnings on each change.", ["roster", "rostering.publish"],
    "It flags. A person decides.", { ask: "Which roster changes break a rest rule?" }),
  A("rostering.availability", "rostering", "Availability", "Keeps leave and availability current", "idle",
    "Reads leave requests and availability returns from Microsoft 365 forms and keeps each officer's week up to date. Mark Kinsella's leave for 21 to 24 December is with HR.",
    ["A leave request is approved", "An officer updates availability"], ["Microsoft 365", "Planet"],
    "An up to date availability grid for the week.", ["roster"], "",
    { ask: "Who is on leave this week?" }),
  A("rostering.publish", "rostering", "Roster Publisher", "Prepares roster versions for publishing", "approval",
    "Gathers draft changes into the next roster version with a summary of what moved. Publishing is done by a roster administrator.",
    ["Draft changes are waiting", "Thursday roster deadline"], ["Planet", "Microsoft 365"],
    "A version summary ready for Ciara Doyle to publish.", ["exec.approvals"],
    "Only a roster administrator publishes.", { ask: "What changed on the roster since the last version?" }),

  /* Attendance & Payroll */
  A("attendance", "attpay", "Attendance Reconciliation Agent", roleOf("attendance", "Matches clocks to the roster and timesheets"), "live",
    "Matches ID card clocks to the roster and the supervisors' timesheets, explains each exception and drafts confirmations. Tomasz Nowak's Tuesday day shift at DC-03 has a clock-in and no clock-out; the request to the DC-03 supervisor is drafted.",
    ["ID card import at 07:30", "An Excel timesheet is uploaded"], ["ID card system", "Excel", "Microsoft 365"],
    "Every shift matched, or an exception with its reason and a proposed fix.", ["payroll", "attpay.confirm"],
    "Original clock records are never edited. Corrections are added beside them by a person."),
  A("payroll", "attpay", "Payroll Verification Agent", roleOf("payroll", "Prepares verified pay lines for approval"), "approval",
    "Checks roster, attendance, timesheet and Planet line by line and marks the lines that pass as verified. Batch PB-2026-50 is being prepared for final approval; lines with open exceptions are held back.",
    ["Planet daily export", "An exception is resolved"], ["Planet", "Excel", "ID card system"],
    "Verified pay lines with their evidence, ready for approval.", ["exec.approvals", "attpay.planet"],
    "It never runs payroll. Final approval sits with the Director of Operations or the Managing Director."),
  A("attpay.clocks", "attpay", "Clock Import", "Reads the ID card export", "live",
    "Reads each ID card export, matches badges to officers and sets aside duplicates. The 07:30 import matched every badge.",
    ["ID card export lands", "A manual import is run"], ["ID card system"],
    "Clock records filed against each shift, with duplicates marked.", ["attendance"], "",
    { ask: "How did this morning's ID card import go?" }),
  A("attpay.timesheets", "attpay", "Timesheet Reader", "Reads the site timesheet workbooks", "live",
    "Reads each site supervisor's Excel workbook and lines it up against the clock records. 13 workbooks for week 50 are expected by Friday.",
    ["A timesheet workbook is uploaded"], ["Excel"],
    "Timesheet hours filed against each shift.", ["attendance", "payroll"], "",
    { ask: "Which sites have sent their timesheets?" }),
  A("attpay.planet", "attpay", "Planet Check", "Compares Planet pay records with verified hours", "live",
    "Compares each Planet record's hours and rate with the verified attendance and flags any difference for correction in Planet.",
    ["Planet daily export"], ["Planet"],
    "A list of Planet records to correct, with the verified figure beside each.", ["payroll"],
    "Planet stays the pay system of record. Corrections are made there by a person.", { ask: "Which Planet records differ from verified hours?" }),
  A("attpay.confirm", "attpay", "Supervisor Confirmations", "Drafts confirmation requests to supervisors", "idle",
    "Drafts a Teams message to the site supervisor for each exception that needs a fact confirmed, and files the reply on the shift.",
    ["An exception needs a supervisor's word"], ["Microsoft 365"],
    "A drafted request, then the reply filed against the shift.", ["attendance"],
    "Requests go out only after an administrator sends them.", { ask: "Which supervisor confirmations are outstanding?" }),

  /* HR */
  A("hradmin", "hr", "HR Administration Agent", roleOf("hradmin", "Classifies cases and drafts replies"), "approval",
    "Classifies incoming cases, gathers the records and drafts replies and letters for HR to edit. Seán Murphy's pay query HR-2026-0418 is linked to his Monday shift at FS-01 and the week 50 pay line.",
    ["An email or form reaches HR", "A case is due within a day"], ["Microsoft 365", "Planet"],
    "Each case classified, linked to its records, with a draft ready for HR.", ["hr.letters", "payroll"],
    "It never sends anything and never makes an employment decision."),
  A("hr.intake", "hr", "Case Intake", "Logs and classifies new cases", "live",
    "Logs each new email or form as a case, sets its type and due date and links the shifts or pay lines it mentions.",
    ["A message reaches the HR mailbox"], ["Microsoft 365"],
    "A logged case with type, priority and links.", ["hradmin"], "",
    { ask: "Which HR cases are open?" }),
  A("hr.letters", "hr", "Letter Drafts", "Drafts letters from approved templates", "idle",
    "Drafts employment confirmations, replies and policy letters from approved templates for HR to edit and approve. Aishling Quinn's employment confirmation is drafted.",
    ["A case needs a letter or reply"], ["Microsoft 365"],
    "A draft in Word, ready for review.", ["hradmin"],
    "Sinéad Kavanagh approves every letter before it goes.", { ask: "Which letters are waiting for approval?" }),
  A("hr.records", "hr", "Officer Records", "Keeps officer details in step", "idle",
    "Keeps contract hours, rates and start dates in step between the officer record and Planet, and flags any difference to HR.",
    ["A contract change is approved", "Monthly records check"], ["Planet", "Microsoft 365"],
    "A short list of records that need updating.", ["hradmin", "attpay.planet"], "",
    { ask: "Whose rate changed this month?" }),
  A("hr.policies", "hr", "Policy Acknowledgements", "Tracks who has read each policy", "planned",
    "Will track policy acknowledgements sent for signature and remind anyone who has not signed after a week.",
    ["A policy is issued", "Weekly reminder"], ["Microsoft 365"],
    "An acknowledgement list per policy.", ["hradmin"], "",
    { ask: "Who has not signed the latest policy?" }),

  /* Training */
  A("training", "training", "Training Oversight Agent", roleOf("training", "Watches certificate expiry and drafts refreshers"), "approval",
    "Watches certificate expiry and flags rostered officers who need review. Conor Dunne's aviation security training lapsed on 30 November and he is rostered at AV-03 on Saturday; the renewal task is with Declan Hughes.",
    ["Nightly expiry check", "Articulate 360 completion export"], ["Articulate 360", "Planet"],
    "A flag on each affected shift and a drafted refresher task.", ["training.reminders", "roster"],
    "It flags shifts for review. A person decides who works them."),
  A("training.expiry", "training", "Expiry Watch", "Counts down every certificate", "live",
    "Gives notice before any certificate lapses. Gráinne O'Neill's occupational first aid expires in 9 days; her refresher is booked.",
    ["30 days before an expiry date"], ["Articulate 360"],
    "A dated list of everything expiring, by site.", ["training"], "",
    { ask: "Which certificates expire this month?" }),
  A("training.import", "training", "Completion Import", "Reads the Articulate 360 export", "live",
    "Reads course completions from the approved Articulate 360 reporting export and files each one against the officer.",
    ["Articulate 360 export lands"], ["Articulate 360"],
    "Completions filed with their dates and evidence.", ["training"], "",
    { ask: "Which courses were completed this week?" }),
  A("training.reminders", "training", "Refresher Reminders", "Drafts reminders and refresher tasks", "idle",
    "Drafts the reminder and the refresher task for each lapsing certificate, for the training team to send.",
    ["A certificate enters its warning window"], ["Microsoft 365", "Articulate 360"],
    "A drafted reminder and a task with a due date.", ["training"],
    "Reminders go out only after Declan Hughes approves them.", { ask: "Which refreshers are due?" }),
  A("training.roster", "training", "Roster Flags", "Checks rostered officers' evidence", "live",
    "Checks every upcoming shift against the site's required training and flags any officer without current evidence. Adebayo Okafor has no data centre induction on file.",
    ["A shift is assigned", "Nightly check"], ["Planet", "Articulate 360"],
    "A review flag on each shift that needs one.", ["roster", "training"], "",
    { ask: "Which rostered officers need a training review?" }),

  /* Executive */
  A("exec", "exec", "Executive Intelligence Agent", roleOf("exec", "Summarises the week for directors"), "live",
    "Summarises the week for directors: coverage, exceptions, payroll readiness, compliance and where admin time was recovered. Coverage for week 50 is above 99%.",
    ["Every weekday at 07:00", "Mondays at 08:00"], ["Planet", "ID card system", "Excel"],
    "One summary with at most three things that need a director.", ["exec.weekly", "exec.approvals"]),
  A("exec.weekly", "exec", "Weekly Summary", "Writes Monday's operations one-pager", "idle",
    "Pulls last week's coverage, attendance exceptions, overtime and training completion and writes one page for Monday's management meeting.",
    ["Mondays at 08:00"], ["Microsoft 365"],
    "A one-page summary filed against the week.", ["exec"], "",
    { ask: "How did last week go?" }),
  A("exec.sites", "exec", "Site Coverage Watch", "Watches coverage at all 13 sites", "live",
    "Watches filled posts across the 13 sites and raises any site that falls short of its posts before the shift starts.",
    ["A shift is still open 24 hours out"], ["Planet"],
    "A coverage line per site, and an alert to Rostering when one falls short.", ["roster"], "",
    { ask: "How is coverage this week?" }),
  A("exec.approvals", "exec", "Approval Router", "Sends each decision to the right person", "approval",
    "Routes each decision to the person allowed to make it. Payroll batch PB-2026-50 goes to Alan McEvoy or Eoin Gallagher for final approval.",
    ["A decision is raised", "A request sits unanswered for 4 hours"], ["Microsoft 365"],
    "Each decision in the right queue, with its evidence and due time.", ["exec"],
    "It routes decisions. Only a person approves them.", { ask: "What needs my approval?" }),
  A("exec.audit", "exec", "Audit Trail", "Keeps a record of who did what", "idle",
    "Records every assignment, correction, approval and export with who made it and when, so any line can be traced back to its evidence.",
    ["Any change to a record"], ["Planet", "ID card system"],
    "A complete, searchable audit trail.", ["exec"], "",
    { ask: "Who approved last week's payroll?" }),
];

/* Faces: agents without a real Pulse face take their team's tint and a shape no one else in the team has. */
const SHAPES = FACE_SHAPES.map((s) => s[0]);
DEPTS.forEach((d, di) => {
  const team = AGENTS.filter((a) => a.dept === d.id);
  const used = new Set(team.map((a) => a.shape).filter(Boolean));
  let k = di * 5;
  team.forEach((a) => {
    if (!a.tint) a.tint = d.tint;
    if (a.shape) return;
    while (used.has(SHAPES[k % SHAPES.length])) k++;
    a.shape = SHAPES[k % SHAPES.length];
    used.add(a.shape);
    k++;
  });
});

/* What each agent handles, for the inspector. */
export const EX = {
  "orch": ["Routing every import and message", "Holding decisions for a person", "The 07:30 import sweep"],
  "roster": ["Open shifts", "Cover proposals", "Rest, hours and training checks"],
  "rostering.cover": ["Relief pool ranking", "Ad hoc shifts", "Reasons per officer"],
  "rostering.checks": ["11 hour rest", "48 hour weekly setting", "Overlaps"],
  "rostering.availability": ["Leave requests", "Availability returns", "Weekly grid"],
  "rostering.publish": ["Draft changes", "Version summaries", "Publish readiness"],
  "attendance": ["Clock matching", "Exception reasons", "Proposed fixes"],
  "payroll": ["Line by line checks", "Verified pay lines", "Batch preparation"],
  "attpay.clocks": ["ID card exports", "Badge matching", "Duplicate swipes"],
  "attpay.timesheets": ["Site workbooks", "Supervisor sign-off", "Hours per shift"],
  "attpay.planet": ["Planet hours", "Planet rates", "Correction list"],
  "attpay.confirm": ["Teams requests", "Supervisor replies", "Evidence filing"],
  "hradmin": ["Case classification", "Linked records", "Draft replies"],
  "hr.intake": ["HR mailbox", "Case types", "Due dates"],
  "hr.letters": ["Employment confirmations", "Replies", "Policy letters"],
  "hr.records": ["Contract hours", "Rates", "Start dates"],
  "hr.policies": ["Policy issues", "Signatures", "Reminders"],
  "training": ["Certificate expiry", "Shift review flags", "Refresher tasks"],
  "training.expiry": ["Warning windows", "Expiry dates", "Site lists"],
  "training.import": ["Articulate 360 export", "Completion dates", "Evidence"],
  "training.reminders": ["Reminder drafts", "Refresher tasks", "Due dates"],
  "training.roster": ["Upcoming shifts", "Site requirements", "Review flags"],
  "exec": ["Daily summary", "Coverage", "Payroll readiness"],
  "exec.weekly": ["Monday one-pager", "Overtime", "Training completion"],
  "exec.sites": ["Posts per site", "Open shifts", "Shortfall alerts"],
  "exec.approvals": ["Payroll final approval", "Roster publishing", "Document approvals"],
  "exec.audit": ["Assignments", "Corrections", "Approvals and exports"],
};

/* What each agent is doing now. Live agents with more than one line cycle through them. */
export const ACT = {
  "orch": ["Routing the 07:30 ID card import", "Sending a pay query to HR", "Holding PB-2026-50 for final approval", "Filing a supervisor reply to a shift"],
  "roster": ["Joe Bloggs proposed for DC-05 Wednesday night"],
  "rostering.cover": ["Ranking relief officers for DC-02 Thursday night", "Checking Fiona Byrne's rest", "Comparing weekly hours across the pool"],
  "rostering.checks": ["Checking rest on Thursday's changes", "Checking the 48 hour setting", "Looking for overlaps"],
  "rostering.availability": ["Next availability returns Friday"],
  "rostering.publish": ["Draft changes waiting for Ciara Doyle"],
  "attendance": ["Matching Tuesday's clocks to the roster", "Explaining a missing clock-out at DC-03", "Lining up timesheets for week 50"],
  "payroll": ["PB-2026-50 lines being prepared for approval"],
  "attpay.clocks": ["Filing this morning's 07:30 import", "Matching badges to officers", "Setting aside a duplicate swipe"],
  "attpay.timesheets": ["Reading the DC-03 workbook", "Lining up hours for FS-01", "Waiting for Friday's workbooks"],
  "attpay.planet": ["Comparing Planet hours for week 50", "Checking contract rates", "Listing records to correct"],
  "attpay.confirm": ["DC-03 confirmation drafted"],
  "hradmin": ["HR-2026-0418 draft reply with Sinéad Kavanagh"],
  "hr.intake": ["Logging a leave request", "Linking a pay query to its shift", "Setting due dates"],
  "hr.letters": ["Employment confirmation drafted"],
  "hr.records": ["Next records check on the 1st"],
  "hr.policies": ["Planned for January"],
  "training": ["Renewal task for Conor Dunne with Declan Hughes"],
  "training.expiry": ["Gráinne O'Neill's first aid expires in 9 days", "Checking certificates due this month", "Building the site expiry list"],
  "training.import": ["Filing this week's completions", "Matching learners to officers"],
  "training.reminders": ["Next reminders Monday"],
  "training.roster": ["Checking Saturday's AV-03 shifts", "Flagging a missing DC induction", "Checking next week's roster"],
  "exec": ["Writing this morning's summary", "Coverage above 99% for week 50", "Counting admin time recovered"],
  "exec.weekly": ["Next summary Monday at 08:00"],
  "exec.sites": ["Watching posts at all 13 sites", "DC-05 Wednesday night still open", "Checking Thursday's ad hoc shift"],
  "exec.approvals": ["PB-2026-50 waiting for final approval"],
  "exec.audit": ["Recording every change as it happens"],
};

/* Workflows the Run button plays: [agent id, what it does at that step], and the line it ends on. */
export const SCENARIOS = [
  { id: "cover", name: "Open night shift gets covered", done: "Done. Joe Bloggs is proposed for DC-05 Wednesday night and waiting for a person to confirm.", steps: [
    ["orch", "The roster check finds DC-05 Wednesday night, 19:00 to 07:00, with nobody on it."],
    ["roster", "Ranks the relief pool. Joe Bloggs is available and holds a current DC induction."],
    ["rostering.checks", "Checks rest, weekly hours and qualifications. No conflicts."],
    ["rostering.publish", "Holds the assignment as a draft for Ciara Doyle to confirm and publish."],
    ["exec.sites", "Marks DC-05 as covered once the change is published."]]},
  { id: "clockout", name: "Missing clock-out", done: "Done. The confirmation request is drafted. Nothing is paid until a person resolves it.", steps: [
    ["orch", "The 07:30 ID card import lands and is routed to Attendance."],
    ["attpay.clocks", "Tomasz Nowak's Tuesday day shift at DC-03 has a clock-in and no clock-out."],
    ["attendance", "Explains the exception and checks the supervisor's timesheet."],
    ["attpay.confirm", "Drafts a Teams request to the DC-03 supervisor to confirm the finish time."],
    ["payroll", "Holds Tomasz's pay line back until the hours are confirmed."]]},
  { id: "query", name: "Pay query from an officer", done: "Done. A draft reply is with Sinéad Kavanagh. Nothing is sent until she approves it.", steps: [
    ["orch", "Seán Murphy's email about his Monday hours at FS-01 reaches HR."],
    ["hr.intake", "Logs it as HR-2026-0418, a pay query, and links the shift and the pay line."],
    ["hradmin", "Pulls the roster, the clock records and the supervisor's timesheet for Monday."],
    ["attpay.planet", "Planet holds the rostered hours. The clocks show a later finish."],
    ["hr.letters", "Drafts a reply for Sinéad Kavanagh to edit and approve."]]},
  { id: "avsec", name: "Aviation security training lapses", done: "Done. Declan Hughes has the renewal task. The shift stays as published until a person decides.", steps: [
    ["orch", "The nightly expiry check runs against the Articulate 360 export and certificates."],
    ["training.expiry", "Conor Dunne's aviation security training lapsed on 30 November."],
    ["training.roster", "He is rostered at AV-03 on Saturday, so that shift is flagged for review."],
    ["training.reminders", "Drafts a renewal task and a reminder for Declan Hughes to approve."],
    ["roster", "Lists relief officers with current aviation security training, in case cover is needed."]]},
  { id: "batch", name: "Payroll batch goes to approval", done: "Done. PB-2026-50 is waiting for final approval. Payroll is not run from here.", steps: [
    ["orch", "Planet's daily export for week 50 lands and is routed to Payroll."],
    ["attpay.planet", "Checks every Planet record against the verified attendance."],
    ["payroll", "Marks the lines that pass every check as verified and holds the exceptions back."],
    ["exec.approvals", "Sends PB-2026-50 to Alan McEvoy for final approval."],
    ["exec", "Notes payroll readiness in the morning summary."]]},
];

/* Data layer: what each team keeps in the shared database, and which agents use each table. */
export const DATA = {
  rostering: { name: "Roster data", tables: [["Shifts", ["roster", "rostering.checks", "rostering.publish"]], ["Open shifts", ["rostering.cover", "roster", "exec.sites"]], ["Availability & leave", ["rostering.availability", "rostering.cover"]], ["Roster versions", ["rostering.publish"]]] },
  attpay: { name: "Attendance and pay data", tables: [["Clock records", ["attpay.clocks", "attendance"]], ["Timesheets", ["attpay.timesheets", "attendance"]], ["Planet pay records", ["attpay.planet", "payroll"]], ["Pay lines", ["payroll", "exec.approvals"]], ["Exceptions", ["attendance", "attpay.confirm"]]] },
  hr: { name: "HR data", tables: [["Officers", ["hr.records", "hradmin", "roster"]], ["Cases", ["hr.intake", "hradmin"]], ["Letters & drafts", ["hr.letters", "hradmin"]], ["Policy acknowledgements", ["hr.policies"]]] },
  training: { name: "Training data", tables: [["Qualifications", ["training", "training.expiry", "training.roster"]], ["Course completions", ["training.import"]], ["Refresher tasks", ["training.reminders", "training"]]] },
  exec: { name: "Executive data", tables: [["Sites", ["exec.sites", "exec", "roster"]], ["Weekly summaries", ["exec", "exec.weekly"]], ["Approvals", ["exec.approvals", "payroll"]], ["Audit log", ["exec.audit"]]] },
};

/* The one database underneath. */
export const DB = {
  name: "ICTS Ireland database",
  blurb: "One source of truth for 13 sites and 224 officers. Every agent reads and writes here, and every assignment, pay approval and letter waits for a person.",
  syncs: ["Planet", "ID card system", "Microsoft 365", "Excel", "Articulate 360"],
};

/* The connectors: each tool that used to be a silo, what it holds, where that lands and who
   watches it. Re-skin them here. Every one is live: the demo shows the tools working.
   In this demo every connection is simulated (export files and uploads), never a live API.
   - id: the tool's key in the brand logo file under components/; tools without a mark show their initials.
   - last: when it last synced. note: an optional line of reassurance under what it brings in.
   - holds: what sits in the tool, with a count each (sample figures, like the rest of the seed).
   - feeds: the DATA teams it lands in. by: the agent that looks after it (an agent id, or "orch"). */
export const CONNECTORS = [
  { id: "planet", name: "Planet", status: "live", last: "Simulated export file, last imported today at 07:30",
    brings: "Brings in pay records per shift: hours, rate, pay code and site code.",
    note: "Planet stays the pay system of record. Nothing is written back.",
    holds: [["Pay records", "7,451"], ["Officer records", "224"], ["Site codes", "13"], ["Pay codes", "38"]],
    feeds: ["attpay", "rostering", "exec"], by: "payroll", how: "Checked by" },
  { id: "idcard", name: "ID card system", status: "live", last: "Simulated export file, last imported today at 07:30",
    brings: "Brings in badge swipes: officer badge, reader, time and direction.",
    note: "Original swipes are never edited.",
    holds: [["Clock records", "14,903"], ["Badges", "224"], ["Readers", "41"], ["Sites", "13"]],
    feeds: ["attpay"], by: "attendance", how: "Matched by" },
  { id: "m365", name: "Microsoft 365", status: "live", last: "Simulated, last read today at 07:55",
    brings: "Brings in HQ email, Teams confirmations from supervisors and the letters and policies in document storage.",
    note: "Helios reads and files. Nothing is sent without a person.",
    holds: [["Documents filed", "3,208"], ["Supervisor confirmations", "612"], ["HR emails", "1,140"], ["Policy acknowledgements", "1,862"]],
    feeds: ["hr", "attpay", "exec"], by: "hradmin", how: "Read by" },
  { id: "excel", name: "Excel", status: "live", last: "Simulated workbook upload, last today at 07:30",
    brings: "Brings in each site's weekly timesheet workbook, signed off by the site supervisor.",
    holds: [["Timesheet workbooks", "156"], ["Timesheet lines", "7,402"], ["Supervisors", "13"], ["Legacy rosters", "52"]],
    feeds: ["attpay"], by: "attendance", how: "Reconciled by" },
  { id: "articulate", name: "Articulate 360", status: "live", last: "Simulated completion export, last today at 06:00",
    brings: "Brings in course completions and dates from the training platform's reporting export.",
    holds: [["Completions", "2,947"], ["Learners", "224"], ["Courses", "6"], ["Refreshers due", "23"]],
    feeds: ["training", "rostering"], by: "training", how: "Watched by" },
];

/* What each table holds and where it comes from: [rows, the connector that feeds it or ""].
   Keyed by the table names in DATA. Sample figures; a table with no connector is made in Pulse. */
export const TABLE_ROWS = {
  "Shifts": ["7,488", ""], "Open shifts": ["2", ""], "Availability & leave": ["1,568", "m365"], "Roster versions": ["50", ""],
  "Clock records": ["14,903", "idcard"], "Timesheets": ["7,402", "excel"], "Planet pay records": ["7,451", "planet"], "Pay lines": ["2,688", ""], "Exceptions": ["412", ""],
  "Officers": ["224", "planet"], "Cases": ["418", "m365"], "Letters & drafts": ["1,140", "m365"], "Policy acknowledgements": ["1,862", "m365"],
  "Qualifications": ["1,318", "articulate"], "Course completions": ["2,947", "articulate"], "Refresher tasks": ["186", ""],
  "Sites": ["13", ""], "Weekly summaries": ["50", ""], "Approvals": ["604", ""], "Audit log": ["38,215", ""],
};
