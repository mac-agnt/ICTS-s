/* The HR Administration Agent's drafting. Deterministic text built from the case's real
   records. Neutral administrative templates only: a pay query reply, a document request reply
   or letter, and a schedule confirmation. The agent classifies and drafts; it makes no
   employment or disciplinary decision and nothing is sent from the platform. */
import { attendanceOf, personOf, proposedPayable, shiftOf, shiftsOf, siteOf, type AttRow } from "../../../../icts/derive";
import { DAY_SHORT, dayLabel, hhmm, hrs, isoLabel, type Case, type Db, type Person } from "../../../../icts/model";

export type DraftKind = "pay" | "doc" | "schedule";
export const DRAFT_KINDS: { id: DraftKind; label: string }[] = [
  { id: "pay", label: "Pay query reply" },
  { id: "doc", label: "Document request" },
  { id: "schedule", label: "Schedule confirmation" },
];
export const kindLabel = (k: DraftKind) => DRAFT_KINDS.find((x) => x.id === k)!.label;
export const kindOfLabel = (label?: string): DraftKind | null => DRAFT_KINDS.find((x) => x.label === label)?.id || null;

/** Which template fits a case. */
export function templateFor(c: Case): DraftKind {
  const text = (c.subject + " " + c.message).toLowerCase();
  if (c.type === "Pay query") return "pay";
  if (c.links.payroll && c.links.shiftIds?.length && c.type !== "Absence") return "pay";
  if (c.type === "Employment query" || /letter|payslip|copies|document|certificate of/.test(text)) return "doc";
  return "schedule";
}

const linkedRow = (db: Db, c: Case): AttRow | null => {
  const id = c.links.shiftIds?.[0];
  return id ? attendanceOf(db, id) : null;
};

/** The payable minutes the records support for a linked shift, before or after review. */
export function verifiedMins(db: Db, r: AttRow): number {
  if (r.resolution) return r.resolution.payableMins;
  if (r.state === "exception") return proposedPayable(db, r);
  return r.payableMins ?? r.scheduledMins - r.breakMins;
}

function clockText(r: AttRow): string {
  const live = r.clocks.filter((k) => !k.voided && k.personId === r.shift.personId);
  if (!live.length) return "no clock records for the shift";
  const ins = live.filter((k) => k.dir === "in");
  const outs = live.filter((k) => k.dir === "out");
  const parts: string[] = [];
  if (ins.length > 1) parts.push(ins.length + " clock-ins, at " + ins.map((k) => hhmm(k.at)).join(" and "));
  else if (ins.length) parts.push("in at " + hhmm(ins[0].at));
  else parts.push("no clock-in recorded");
  if (outs.length) parts.push("out at " + hhmm(outs[outs.length - 1].at));
  else parts.push("no clock-out recorded");
  return parts.join(", ");
}

/** What the agent reads, in order, shown as its steps while it works. */
export function gatherSteps(db: Db, c: Case, kind: DraftKind): string[] {
  const p = personOf(db, c.personId);
  const steps = ["Reading " + (p ? p.first + "'s" : "the") + " request"];
  const r = linkedRow(db, c);
  if (kind === "pay" && r) {
    steps.push("Roster: " + r.site.code + " " + DAY_SHORT[r.shift.day] + " " + r.shift.kind + ", " + hhmm(r.shift.start) + " to " + hhmm(r.shift.end));
    steps.push("ID card records: " + clockText(r));
    steps.push(r.timesheet ? "Supervisor timesheet: " + hrs(r.timesheet.minutes) : "Supervisor timesheet: not yet uploaded");
    steps.push(r.planet ? "Planet record: " + r.planet.hours + " h, code " + r.planet.payCode : "Planet record: not yet imported");
  } else if (kind === "doc") {
    steps.push("Personnel record: role, start date, contract");
  } else {
    steps.push("Published roster for " + (p ? p.first : "the officer") + ", week 50");
    if (p?.leave) steps.push("Leave on file: " + p.leave.type);
  }
  steps.push("Drafting the " + kindLabel(kind).toLowerCase());
  return steps;
}

