/* The six ICTS agents. One source of truth for their ids, names and looks: AGENT_DEFS in
   data.js uses the same ids, names, shapes and tints, so <ActorFace name="Roster Assistant">
   and the Agents page draw the same ball. Every agent proposes; a person approves. */
export type IctsAgentId = "roster" | "attendance" | "payroll" | "hradmin" | "training" | "exec";

export const ICTS_AGENTS: { id: IctsAgentId; name: string; shape: string; tint: string; module: string; does: string }[] = [
  { id: "roster", name: "Roster Assistant", shape: "crown-pebble", tint: "#1b2430", module: "Rostering",
    does: "Finds cover, checks rest, hours, qualifications and availability, and proposes assignments for a person to confirm." },
  { id: "attendance", name: "Attendance Reconciliation Agent", shape: "shield", tint: "#16241f", module: "Attendance",
    does: "Matches ID card clocks to the roster and timesheets, explains each exception and drafts supervisor confirmations." },
  { id: "payroll", name: "Payroll Verification Agent", shape: "control-cube", tint: "#191c1f", module: "Payroll",
    does: "Checks roster, attendance, timesheet and Planet line by line and prepares verified lines for approval. Never runs payroll." },
  { id: "hradmin", name: "HR Administration Agent", shape: "offset-pebble", tint: "#241b2e", module: "HR",
    does: "Classifies incoming cases, gathers records and drafts replies and letters for HR to edit and approve. Never sends." },
  { id: "training", name: "Training Oversight Agent", shape: "low-dome", tint: "#2a2118", module: "Training",
    does: "Watches certificate expiry, flags rostered officers who need review and drafts reminders and refresher tasks." },
  { id: "exec", name: "Executive Intelligence Agent", shape: "executive-capsule", tint: "#10282a", module: "Performance",
    does: "Summarises the week for directors: coverage, exceptions, payroll readiness, compliance and where time was recovered." },
];
export const agentName = (id: IctsAgentId) => ICTS_AGENTS.find((a) => a.id === id)!.name;