/** One paragraph for the case notes: what the agent found and drafted. */
export function agentSummary(db: Db, c: Case, kind: DraftKind): string {
  const r = linkedRow(db, c);
  const head = "Classified as " + c.type.toLowerCase() + ". ";
  if (kind === "pay" && r) {
    const v = verifiedMins(db, r);
    const bits = [
      "Checked the roster, ID card records, supervisor timesheet and Planet record for " + r.site.code + " " + dayLabel(r.shift.day) + " " + r.shift.kind + ".",
      "Clocks show " + clockText(r) + ".",
      r.timesheet ? "Timesheet: " + hrs(r.timesheet.minutes) + (r.timesheet.note ? " (" + r.timesheet.note.replace(/\.$/, "") + ")" : "") + "." : "",
      r.planet ? "Planet holds " + r.planet.hours + " h; the records support " + hrs(v) + " payable." : "",
      r.state === "exception" ? "The attendance exception on this shift is still open in Attendance." : "",
      "Drafted a pay query reply for HR to review.",
    ];
    return head + bits.filter(Boolean).join(" ");
  }
  if (kind === "doc") return head + "Read the personnel record and drafted a " + (isLetter(c) ? "confirmation of employment letter" : "document request reply") + " for HR to review.";
  return head + "Read the published roster and leave on file and drafted a schedule confirmation for HR to review. No decision on the request was made.";
}

const isLetter = (c: Case) => c.type === "Employment query" || /letter|confirm/i.test(c.subject + " " + c.message);

const signOff = (signer: string) => "\n\nKind regards,\n" + signer + "\nHR Administration, ICTS Ireland";

/** The draft itself: a title and an editable body. */
export function draftFor(db: Db, c: Case, kind: DraftKind, signer: string): { title: string; body: string } {
  const p = personOf(db, c.personId);
  if (!p) return { title: kindLabel(kind), body: "" };
  if (kind === "pay") return { title: "Pay query reply: " + p.name, body: payReply(db, c, p, signer) };
  if (kind === "doc") return docReply(db, c, p, signer);
  return { title: "Schedule confirmation: " + p.name, body: scheduleReply(db, c, p, signer) };
}

function payReply(db: Db, c: Case, p: Person, signer: string): string {
  const r = linkedRow(db, c);
  if (!r) {
    return (
      "Dear " + p.first + ",\n\nThank you for your query (" + c.ref + "). We are checking the roster, the ID card clock records, the site supervisor's timesheet and the Planet pay record for the shifts you mention, and we will confirm the hours with you once that check is complete." +
      signOff(signer)
    );
  }
  const s = r.shift;
  const v = verifiedMins(db, r);
  const lines = [
    "Dear " + p.first + ",",
    "Thank you for your query about your hours on " + dayLabel(s.day) + " at " + r.site.code + " (" + c.ref + ").",
    "We checked four records for that shift: the published roster, the ID card clock records, the site supervisor's timesheet and the Planet pay record.",
    [
      "• Roster: " + s.kind + " shift, " + hhmm(s.start) + " to " + hhmm(s.end) + " (" + hrs(r.scheduledMins) + ")",
      "• ID card records: " + clockText(r),
      "• Supervisor's timesheet: " + (r.timesheet ? hrs(r.timesheet.minutes) + (r.timesheet.note ? ", noting \"" + r.timesheet.note.replace(/\.$/, "") + "\"" : "") : "not yet received"),
      "• Planet pay record: " + (r.planet ? r.planet.hours + " h" : "not yet received"),
    ].join("\n"),
  ];
  const planetDiff = r.planet && Math.abs(r.planet.hours * 60 - v) > 1;
  if (planetDiff) {
    lines.push(
      "Your pay preview showed " + r.planet!.hours + " hours because the Planet record holds the rostered hours for the shift. The records support " + hrs(v) + " payable for the shift, after the " + r.breakMins + " minute unpaid break. " +
        "The Planet record has been referred to payroll for correction, and the corrected hours go forward for approval with the " + db.batch.label.split(" · ")[0].toLowerCase() + " payroll (pay date " + db.batch.payDate + ").",
    );
  } else if (r.issues.includes("duplicate")) {
    lines.push("The second card tap is treated as a duplicate and is not counted twice. Both records are kept on file. Your payable hours for the shift are " + hrs(v) + " after the " + r.breakMins + " minute unpaid break, which matches the Planet record.");
  } else {
    lines.push("Your payable hours for the shift are " + hrs(v) + " after the " + r.breakMins + " minute unpaid break" + (r.planet ? ", which matches the Planet record." : "."));
  }
  if (r.issues.includes("planet-rate") && r.planet) {
    lines.push("The Planet record shows a rate of €" + r.planet.rate.toFixed(2) + " an hour, which differs from the rate configured for your contract. This has been referred to payroll to check against your contract before the batch is approved.");
  }
  if (r.state === "exception") lines.push("The hours above are confirmed once the attendance review for the shift is complete.");
  lines.push("If anything still looks wrong on your payslip, reply to this message and we will look at it again.");
  return lines.join("\n\n") + signOff(signer);
}

function docReply(db: Db, c: Case, p: Person, signer: string): { title: string; body: string } {
  if (isLetter(c)) {
    const where = p.relief ? "as part of our relief team, covering sites across " + p.division.toLowerCase() + " security" : "in our " + p.division.toLowerCase() + " security division";
    const body = [
      "To whom it may concern,",
      "This letter confirms that " + p.name + " is employed by ICTS Ireland as a " + p.role.toLowerCase() + ", " + where + ".",
      p.first + " started with ICTS Ireland on " + isoLabel(p.startDate) + " and holds a " + p.contract.toLowerCase() + " contract, with " + p.contractHours + " contracted hours a week.",
      "This letter is issued at " + p.first + "'s request and confirms employment details only.",
    ].join("\n\n");
    return { title: "Confirmation of employment letter: " + p.name, body: body + signOff(signer) };
  }
  const what = /payslip/i.test(c.subject + c.message) ? "copies of your payslips" : "the documents you asked for";
  const body = [
    "Dear " + p.first + ",",
    "Thank you for your request for " + what + " (" + c.ref + ").",
    "We have logged the request and payroll is preparing the copies from the pay records. HR will check them and pass them to you directly.",
    "If you need them by a particular date, reply to this message and let us know.",
  ].join("\n\n");
  return { title: "Document request reply: " + p.name, body: body + signOff(signer) };
}

function scheduleReply(db: Db, c: Case, p: Person, signer: string): string {
  const shifts = shiftsOf(db, p.id);
  const list = shifts.length
    ? shifts.map((s) => "• " + dayLabel(s.day) + ": " + (siteOf(db, s.siteId)?.code || "") + " " + s.kind + " shift, " + hhmm(s.start) + " to " + hhmm(s.end)).join("\n")
    : "• No shifts rostered this week";
  const lines = [
    "Dear " + p.first + ",",
    "Thank you for your message about " + c.subject.charAt(0).toLowerCase() + c.subject.slice(1) + " (" + c.ref + "). This confirms the schedule we hold for you for " + db.batch.label.replace(" · ", ", ") + ":",
    list,
  ];
  if (p.leave) {
    const from = Math.max(0, p.leave.from), to = Math.min(6, p.leave.to);
    lines.push("Leave recorded this week: " + p.leave.type.toLowerCase() + ", " + dayLabel(from) + (to > from ? " to " + dayLabel(to) : "") + ".");
  }
  if (c.type === "Leave request") lines.push("Your leave request has been passed to the roster office for a decision. They will confirm it with you directly. This letter does not approve or refuse the request.");
  if (c.type === "Absence") lines.push("Your absence has been recorded against your schedule. If anything changes, please let your site supervisor know.");
  if (c.links.shiftIds?.length) {
    const s = shiftOf(db, c.links.shiftIds[0]);
    if (s) lines.push("This case is linked to your " + dayLabel(s.day) + " " + s.kind + " shift at " + (siteOf(db, s.siteId)?.code || "") + ".");
  }
  lines.push("If any of this is not what you expected, reply to this message and we will check it.");
  return lines.join("\n\n") + signOff(signer);
}
