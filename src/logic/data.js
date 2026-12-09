/* Demo data and pure helpers for the Pulse prototype (ICTS Ireland). */
import { getDb, JOE_SHIFT } from "../icts/store";
import { attendanceOf, coverage, decisions, exceptions, explain, payrollSummary, personOf, shiftLabel, shiftOf, suggestCover, trainingRows, trainingSummary } from "../icts/derive";

const INK="var(--ink)", BODY="var(--body)", DIM="var(--dim)", FAINT="var(--faint)";
const LIME="var(--accent)", GREEN="var(--ok)", AMBER="var(--warn)", RED="var(--bad)", NEUTRAL="var(--neutral)";
const MONO="var(--mono)";

const ICONS = {
  navHome:"M12 3.2 3.6 9.1v10a1.5 1.5 0 0 0 1.5 1.5h13.8a1.5 1.5 0 0 0 1.5-1.5v-10L12 3.2Z M8.9 13.1h2l1-2.6 1.5 5 1.1-2.4h1.6",
  navAgents:"M12 2.4v2.3 M12 2.4a.9.9 0 1 0 0-.02 M8.2 6.5h7.6A2.2 2.2 0 0 1 18 8.7v5.1a2.2 2.2 0 0 1-2.2 2.2H8.2A2.2 2.2 0 0 1 6 13.8V8.7a2.2 2.2 0 0 1 2.2-2.2Z M9.9 10.6v1.4 M14.1 10.6v1.4 M6 10h-1.9 M18 10h1.9 M9.2 18.6h5.6 M9.2 21.2h5.6",
  navDash:"M4 5.6h7.2v5.1H4V5.6Z M13.6 5.6H20v8.6h-6.4V5.6Z M4 13.1h7.2v5.3H4v-5.3Z M13.6 16.6H20v1.8h-6.4v-1.8Z",
  navWork:"M9.4 4.4h5.2a1.4 1.4 0 0 1 1.4 1.4v1.1h2.4A1.6 1.6 0 0 1 20 8.5v9.1a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 17.6V8.5a1.6 1.6 0 0 1 1.6-1.6H8V5.8a1.4 1.4 0 0 1 1.4-1.4Z M8 6.9h8 M9.6 13.3l1.8 1.8 3.4-3.6",
  navRecords:"M12 3.6c3.9 0 7 1.1 7 2.5S15.9 8.6 12 8.6 5 7.5 5 6.1 8.1 3.6 12 3.6Z M5 6.1v5.7c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6.1 M5 11.8v5.7c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-5.7",
  navActivity:"M4.6 4.6h14.8A1.6 1.6 0 0 1 21 6.2v11.6a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 17.8V6.2a1.6 1.6 0 0 1 1.6-1.6Z M6 12.4h2.2l1.5-4.1 2.3 8 1.9-5.4 1.2 1.5H18",
  navAdmin:"M12 2.9 5 5.6v5.9c0 4 2.8 7.1 7 8.6 4.2-1.5 7-4.6 7-8.6V5.6L12 2.9Z M12 8.6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z M8.8 16.3a3.6 3.6 0 0 1 6.4 0",
  helios:"M21 11.5a8.4 8.4 0 0 1-9 8.4 9.9 9.9 0 0 1-4-.8L3 21l1.9-4.9A8.3 8.3 0 0 1 4 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z M8 12h1.6l1.2-2.6 1.6 5 1.4-2.4H16",
  inbox:"M3 13h4l1.5 3h7l1.5-3h4 M3 13l2.4-7A2 2 0 0 1 7.3 4.6h9.4a2 2 0 0 1 1.9 1.4L21 13v4.4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V13Z",
  work:"M6 4.6h12a1.6 1.6 0 0 1 1.6 1.6v12.2A1.6 1.6 0 0 1 18 20H6a1.6 1.6 0 0 1-1.6-1.6V6.2A1.6 1.6 0 0 1 6 4.6Z M8.4 10.4l1.9 1.9 3.9-3.9 M8.4 15.6h7.2",
  approvals:"M12 3.6 19.5 6v6.1c0 4-3.1 6.9-7.5 8.3-4.4-1.4-7.5-4.3-7.5-8.3V6L12 3.6Z M9.2 12.2l2 2 3.6-3.7",
  insights:"M4.5 19.5V13 M9.7 19.5V7.5 M14.9 19.5v-8 M20 19.5V5",
  people:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9",
  orgs:"M4.5 20V6.4A1.4 1.4 0 0 1 5.9 5h6.2a1.4 1.4 0 0 1 1.4 1.4V20 M13.5 10.5h4.6A1.4 1.4 0 0 1 19.5 12v8 M3 20h18 M7.5 8.5h2.5 M7.5 12h2.5 M7.5 15.5h2.5",
  teams:"M9 12a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 12Z M16.5 12.5a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z M2.6 19.6c.8-2.8 3.2-4.4 6.4-4.4s5.6 1.6 6.4 4.4 M17 15.4c2.2.4 3.7 1.8 4.3 4.2",
  locations:"M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z M12 12.8a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z",
  visits:"M8 4v3 M16 4v3 M4.5 9.5h15 M6.4 6h11.2A1.9 1.9 0 0 1 19.5 8v10a1.9 1.9 0 0 1-1.9 1.9H6.4A1.9 1.9 0 0 1 4.5 18V8A1.9 1.9 0 0 1 6.4 6Z M9 13.5l1.6 1.6 3.4-3.4",
  autos:"M18.5 8.5A5 5 0 0 0 8.9 7.3 3.8 3.8 0 0 0 6 14.6 M8 17.5l3.2 3.2 M11.2 20.7l3.2-3.2 M11.2 20.7V9.6",
  health:"M3 12.5h3.4l2-5 3 10 2.2-5H21",
  modules:"M6.6 4.4h10.8a2.2 2.2 0 0 1 2.2 2.2v10.8a2.2 2.2 0 0 1-2.2 2.2H6.6a2.2 2.2 0 0 1-2.2-2.2V6.6a2.2 2.2 0 0 1 2.2-2.2Z M4.4 9.6h15.2 M9.6 19.6V9.6",
  agents:"M8.5 3.6h7A2.4 2.4 0 0 1 17.9 6v5.6a2.4 2.4 0 0 1-2.4 2.4h-7A2.4 2.4 0 0 1 6.1 11.6V6a2.4 2.4 0 0 1 2.4-2.4Z M9.6 8.2h.01 M14.4 8.2h.01 M12 14v2.6 M7.6 20.4h8.8 M12 16.6c-2.4 0-4.4 1.7-4.4 3.8h8.8c0-2.1-2-3.8-4.4-3.8Z",
  dash:"M4.4 4.4h6v6h-6v-6Z M13.6 4.4h6v3.6h-6V4.4Z M13.6 11.6h6v8h-6v-8Z M4.4 14h6v5.6h-6V14Z",
  files:"M5 7.2a1.8 1.8 0 0 1 1.8-1.8h3l1.8 2.2h5.6A1.8 1.8 0 0 1 19 9.4v7.4a1.8 1.8 0 0 1-1.8 1.8H6.8A1.8 1.8 0 0 1 5 16.8V7.2Z",
  pulseLine:"M2.5 12.5h3.6l2.1-6.4 3.2 12.2 2.6-8.4 1.8 2.6h5.7",
  records:"M6.4 3.6h7.4l4.2 4.2v12.6H6.4V3.6Z M13.4 3.8v4.2h4.2 M9 12.4h6 M9 16h4",
  tree:"M4.5 6h5 M4.5 12h5 M4.5 18h5 M12.5 6h7 M12.5 12h7 M12.5 18h7",
  graph:"M7 7.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M17.6 10.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M9.4 21.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z M8.6 6.4l7.6 2.6 M15.8 11.4l-5.6 5.2",
  bell:"M6 8.5a6 6 0 0 1 12 0c0 6.5 2.6 8.5 2.6 8.5H3.4S6 15 6 8.5Z M10.3 20.5a1.94 1.94 0 0 0 3.4 0",
  brief:"M3.5 17.5h17 M7 17.5a5 5 0 0 1 10 0 M12 5v2.6 M5.4 9.9l1.8 1.3 M18.6 9.9l-1.8 1.3 M9 20.5h6"
};

/* Ontology stays first and is never removed (PulseLogic enforces this too). */
const REC_SECTIONS = [
  {id:"ontology", label:"Ontology", blurb:"How every record connects: sites, officers, shifts, clocks, pay lines and the paths between them."},
  {id:"files", label:"Files", blurb:"Assignment instructions, policies and certificates, indexed where Helios can read them."},
  {id:"contacts", label:"Contacts", blurb:"HQ staff, site supervisors and officers, plus anonymised client site contacts."},
  {id:"data", label:"Data", blurb:"The tools that used to be silos (all simulated here), the one database they feed, and each team's tables."}
];

/* [name, role, email, organisation, tag, tint]. Fictional people; client sites are anonymised. */
const CONTACTS = [
  ["Alan McEvoy","Director of Operations","alan.mcevoy@icts.ie","ICTS Ireland","staff","var(--accent)"],
  ["Eoin Gallagher","Managing Director","eoin.gallagher@icts.ie","ICTS Ireland","staff","#9fd6f0"],
  ["Ciara Doyle","Roster Administrator","ciara.doyle@icts.ie","ICTS Ireland","staff","#e6c78a"],
  ["Niall Brennan","Payroll Administrator","niall.brennan@icts.ie","ICTS Ireland","staff","#c8b4f0"],
  ["Sinéad Kavanagh","HR Administrator","sinead.kavanagh@icts.ie","ICTS Ireland","staff","#e2a08c"],
  ["Declan Hughes","Training Administrator","declan.hughes@icts.ie","ICTS Ireland","staff","#a8e0c0"],
  ["Joe Bloggs","Relief officer","joe.bloggs@officers.icts.ie","ICTS Ireland, relief pool","staff","#9fd6f0"],
  ["Seán Murphy","Security officer, FS-01","sean.murphy@officers.icts.ie","ICTS Ireland","staff","#e6c78a"],
  ["Client contact, DC-02","Facilities lead","dc02.contact@client.example","Client site DC-02 (anonymised)","customer","#9fd6f0"],
  ["Client contact, AV-03","Security manager","av03.contact@client.example","Client site AV-03 (anonymised)","customer","#c8b4f0"]
];

const FILE_TREE = [
  {type:"folder", id:"f-sites", name:"Sites", depth:0},
  {type:"file", id:"fl-1", name:"Assignment instructions DC-05 (v4).docx", depth:1, parent:"f-sites", indexed:true,
   path:"Sites / DC-05", title:"Assignment instructions DC-05 (v4)",
   facts:[["TYPE","Word · 9 pages"],["UPDATED","14 Oct 2026"],["INDEXED","All 9 pages"],["OWNER","Ciara Doyle"]],
   body:["Sets out the post orders summary for DC-05: four posts on days and three on nights, twelve-hour shifts, handover at 07:00 and 19:00.",
     "Every officer on the site needs a current PSA licence and the data centre site induction, renewed every twelve months.",
     "The relieving officer signs the occurrence book before the outgoing officer clocks out at the gate reader."],
   links:[["DC-05","location"],["Ciara Doyle","person"],["Roster checks","workflow"]]},
  {type:"file", id:"fl-2", name:"Post orders summary AV-03.pdf", depth:1, parent:"f-sites", indexed:true,
   path:"Sites / AV-03", title:"Post orders summary AV-03",
   facts:[["TYPE","PDF · 5 pages"],["UPDATED","2 Sep 2026"],["INDEXED","All 5 pages"],["OWNER","Ciara Doyle"]],
   body:["Six posts on days and four on nights. Every officer needs current aviation security training before working a post.",
     "Lapsed evidence means the rostered shift is reviewed by a person before it is worked. The platform flags it; it never removes anyone on its own."],
   links:[["AV-03","location"],["Conor Dunne","person"],["Certificate expiry check","workflow"]]},
  {type:"folder", id:"f-policy", name:"Policies", depth:0},
  {type:"file", id:"fl-3", name:"Working time policy 2026.pdf", depth:1, parent:"f-policy", indexed:true,
   path:"Policies / Working time", title:"Working time policy 2026",
   facts:[["TYPE","PDF · 6 pages"],["ADDED","12 Jan 2026"],["INDEXED","All 6 pages"],["OWNER","Sinéad Kavanagh"]],
   body:["Weekly hours average no more than 48. Every officer gets at least 11 consecutive hours of rest between shifts.",
     "A twelve-hour shift carries a 30 minute unpaid break. Clock records within 10 minutes of the rostered times count as on time.",
     "These are the settings the Roster Assistant checks before it proposes anyone, and they are editable in Settings."],
   links:[["Roster checks","workflow"],["Rostering","area"]]},
  {type:"file", id:"fl-4", name:"Data protection policy for officers.pdf", depth:1, parent:"f-policy", indexed:false,
   path:"Policies / Data protection", title:"Data protection policy for officers",
   facts:[["TYPE","PDF · 11 pages"],["ADDED","3 Mar 2026"],["INDEXED","Not indexed"],["OWNER","Sinéad Kavanagh"]],
   body:["How officer records, badge data and HR cases are held and who may see them. Not indexed, so Helios cannot answer questions from it yet.",
     "Indexing it would let the HR Administration Agent quote the right section when it drafts a reply."],
   links:[["HR","area"],["Sinéad Kavanagh","person"]]},
  {type:"folder", id:"f-pay", name:"Payroll", depth:0},
  {type:"file", id:"fl-5", name:"Week 50 batch notes PB-2026-50.docx", depth:1, parent:"f-pay", indexed:true,
   path:"Payroll / Week 50", title:"Week 50 batch notes PB-2026-50",
   facts:[["TYPE","Word · 2 pages"],["ADDED","9 Dec 2026"],["INDEXED","Both pages"],["OWNER","Niall Brennan"]],
   body:["Pay date Friday 18 December. Lines move to final approval once roster, ID card clocks, the site timesheet and the Planet record agree.",
     "Exceptions stay out of the batch until a person resolves them. Approval is by the Director of Operations or the Managing Director.",
     "The export to Planet is a simulated CSV in this demo. Nothing here runs payroll."],
   links:[["Payroll","area"],["Niall Brennan","person"],["Payroll verification","workflow"]]},
  {type:"file", id:"fl-6", name:"Planet shift export 2026-12-09.csv", depth:1, parent:"f-pay", indexed:false,
   path:"Payroll / Imports", title:"Planet shift export 2026-12-09",
   facts:[["TYPE","CSV · simulated"],["ADDED","9 Dec 2026, 07:45"],["INDEXED","Not indexed"],["OWNER","Niall Brennan"]],
   body:["The daily pay-record export from Planet, simulated for the demo. Planet stays the pay system of record.",
     "Files like this are stored but not indexed by default. The figures Helios quotes come from the verified pay lines, not from here."],
   links:[["Payroll","area"],["Planet import","workflow"]]},
  {type:"folder", id:"f-train", name:"Training evidence", depth:0},
  {type:"file", id:"fl-7", name:"Aviation security training, Conor Dunne.pdf", depth:1, parent:"f-train", indexed:true,
   path:"Training evidence / AV-03", title:"Aviation security training, Conor Dunne",
   facts:[["TYPE","PDF · 1 page"],["EXPIRED","30 Nov 2026"],["INDEXED","Whole page"],["OWNER","Declan Hughes"]],
   body:["Certificate from last year's classroom course. It lapsed on 30 November.",
     "The Training Oversight Agent flagged his AV-03 shifts for review and drafted a renewal task. Declan Hughes owns the booking."],
   links:[["Conor Dunne","person"],["AV-03","location"],["Certificate expiry check","workflow"]]}
];

/* [name, kind, x, y, primary, what it is]. Kinds: entity, ledger (read from a source system), module, predicate. */
const ONTO_NODES = [
  ["Site","entity",500,300,1,"The 13 anonymised sites. Each holds its posts, required qualifications and supervisor."],
  ["Officer","entity",300,190,1,"One record per officer: contract, rate, availability, badge and qualifications."],
  ["Shift","entity",700,190,1,"A rostered post at a site, day or night, with every amendment kept."],
  ["Qualification","entity",250,430,1,"Licence and training evidence with completion and expiry dates."],
  ["Case","entity",690,430,1,"HR cases: pay queries, leave, absence and correspondence, with their drafts."],
  ["Approval","entity",850,320,0,"Pay lines, overtime and drafts waiting on an authorised person. Each decision is written as them."],
  ["Clock record","ledger",390,95,0,"ID card swipes from the simulated export. Originals are never edited."],
  ["Pay line","ledger",620,95,0,"Verified hours per officer, checked against the Planet record."],
  ["Timesheet","module",860,470,0,"Site supervisor workbooks from Excel, signed off per site."],
  ["File","entity",140,300,0,"Documents against any record: assignment instructions, policies, certificates."],
  ["based at","predicate",395,240,0,"Officer → Site."],
  ["rostered at","predicate",605,240,0,"Shift → Site."],
  ["holds","predicate",360,370,0,"Officer → Qualification."],
  ["concerns","predicate",600,370,0,"Case → Officer or Shift."],
  ["attached to","predicate",140,372,0,"File → anything."]
];

const ONTO_EDGES = [
  [500,300,300,190],[500,300,700,190],[500,300,250,430],[500,300,690,430],
  [500,300,850,320],[500,300,390,95],[500,300,620,95],[500,300,140,300],
  [300,190,250,430],[700,190,860,470],[690,430,850,320],[690,430,860,470],
  [300,190,140,300],[390,95,620,95]
];

const REC_TEMPLATES = [
  ["Field sheet","Records","Labelled fields in a grid. The default for an officer, site or region.",
   "M5 5.5h14v13H5v-13Z M5 10h14 M12 10v8.5","grid"],
  ["Contact card","Records","A portrait, key fields and every linked record in one compact panel.",
   "M12 11.5a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z M5.5 19c.8-3 3.3-4.7 6.5-4.7s5.7 1.7 6.5 4.7","card"],
  ["Directory","Records","A sortable table of many records at once, built for lists.",
   "M4.5 6.5h15 M4.5 12h15 M4.5 17.5h15 M4.5 6.5h.01 M4.5 12h.01 M4.5 17.5h.01","rows"],
  ["Timeline","Case work","Ordered events with who did what and when. Good for an HR case or an incident.",
   "M12 3.5v17 M12 7.5h6 M12 13h-6 M12 18h6","timeline"],
  ["Kanban board","Case work","Cards in columns by status. For anything that moves through stages.",
   "M5 5h4.5v14H5V5Z M9.75 5h4.5v9h-4.5V5Z M14.5 5H19v6h-4.5V5Z","kanban"],
  ["Checklist","Case work","Ticked steps in order, with an owner and a due date on each.",
   "M5 6.5h2l1.4 1.4L11 5.5 M5 12.5h2l1.4 1.4 2.6-2.4 M5 18.5h2l1.4 1.4 2.6-2.4 M15 6.5h4 M15 12.5h4 M15 18.5h4","checklist"],
  ["Ledger","Finance","Rows and running totals. For anything with amounts and dates.",
   "M4 6h16 M4 12h16 M4 18h16 M9 3.5v17","ledger"],
  ["Pay summary","Finance","Line items, totals and a status, built to be checked before anyone approves.",
   "M7 3.5h10v17H7v-17Z M9.5 8h5 M9.5 11.5h5 M9.5 15h3","invoice"],
  ["Document","Notes","Long-form text with linked records pulled out down the side.",
   "M7 3.5h7l5 5v12H7v-17Z M14 3.7v5h5 M10 13h6 M10 16.5h4","document"],
  ["Gallery","Notes","A wall of images and files with a caption on each, for a site or a post.",
   "M4.5 6h6v6h-6V6Z M13.5 6h6v6h-6V6Z M4.5 14h6v4h-6v-4Z M13.5 14h6v4h-6v-4Z","gallery"],
  ["Map & locations","Ops","A pinboard of places, with the record's fields beside each pin.",
   "M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z M12 12.8a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z","map"],
  ["Schedule","Ops","A calendar of bookings against this record, with recurring rules.",
   "M8 4v3 M16 4v3 M4.5 9.5h15 M6.4 6h11.2A1.9 1.9 0 0 1 19.5 8v10a1.9 1.9 0 0 1-1.9 1.9H6.4A1.9 1.9 0 0 1 4.5 18V8A1.9 1.9 0 0 1 6.4 6Z","schedule"]
];
const REC_TEMPLATE_CATS = ["All","Records","Case work","Finance","Notes","Ops"];

/* ---- admin hub ---- */
/* ---- admin hub: 13 settings areas in five groups ---- */
const PEOPLE = [
  ["Eoin Gallagher","Managing Director","eoin.gallagher@icts.ie","ICTS HQ, Dublin","active","Admin","1 h ago"],
  ["Ciara Doyle","Roster Administrator","ciara.doyle@icts.ie","ICTS HQ, Dublin","active","Manager","3 min ago"],
  ["Niall Brennan","Payroll Administrator","niall.brennan@icts.ie","ICTS HQ, Dublin","active","Manager","12 min ago"],
  ["Sinéad Kavanagh","HR Administrator","sinead.kavanagh@icts.ie","ICTS HQ, Dublin","active","Manager","26 min ago"],
  ["Declan Hughes","Training Administrator","declan.hughes@icts.ie","ICTS HQ, Dublin","active","Standard","54 min ago"],
  ["Client contact, DC-02","Facilities lead · client site","dc02.contact@client.example","None","external","External","2 days ago"]
];
const ROLE_LEVELS = ["Admin","Manager","Standard","External"];
const PERM_KEYS = [["view","View records"],["edit","Edit records"],["approve","Approve payroll"]];
const GRANT_DEFS = [
  ["view","View records","Read anything in scope"],
  ["edit","Edit records","Create and change records"],
  ["approve","Approve decisions","Say yes to parked work"],
  ["pay","Final payroll approval","Approve verified pay lines"],
  ["export","Export data","Download and share out"],
  ["agents","Manage agents","Create and grant agents"],
  ["settings","Change settings","Working time, roles, integrations"],
  ["audit","Read the audit log","Every action, everyone"]
];
const ROLE_SCOPES = ["All records","Their sites","Assigned only"];
const DEFAULT_PERMS = {Admin:{view:true,edit:true,approve:true}, Manager:{view:true,edit:true,approve:true},
  Standard:{view:true,edit:true,approve:false}, External:{view:true,edit:false,approve:false}};
/* Every connection in this demo is simulated: no live API, credentials or write-back. */
const INTEGRATIONS = [
  {name:"Planet", blurb:"Pay records per shift, read from a daily export. Planet stays the pay system of record.", tint:"#6ad0f0", status:"simulated", statusKind:"ok",
   glyph:"M4.5 12a7.5 7.5 0 0 1 12.8-5.3 M19.5 12a7.5 7.5 0 0 1-12.8 5.3 M17.3 4v3.3h-3.3 M6.7 20v-3.3H10",
   lastSync:"07:45", usage:"Daily export file", auth:"Simulated export", scopes:["Read"]},
  {name:"ID card system", blurb:"Badge swipes from every site reader. Original swipes are never edited.", tint:"#5fe0a8", status:"simulated", statusKind:"ok",
   glyph:"M5 6.5h14v11H5v-11Z M8.5 10.5h3 M8.5 13.5h5 M15.5 11v2",
   lastSync:"07:30", usage:"Export on demand", auth:"Simulated export", scopes:["Read"]},
  {name:"Microsoft 365", blurb:"Letters, policies and supervisor confirmations through Outlook and Teams.", tint:"#8fa6ff", status:"simulated", statusKind:"ok",
   glyph:"M4 7.2 12 13 20 7.2 M4 7.2v10.6h16V7.2 M4 7.2 8.5 4h7L20 7.2",
   lastSync:"07:52", usage:"Documents and messages", auth:"Simulated", scopes:["Read","Draft"]},
  {name:"Excel", blurb:"Weekly site timesheet workbooks, signed off by each site supervisor.", tint:"#7fd8a4", status:"simulated", statusKind:"ok",
   glyph:"M4 8 12 4.5 20 8 12 11.5 4 8Z M4 13 12 16.5 20 13 M4 18 12 21.5 20 18",
   lastSync:"07:40", usage:"Workbook upload", auth:"Simulated upload", scopes:["Read"]},
  {name:"Articulate 360", blurb:"Course completions and dates from the training platform's reporting export.", tint:"#e6c78a", status:"simulated", statusKind:"ok",
   glyph:"M3 9.2 12 5l9 4.2-9 4.2L3 9.2Z M6.5 11v4.2c1.6 1.6 3.4 2.3 5.5 2.3s3.9-.7 5.5-2.3V11",
   lastSync:"Mon 06:00", usage:"Completion export", auth:"Simulated export", scopes:["Read"]}
];

/* Background catalogue. Each entry is pure CSS so a tile is the real thing at
   thumbnail size, not a picture of it. */
const BG_DEFS = [
  {id:"bloom", name:"Bloom", cat:"Signature",
   css:"background:radial-gradient(60% 48% at 50% 34%, var(--accent-faint), transparent 72%), radial-gradient(44% 38% at 16% 84%, rgba(255,255,255,.05), transparent 70%)",
   thumb:"background:radial-gradient(62% 58% at 46% 34%, var(--accent-soft), transparent 74%), radial-gradient(50% 46% at 82% 84%, rgba(255,255,255,.08), transparent 72%), var(--surface-2)"},
  {id:"mist", name:"Mist", cat:"Signature",
   css:"background:radial-gradient(52% 44% at 24% 22%, rgba(255,255,255,.07), transparent 70%), radial-gradient(56% 46% at 80% 76%, rgba(255,255,255,.05), transparent 72%)",
   thumb:"background:radial-gradient(58% 52% at 24% 22%, rgba(255,255,255,.16), transparent 72%), radial-gradient(60% 54% at 82% 78%, rgba(255,255,255,.10), transparent 74%), var(--surface-2)"},
  {id:"grid", name:"Grid", cat:"Signature",
   css:"background-image:linear-gradient(var(--border) 1px, transparent 1px),linear-gradient(90deg, var(--border) 1px, transparent 1px);background-size:56px 56px;mask-image:radial-gradient(62% 56% at 50% 46%, #000, transparent 78%);-webkit-mask-image:radial-gradient(62% 56% at 50% 46%, #000, transparent 78%)",
   thumb:"background-color:var(--surface-2);background-image:linear-gradient(var(--border-strong) 1px, transparent 1px),linear-gradient(90deg, var(--border-strong) 1px, transparent 1px);background-size:14px 14px"},
  {id:"none", name:"None", cat:"Signature", css:"", thumb:"background:var(--surface-2)"},

  {id:"aurora", name:"Aurora", cat:"Gradient",
   css:"background:radial-gradient(70% 52% at 18% 8%, var(--bloom-a), transparent 66%), radial-gradient(64% 48% at 84% 22%, var(--bloom-b), transparent 68%), radial-gradient(70% 60% at 50% 104%, var(--bloom-c), transparent 70%);filter:blur(24px)",
   thumb:"background:radial-gradient(72% 60% at 16% 6%, var(--bloom-a), transparent 68%), radial-gradient(66% 54% at 86% 24%, var(--bloom-b), transparent 70%), radial-gradient(74% 66% at 50% 108%, var(--bloom-c), transparent 72%), var(--surface-2)"},
  {id:"horizon", name:"Horizon", cat:"Gradient",
   css:"background:linear-gradient(180deg, transparent 0%, var(--accent-faint) 58%, transparent 100%), radial-gradient(90% 40% at 50% 72%, var(--accent-soft), transparent 70%)",
   thumb:"background:linear-gradient(180deg, var(--surface-2) 0%, var(--accent-faint) 58%, var(--surface-2) 100%), radial-gradient(90% 44% at 50% 74%, var(--accent-soft), transparent 70%)"},
  {id:"dusk", name:"Dusk", cat:"Gradient",
   css:"background:linear-gradient(200deg, var(--bloom-c) -10%, transparent 46%), linear-gradient(20deg, var(--bloom-b) -10%, transparent 52%);opacity:.5",
   thumb:"background:linear-gradient(200deg, var(--bloom-c) -12%, transparent 48%), linear-gradient(20deg, var(--bloom-b) -12%, transparent 54%), var(--surface-2)"},
  {id:"ember", name:"Ember", cat:"Gradient",
   css:"background:radial-gradient(60% 70% at 84% 96%, var(--bloom-a), transparent 64%), radial-gradient(50% 60% at 10% 96%, var(--bloom-c), transparent 66%)",
   thumb:"background:radial-gradient(64% 76% at 84% 100%, var(--bloom-a), transparent 66%), radial-gradient(54% 66% at 8% 100%, var(--bloom-c), transparent 68%), var(--surface-2)"},

  {id:"mesh", name:"Mesh", cat:"Abstract",
   css:"background-image:radial-gradient(var(--border-strong) 1px, transparent 1px);background-size:22px 22px;mask-image:radial-gradient(70% 62% at 50% 46%, #000, transparent 76%);-webkit-mask-image:radial-gradient(70% 62% at 50% 46%, #000, transparent 76%)",
   thumb:"background-color:var(--surface-2);background-image:radial-gradient(var(--border-strong) 1px, transparent 1px);background-size:8px 8px"},
  {id:"contour", name:"Contour", cat:"Abstract",
   css:"background:repeating-radial-gradient(circle at 30% 110%, transparent 0 22px, var(--border) 22px 23px);mask-image:radial-gradient(80% 70% at 40% 80%, #000, transparent 78%);-webkit-mask-image:radial-gradient(80% 70% at 40% 80%, #000, transparent 78%)",
   thumb:"background:repeating-radial-gradient(circle at 26% 116%, var(--surface-2) 0 9px, var(--border-strong) 9px 10px)"},
  {id:"weave", name:"Weave", cat:"Abstract",
   css:"background:repeating-linear-gradient(48deg, transparent 0 16px, var(--border) 16px 17px), repeating-linear-gradient(-48deg, transparent 0 16px, var(--border) 16px 17px);opacity:.7",
   thumb:"background-color:var(--surface-2);background-image:repeating-linear-gradient(48deg, transparent 0 7px, var(--border-strong) 7px 8px), repeating-linear-gradient(-48deg, transparent 0 7px, var(--border-strong) 7px 8px)"},
  {id:"halo", name:"Halo", cat:"Abstract",
   css:"background:repeating-radial-gradient(circle at 50% 50%, transparent 0 46px, var(--accent-line) 46px 47px);mask-image:radial-gradient(60% 60% at 50% 50%, #000, transparent 72%);-webkit-mask-image:radial-gradient(60% 60% at 50% 50%, #000, transparent 72%)",
   thumb:"background:repeating-radial-gradient(circle at 50% 50%, var(--surface-2) 0 11px, var(--accent-line) 11px 12px)"},
  {id:"drift", name:"Drift", cat:"Abstract",
   css:"background:conic-gradient(from 210deg at 32% 38%, var(--bloom-b), transparent 38%), conic-gradient(from 20deg at 76% 70%, var(--bloom-a), transparent 34%);filter:blur(30px);opacity:.6",
   thumb:"background:conic-gradient(from 210deg at 32% 38%, var(--bloom-b), transparent 38%), conic-gradient(from 20deg at 76% 70%, var(--bloom-a), transparent 34%), var(--surface-2)"},
  {id:"scan", name:"Scanlines", cat:"Abstract",
   css:"background:repeating-linear-gradient(0deg, var(--border) 0 1px, transparent 1px 7px);mask-image:linear-gradient(180deg, #000, transparent 88%);-webkit-mask-image:linear-gradient(180deg, #000, transparent 88%)",
   thumb:"background-color:var(--surface-2);background-image:repeating-linear-gradient(0deg, var(--border-strong) 0 1px, transparent 1px 5px)"}
];

const THEMES = [
  {id:"icts", label:"ICTS navy", group:"Dark", bg:"#070d18", surface:"#0f1a2c", ink:"#eef3fa", accent:"#7fb2ff"},
  {id:"dark", label:"Dark", group:"Dark", bg:"#0b0c0b", surface:"#1a1c19", ink:"#f2f3ef", accent:"#c8f04b"},
  {id:"indigo", label:"Indigo", group:"Dark", bg:"#0a0b13", surface:"#1a1b26", ink:"#f0f1fa", accent:"#8b93ff"},
  {id:"slate", label:"Slate", group:"Dark", bg:"#100e0c", surface:"#211c17", ink:"#f4f0ea", accent:"#e8a14a"},
  {id:"plum", label:"Plum", group:"Dark", bg:"#100a10", surface:"#20151f", ink:"#f6eef4", accent:"#f077b0"},
  {id:"ember", label:"Ember", group:"Dark", bg:"#0b0b0b", surface:"#1c1714", ink:"#f7f3ef", accent:"#f4561a"},
  {id:"harbour", label:"Harbour", group:"Dark", bg:"#0b0e10", surface:"#13171a", ink:"#f3f5f4", accent:"#5ee79a"},
  {id:"cargo", label:"Cargo", group:"Dark", bg:"#0a0a0a", surface:"#1a1c1a", ink:"#f2f5f2", accent:"#4ade80"},
  {id:"ocean", label:"Ocean", group:"Dark", bg:"#080e12", surface:"#141f25", ink:"#eaf4f8", accent:"#4fd4d0"},
  {id:"graphite", label:"Graphite", group:"Dark", bg:"#111112", surface:"#212124", ink:"#f4f4f5", accent:"#f4f4f5"},
  {id:"light", label:"ICTS light", group:"Light", bg:"#eceff4", surface:"#ffffff", ink:"#0d1b2e", accent:"#123d73"},
  {id:"warm", label:"Warm paper", group:"Light", bg:"#faf5ec", surface:"#fffdf9", ink:"#2a2016", accent:"#c9683f"},
  {id:"mist", label:"Mist", group:"Light", bg:"#eef1f4", surface:"#ffffff", ink:"#141e20", accent:"#0e9f6e"},
  {id:"sand", label:"Sand", group:"Light", bg:"#f6f1e6", surface:"#fffdf7", ink:"#221d12", accent:"#7d5fd6"}
];

const ADMIN_ICONS = {
  people:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9",
  teams:"M9 12a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 12Z M16.5 12.5a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z M2.6 19.6c.8-2.8 3.2-4.4 6.4-4.4s5.6 1.6 6.4 4.4 M17 15.4c2.2.4 3.7 1.8 4.3 4.2",
  structure:"M4.5 20V6.4A1.4 1.4 0 0 1 5.9 5h6.2a1.4 1.4 0 0 1 1.4 1.4V20 M13.5 10.5h4.6A1.4 1.4 0 0 1 19.5 12v8 M3 20h18 M7.5 8.5h2.5 M7.5 12h2.5",
  shield:"M12 3.6 19.5 6v6.1c0 4-3.1 6.9-7.5 8.3-4.4-1.4-7.5-4.3-7.5-8.3V6L12 3.6Z M9.2 12.2l2 2 3.6-3.7",
  agent:"M2 12h4l2.5-6 3.5 12 3-8 2 2h5",
  flow:"M18.5 8.5A5 5 0 0 0 8.9 7.3 3.8 3.8 0 0 0 6 14.6 M8 17.5l3.2 3.2 M11.2 20.7l3.2-3.2 M11.2 20.7V9.6",
  plug:"M9 3.5v5 M15 3.5v5 M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0v-3Z M12 17v3.5",
  modules:"M6.6 4.4h10.8a2.2 2.2 0 0 1 2.2 2.2v10.8a2.2 2.2 0 0 1-2.2 2.2H6.6a2.2 2.2 0 0 1-2.2-2.2V6.6a2.2 2.2 0 0 1 2.2-2.2Z M4.4 9.6h15.2 M9.6 19.6V9.6",
  health:"M3 12.5h3.4l2-5 3 10 2.2-5H21",
  lock:"M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5Z M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3",
  audit:"M8 3.5h8l3.5 3.5v13a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5h2Z M9 12h6 M9 16h4",
  brand:"M12 3.5 14.6 9l6.4.6-4.8 4.2 1.4 6.2-5.6-3.3-5.6 3.3 1.4-6.2L3 9.6 9.4 9 12 3.5Z",
  bell:"M6 8.5a6 6 0 0 1 12 0c0 6.5 2.6 8.5 2.6 8.5H3.4S6 15 6 8.5Z M10.3 20.5a1.94 1.94 0 0 0 3.4 0",
  data:"M4.5 7.5c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3-3.4 3-7.5 3-7.5-1.3-7.5-3Z M4.5 7.5v9c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-9 M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"
};

const ADMIN_CARDS = [
  {id:"people", group:"ORGANISATION", title:"People & access", icon:"people", tint:"#6ad0f0",
   blurb:"Invite, suspend and offboard the HQ people who use the platform.",
   tags:["6 HQ users","5 teams","13 sites"],
   footer:"Last login checked 4 minutes ago", action:"Review access",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Add, invite or remove HQ users","",""],["Create teams","5 teams"],["Assign managers","5 reporting lines"],
     ["Set sites and regions","13 sites in 4 regions"],["Suspend accounts","none suspended"],["View last login","6 people tracked"]]},
  {id:"teams", group:"ORGANISATION", title:"Roles & permissions", icon:"shield", tint:"var(--accent)",
   blurb:"Six roles, and exactly what each one can see and approve.",
   tags:["6 roles","Pay visibility by role","2-person payroll approval"],
   heroLabel:"THE QUESTION THIS ANSWERS", heroAction:"Show me what a role can access",
   heroText:"Pick a role and see every record, action and export it can reach. Pay amounts, confidential HR cases and final payroll approval are each granted separately.",
   footer:"Switch role from the signed-in card", action:"Open preview",
   listLabel:"ROLES",
   rows:[["Director of Operations","approve payroll · edit roster · resolve attendance"],
     ["Roster Administrator","edit roster · resolve attendance"],
     ["Payroll Administrator","view pay · prepare payroll"],
     ["HR Administrator","cases · confidential HR · training"],
     ["Training Administrator","training records"],
     ["Managing Director","final payroll approval · confidential HR"],
     ["Set approval limits","Director of Operations or MD"]]},
  {id:"structure", group:"ORGANISATION", title:"Working time & structure", icon:"structure", tint:"#f0c04b",
   blurb:"The rules every roster check and attendance match runs against.",
   tags:["48 h average","11 h rest","Europe/Dublin"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Company details","ICTS Ireland"],["Divisions","Corporate · Aviation"],["Sites","13"],["Relief pool","18 officers"],
     ["Maximum weekly hours","48 h average"],["Minimum rest","11 h between shifts"],["Unpaid break","30 min on a 12 h shift"],
     ["Clock tolerance","10 minutes"],["Expiry warning","30 days"],["Holidays","Irish public holidays"],
     ["Default currency and timezone","EUR · Europe/Dublin"]]},

  {id:"agents", group:"CONTROL", title:"Agents & AI controls", icon:"agent", tint:"var(--accent)",
   blurb:"What agents may read, what they may propose, and where a person must decide.",
   tags:["6 agents","Propose only","No external sends"],
   heroLabel:"GLOBAL CONTROL", heroAction:"Pause every agent",
   heroText:"One switch stops every agent immediately. Anything mid-run finishes its current step and then holds.",
   footer:"Agents draft and propose; a person approves", action:"Review limits",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Create approved agent roles","6 approved"],["Control which data agents can read","by role"],
     ["Control which actions agents can take","read · draft · propose"],["Set approval requirements","every change", true],
     ["Change a published assignment","never on their own", true],["Manage agent memory and retention","90 days"]]},
  {id:"wf", group:"CONTROL", title:"Workflow controls", icon:"flow", tint:"#9d8cf5",
   blurb:"The guardrails for anything that runs on a schedule.",
   tags:["Admins only","Human approval","Session audit"],
   footer:"Recurring runs live in Work, on the Calendar", action:"Open Work",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Who can create workflows","Admins only"],["Maximum autonomy","proposes, never sends", true],
     ["Approval rules","payroll, overtime, ad hoc cover"],["Exception handling","hold the line, ask a person"],
     ["Usage limits","500 runs/day"],["Global pause","all workflows", true],["Default notification settings","inbox only"]]},
  {id:"notif", group:"CONTROL", title:"Notifications", icon:"bell", tint:"#f0994b",
   blurb:"Which events reach people, on which channel, and when not to.",
   tags:["Inbox","Teams","Quiet 22:00 to 06:00"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Which events trigger notifications","open shifts, exceptions, approvals"],["Email","", true],["Microsoft Teams","", true],
     ["Mobile push","", false],["In-app","", true],["Escalation rules","after 4 hours unread"],
     ["Quiet hours","22:00 to 06:00"],["Daily and weekly summaries","07:00 daily"]]},

  {id:"integrations", group:"SYSTEMS", title:"Integrations", icon:"plug", tint:"#6ad0f0",
   blurb:"Planet, ID cards, Microsoft 365, Excel and Articulate 360. All simulated in this demo.",
   tags:["5 simulated","Read only","No write-back"],
   footer:"Every simulated import ran this morning", action:"Open integrations",
   listLabel:"CONNECTIONS",
   rows:[["Planet","simulated export, read only"],["ID card system","simulated export, read only"],["Microsoft 365","simulated documents and messages"],
     ["Excel","simulated workbook upload"],["Articulate 360","simulated completion export"]]},
  {id:"modules", group:"SYSTEMS", title:"Modules & configuration", icon:"modules", tint:"#f0c04b",
   blurb:"Turn workspaces on, and make the platform speak ICTS's own words.",
   tags:["9 workspaces","2 intelligence pages","3 renamed terms"],
   heroLabel:"TERMINOLOGY", heroAction:"Edit terminology",
   heroText:"Person reads as Officer, Organisation reads as Site and Task reads as Shift, everywhere in the interface, including what Helios says back to you.",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Enable or disable modules","9 workspaces"],["Rename business terminology","3 overridden"],
     ["Create custom fields","6 fields"],["Configure statuses","4 sets"],["Edit record types","9 types"],
     ["Set required information","per record type"],["Manage form layouts","3 layouts"]]},
  {id:"health", group:"SYSTEMS", title:"Data health", icon:"health", tint:"#e2705c",
   blurb:"Business exceptions in the data, and the person or agent looking after each.",
   tags:["4 issue types","15 records affected"], badge:"10 to review", badgeKind:"warn",
   footer:"Last scanned 08:00", action:"Review",
   listLabel:"ISSUES FOUND",
   trend:[24,22,21,19,18,17,15],
   bySeverity:[["High","11",RED],["Medium","3",AMBER],["Low","1",DIM]],
   issues:[["Attendance exceptions open","10","high","Flagged on Monday and Tuesday; each has its evidence and a proposed fix","Review"],
     ["Planet records to correct","3","medium","Hours or rate differ from the verified attendance","Review"],
     ["Unmapped ID card reader","1","high","Reader CO1-RCP-02 is not linked to a site","Assign"],
     ["Duplicate badge swipe","1","low","Double tap at the DC-01 gate; both records kept","Review"]],
   rows:[]},

  {id:"security", group:"GOVERNANCE", title:"Security", icon:"lock", tint:"#8fa6ff",
   blurb:"Sign-in, sessions and devices for HQ users.",
   tags:["SSO on","2FA enforced","No API keys"],
   footer:"No open recommendations", action:"Review",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Single sign-on","Microsoft 365 (simulated)", true],["Two-factor authentication","enforced", true],
     ["Login policies","8-hour session"],["Active sessions","6"],["Approved devices","9"],
     ["IP restrictions","HQ network", true],["Security alerts","on", true],["API keys","none"],
     ["Data retention rules","7 years"]]},
  {id:"audit", group:"GOVERNANCE", title:"Audit log", icon:"audit", tint:"#9d8cf5",
   blurb:"A locked history of who changed what. Searchable, exportable, never editable.",
   tags:["Append-only","7-year retention"],
   footer:"Nobody can edit or delete entries", action:"Export",
   listLabel:"WHAT IS RECORDED",
   rows:[["Roster changes and publishes","every amendment"],["Attendance resolutions","with evidence"],["Payroll decisions","submit, approve, hold"],
     ["HR drafts and approvals","per case"],["Agent proposals","every one"],["Imports","by source and file"],["Settings changes","27"]]},
  {id:"datamgmt", group:"GOVERNANCE", title:"Data management", icon:"data", tint:"#5fe0a8",
   blurb:"Import, export, restore and, carefully, delete.",
   tags:["Backup 02:00","30-day restore"],
   footer:"Last backup completed 02:00 today", action:"Run backup",
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Import data","Planet, ID card, Excel, Articulate 360 (simulated)"],["Export data","full or per module"],["Backup status","healthy · 02:00 daily"],
     ["Restore previous versions","30 days available"],["Merge records","none waiting"],
     ["Data retention","7 years"],["Delete company data","requires two admins"]]},

  {id:"brand", group:"EXPERIENCE", title:"Branding", icon:"brand", tint:"var(--accent)",
   blurb:"Logo, accent colour, templates and how agents appear.",
   tags:["ICTS navy","3 templates"],
   listLabel:"WHAT YOU CONTROL HERE",
   rows:[["Company logo","icts-mark.svg"],["Pulse accent colour","ICTS navy"],
     ["Email templates","3"],["Document templates","4"],["Agent appearance","6 agents · 1 orchestrator"],
     ["Officer-facing portal branding","off", false]]},
  {id:"appearance", group:"EXPERIENCE", title:"Appearance & themes", icon:"brand", tint:"#6ad0f0",
   blurb:"ICTS navy by default, with a light theme for daytime.",
   tags:["ICTS navy","ICTS light"],
   listLabel:"THEMES", rows:[]}
];

/* How each Settings row is changed, keyed by the row's label in ADMIN_CARDS.
   A list = pick one from a menu (include the row's current value). "text" = type it in.
   A row with no entry here is shown as a fact and can't be edited. Re-skin with the rows. */
const ADMIN_CHOICES = {
  "Set approval limits": ["Director of Operations or MD", "Managing Director only", "Two approvers"],
  "Company details": "text",
  "Maximum weekly hours": ["44 h average", "48 h average"],
  "Minimum rest": ["11 h between shifts", "12 h between shifts"],
  "Unpaid break": ["None", "30 min on a 12 h shift", "45 min on a 12 h shift"],
  "Clock tolerance": ["5 minutes", "10 minutes", "15 minutes"],
  "Expiry warning": ["14 days", "30 days", "60 days"],
  "Holidays": ["Irish public holidays", "No holidays set"],
  "Default currency and timezone": ["EUR · Europe/Dublin", "GBP · Europe/London"],
  "Manage agent memory and retention": ["30 days", "90 days", "1 year", "Until deleted"],
  "Who can create workflows": ["Admins only", "Managers only"],
  "Exception handling": ["hold the line, ask a person", "hold the line, notify the owner"],
  "Usage limits": ["100 runs/day", "500 runs/day", "2,000 runs/day"],
  "Default notification settings": ["inbox only", "inbox and email", "inbox and Teams"],
  "Escalation rules": ["after 1 hour unread", "after 4 hours unread", "after 1 day unread", "never"],
  "Quiet hours": ["20:00 to 07:00", "22:00 to 06:00", "off"],
  "Daily and weekly summaries": ["07:00 daily", "08:00 daily", "Mondays 08:00", "off"],
  "Login policies": ["8-hour session", "7-day session", "30-day session"],
  "Data retention rules": ["1 year", "3 years", "7 years", "10 years"],
  "Data retention": ["1 year", "3 years", "7 years", "10 years"],
  "Export data": ["full or per module", "full only", "admins only"],
  "Pulse accent colour": "text"
};

const ADMIN_GROUPS = [
  ["ORGANISATION", "repeat(3,1fr)"],
  ["CONTROL", "repeat(3,1fr)"],
  ["SYSTEMS", "repeat(3,1fr)"],
  ["GOVERNANCE", "repeat(3,1fr)"],
  ["EXPERIENCE", "repeat(3,1fr)"]
];

/* ---- activity feeds ---- */
/* Sources are the simulated ICTS systems, plus Pulse itself and the agents. */
const SRC_TINT = {"Planet":"#6ad0f0", "ID card system":"#5fe0a8", "Microsoft 365":"#8fa6ff", "Excel":"#7fd8a4",
  "Articulate 360":"#e6c78a", Pulse:"var(--accent)", Agent:"var(--accent)"};
const SRC_ABBR = {"Planet":"PN", "ID card system":"ID", "Microsoft 365":"MS", "Excel":"XL", "Articulate 360":"A3", Pulse:"PL", Agent:"AI"};

/* [title, what happened, who, related record, source, status] */
const DATA_EVENTS = [
  ["ID card clocks imported","Tuesday's swipes matched to the roster across 13 sites. Five exceptions listed with their evidence.","Scheduled import","Tue 8 Dec","ID card system","completed"],
  ["Site timesheets uploaded","Monday and Tuesday workbooks from 12 of 13 sites. AV-03 is still to come.","Niall Brennan","Week 50 timesheets","Excel","completed"],
  ["Planet export imported","Monday and Tuesday pay records read from the simulated daily export.","Niall Brennan","Week 50 batch","Planet","completed"],
  ["Training completions imported","312 completions read from the Articulate 360 export. 3 duplicates skipped.","Declan Hughes","Training matrix","Articulate 360","completed"],
  ["Pay query received","Seán Murphy asked about Monday's hours at FS-01. Logged as HR-2026-0418.","Microsoft 365","Seán Murphy","Microsoft 365","completed"],
  ["Ad hoc request received","Client asked for one extra officer at DC-02 on Thursday night.","DC-02 site supervisor","DC-02","Microsoft 365","completed"],
  ["Sick leave certificate filed","Certificate covers Wednesday to Friday. DC-05 Wednesday night opened for cover.","Sinéad Kavanagh","Michael Tierney","Microsoft 365","completed"],
  ["Supervisor confirmation received","AV-01 supervisor confirmed Aoife was on post Monday night. She forgot her badge and signed the control room sheet.","AV-01 supervisor","Aoife Brennan","Microsoft 365","completed"],
  ["Reader not mapped","One swipe at reader CO1-RCP-02 could not be matched to a site. Held for a person to assign.","Scheduled import","CO-01","ID card system","awaiting"]
];

const PEOPLE_EVENTS = [
  ["Ciara published roster version 3","Four amendments since version 2, issued to supervisors.","Ciara Doyle","Week 50 roster","Pulse","completed"],
  ["Ciara opened DC-05 Wednesday night","Michael Tierney removed on certified sick leave. Amendment kept on the shift.","Ciara Doyle","DC-05","Pulse","completed"],
  ["Niall uploaded site timesheets","Monday to Tuesday, 12 of 13 sites.","Niall Brennan","Week 50 timesheets","Excel","completed"],
  ["Declan imported completions","Articulate 360 completions for the week of 7 December.","Declan Hughes","Training matrix","Articulate 360","completed"],
  ["Sinéad picked up a pay query","HR-2026-0418 assigned to her, due Friday.","Sinéad Kavanagh","Seán Murphy","Pulse","completed"],
  ["Overtime waiting on approval","Seán Murphy stayed to 21:05 at FS-01 on Monday. Waiting on the Director of Operations.","Niall Brennan","Seán Murphy","Pulse","awaiting"],
  ["Refresher booking waiting on approval","Two-day first aid refresher for Gráinne O'Neill before her certificate lapses.","Declan Hughes","Gráinne O'Neill","Pulse","awaiting"]
];

const AI_EVENTS = [
  ["Attendance Reconciliation Agent matched Tuesday","168 shifts matched across Monday and Tuesday; 10 exceptions explained with evidence.","Attendance Reconciliation Agent","Week 50","Agent","working"],
  ["Roster Assistant ranked cover for DC-05","Joe Bloggs first: available, 0 h this week, every DC-05 requirement current. Waiting on a person to confirm.","Roster Assistant","DC-05","Agent","awaiting"],
  ["Payroll Verification Agent prepared the review queue","162 lines verified across all four sources. 10 held back with exceptions.","Payroll Verification Agent","Week 50 batch","Agent","working"],
  ["HR Administration Agent linked a pay query","HR-2026-0418 linked to the FS-01 Monday shift and the week 50 pay line. Reply drafted, not sent.","HR Administration Agent","Seán Murphy","Agent","awaiting"],
  ["Training Oversight Agent flagged lapsed evidence","Conor Dunne's aviation security training lapsed on 30 November. His AV-03 shifts are marked for review.","Training Oversight Agent","Conor Dunne","Articulate 360","working"],
  ["Executive Intelligence Agent posted the briefing","Coverage 99.2%, 10 exceptions, payroll 94% ready. Three things need Alan today.","Executive Intelligence Agent","Alan McEvoy","Agent","completed"],
  ["Helios routed a decision","Overtime for Seán Murphy sent to the Director of Operations, with the clocks, timesheet and Planet record attached.","Helios","Seán Murphy","Agent","completed"]
];

const STREAM_DEFS = [
  {id:"data", title:"New data", sub:"Information entering Pulse", pool:DATA_EVENTS, every:3200,
   tint:"#6ad0f0", icon:"M4.5 7.5c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3-3.4 3-7.5 3-7.5-1.3-7.5-3Z M4.5 7.5v9c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-9 M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"},
  {id:"people", title:"Employee activity", sub:"Decisions people made", pool:PEOPLE_EVENTS, every:6400,
   tint:"#f0c04b", icon:"M12 12.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2Z M5 20.2c.9-3.1 3.6-4.9 7-4.9s6.1 1.8 7 4.9"},
  {id:"ai", title:"AI activity", sub:"Agents at work", pool:AI_EVENTS, every:4600,
   tint:"var(--accent)", icon:"M2 12h4l2.5-6 3.5 12 3-8 2 2h5"}
];

/* The side rail. Order is locked (PulseLogic puts it back): Home, Briefing, then the Dashboards
   group (Overview, one dashboard per ASPECT_DEFS area, then any added with Add dashboard), then
   the Workspace group (Agents, Approvals, Records, Work, Activity). Re-skin the labels, icons and
   the two group titles here. Records and Work nest their own tabs from REC_SECTIONS and WORK_SECTIONS. */
const NAV = [
  {label:"Home", icon:"helios", page:"Home"},
  {label:"Briefing", icon:"brief", page:"Brief"},
  {section:"Intelligence"},
  {label:"Overview", icon:"navDash", page:"Dashboard"},
  {section:"Workspace"},
  {label:"Agents", icon:"navAgents", page:"Agents"},
  {label:"Approvals", icon:"approvals", page:"Approvals"},
  {label:"Records", icon:"navRecords", page:"Records"},
  {label:"Work", icon:"navWork", page:"Work"},
  {label:"Activity", icon:"pulseLine", page:"Activity", live:true}
];

/* The signed-in owner: the rail card and the top bar read this. While they are
   Away, delegate takes their approvals. */
const OWNER = {name:"Alan McEvoy", initials:"AM", role:"Director of Operations", org:"ICTS Ireland", delegate:"Eoin Gallagher"};

/* The top-bar island and its Today card.
   needs: what only the owner can do, most important first. key = an ITEMS key, so acting
   here clears the inbox item (and the Approvals entry when approval is set). subject names
   the record in short, for the line that confirms what was done.
   raised = minutes ago. due = {in: minutes from now} or {day: days from today, at: "HH:MM"};
   with no deadline give stat instead, the one number that matters.
   act: done = handled with that label, ask = a question for Helios, open = a page.
   open.extra.focus lands an ICTS workspace on one record (see go() in PulseLogic):
   shiftId, caseId, qualId or personId (seed ids: p1013 is Conor Dunne).
   busy shows while a done action runs. critical items still reach the owner in Focus or Away.
   updates: for your information. They never badge the island.
   arrival: one live update the island shows once, delay seconds after the app opens. */
/* `by` on a need is the AGENT_DEFS id of the agent that raised it: its face shows on the item. */
const NOTIFY = {
  needs: [
    {key:"cover", by:"roster", subject:"DC-05 Wednesday night", title:"Cover DC-05 tonight", meta:"19:00 to 07:00, open after a sick leave certificate. Roster Assistant proposes Joe Bloggs.",
     tone:"accent", raised:79, due:{day:0, at:"19:00"}, dueLabel:"Shift starts",
     act:{label:"See the proposal", ask:"Who can cover DC-05 Wednesday night?"},
     open:{page:"Rostering", extra:{focus:{shiftId:"sh-dc-05-2n2"}}, label:"Open in Rostering"}},
    {key:"payq", by:"hradmin", subject:"Seán Murphy's overtime", title:"Approve Seán Murphy's overtime", meta:"FS-01 Monday. Stayed to 21:05 for a late relief. Planet holds 11.5 h; his pay query waits on this.",
     tone:"warn", raised:15, due:{day:2, at:"12:00"}, dueLabel:"Payroll cut-off",
     act:{label:"Approve", done:"Overtime approved", busy:"Approving"}, approval:"a1",
     open:{page:"Attendance", extra:{focus:{shiftId:"sh-fs-01-0d0"}}, label:"Open in Attendance"}},
    {key:"clock", by:"attendance", subject:"Tomasz Nowak, DC-03", title:"Missing clock-out at DC-03", meta:"Tomasz Nowak clocked in at 06:54 on Tuesday. No clock-out followed.",
     tone:"warn", raised:30, stat:{n:"10", u:"exceptions"},
     act:{label:"Ask the supervisor", done:"Confirmation requested", busy:"Asking"},
     open:{page:"Attendance", extra:{focus:{shiftId:"sh-dc-03-1d0"}}, label:"Open in Attendance"}},
    {key:"avsec", by:"training", subject:"Conor Dunne, AV-03", title:"Conor Dunne's AvSec has lapsed", meta:"Expired 30 November. He is rostered at AV-03 on Saturday, so the shift needs a review.",
     tone:"warn", raised:45, due:{day:3, at:"07:00"}, dueLabel:"Shift review",
     act:{label:"Show me", ask:"Who needs a training review this week?"},
     open:{page:"Training", extra:{focus:{personId:"p1013", qualId:"avsec"}}, label:"Open in Training"}},
    {key:"batch", by:"payroll", subject:"PB-2026-50", title:"Week 50 payroll: PB-2026-50", meta:"162 of 172 lines verified so far. Final approval sits with you or Eoin before Friday.",
     tone:"accent", raised:20, due:{day:2, at:"16:00"}, dueLabel:"Final approval",
     act:{label:"Show readiness", ask:"Show payroll readiness"},
     open:{page:"SignOff", label:"Open Sign-off"}}
  ],
  updates: [
    {id:"u-ciara", who:"Ciara Doyle", person:"ciara", text:"opened DC-05 Wednesday night after Michael Tierney's sick leave certificate", ago:79,
     open:{page:"Rostering", extra:{focus:{shiftId:"sh-dc-05-2n2"}}}},
    {id:"u-helios", who:"Helios", text:"routed Seán Murphy's overtime to you with the clocks, timesheet and Planet record", ago:15,
     ask:"What happened with Seán Murphy's pay query?"},
    {id:"u-brief", who:"Executive Intelligence Agent", text:"posted your operations briefing. Three things need you.", at:"07:00",
     open:{page:"Brief"}}
  ],
  arrival: {id:"u-niall", who:"Niall Brennan", person:"niall", text:"Tuesday's site timesheets are in for 12 of 13 sites. AV-03 is still to come.",
    delay:40, open:{page:"Integrations"}}
};

/* Top-bar presence: who is working today. who = a CAL_PEOPLE key (calendarData.js),
   seen = minutes since they were last active in Pulse, where = where they are today.
   Each person's next commitment comes from the calendar seed. */
const TEAM_TODAY = [
  {who:"ciara", role:"Roster Administrator", where:"ICTS HQ, Dublin", seen:3},
  {who:"niall", role:"Payroll Administrator", where:"ICTS HQ, Dublin", seen:12},
  {who:"sinead", role:"HR Administrator", where:"ICTS HQ, Dublin", seen:26},
  {who:"declan", role:"Training Administrator", where:"Training room, HQ", seen:54},
  {who:"eoin", role:"Managing Director", where:"Out of the office", seen:95}
];

/* Places for the maps, as [lat, lng]. Regions only: sites are anonymised and their pins are
   spread around a regional centre, never on a real facility.
   places: each region (the names in LOCATIONS and the Operations legend).
   sites: this week's sites per region, [code, lat, lng, flag]; flag = an open shift this week. */
const GEO = {
  places: {
    "Dublin region": [53.3498, -6.2603],
    "Leinster region": [53.2100, -6.6600],
    "Munster region": [51.8985, -8.4756],
    "West region": [52.6638, -8.6267]
  },
  sites: {
    "Dublin region": [
      ["DC-01", 53.3850, -6.3300],
      ["DC-02", 53.3700, -6.1900, true],
      ["DC-03", 53.3200, -6.3600],
      ["FS-01", 53.3400, -6.2400],
      ["CO-01", 53.3300, -6.2800],
      ["AV-01", 53.4100, -6.2200, true],
      ["AV-02", 53.4000, -6.2900]
    ],
    "Leinster region": [
      ["DC-04", 53.2300, -6.6000, true],
      ["DC-05", 53.1800, -6.7300, true],
      ["DC-06", 53.2500, -6.7200]
    ],
    "Munster region": [
      ["PH-01", 51.9200, -8.4200],
      ["PH-02", 51.8700, -8.5200, true]
    ],
    "West region": [
      ["AV-03", 52.6900, -8.6900]
    ]
  }
};

/* Inbox items follow the real InboxItem shape: what happened, why it matters, what I can do. */
const ITEMS = {
  cover:{kind:"Task", importance:"high", icon:ICONS.visits, age:"1h",
    title:"DC-05 Wednesday night is open",
    why:"Michael Tierney is on certified sick leave to Friday. The shift starts at 19:00.",
    detail:"Roster Assistant ranked the relief pool against rest, weekly hours, availability and DC-05's required evidence. Joe Bloggs comes first. Nothing is assigned until a person confirms it.",
    actionLabel:"Review cover", secondaryLabel:"Ask Helios", group:"Work",
    fields:[{k:"Site",v:"DC-05"},{k:"Shift",v:"Wed 19:00 to Thu 07:00"},{k:"Proposed",v:"Joe Bloggs"},{k:"Status",v:"open"}],
    history:[{when:"Today 06:41",text:"Ciara Doyle removed Michael Tierney: certified sick leave"},{when:"Today 06:50",text:"Roster Assistant ranked 18 relief officers"}]},
  payq:{kind:"Approval", importance:"high", icon:ICONS.approvals, age:"15m",
    title:"Overtime: Seán Murphy, FS-01 Monday",
    why:"He clocked out at 21:05, 2 hours after the rostered finish, with no approved amendment.",
    detail:"The supervisor's timesheet says he stayed on her instruction while relief was late. Planet holds 11.5 h. Approving pays the verified hours and flags the Planet record for correction. His pay query, HR-2026-0418, waits on this.",
    actionLabel:"Approve", secondaryLabel:"Open in Attendance", group:"Approvals",
    fields:[{k:"Clocked",v:"06:57 to 21:05"},{k:"Timesheet",v:"14 h, signed"},{k:"Planet",v:"11.5 h"},{k:"Case",v:"HR-2026-0418"}],
    history:[{when:"Today 07:45",text:"Seán Murphy emailed HR about Monday's hours"},{when:"Today 07:46",text:"Helios routed the overtime to the Director of Operations"}]},
  clock:{kind:"Alert", importance:"normal", icon:ICONS.autos, age:"30m",
    title:"Missing clock-out: Tomasz Nowak, DC-03 Tuesday",
    why:"He clocked in at 06:54. No clock-out followed, so recorded hours can't be calculated.",
    detail:"Ask the DC-03 supervisor to confirm when he was relieved, then add a manual clock-out beside the original record. The original swipe is never edited.",
    actionLabel:"Ask the supervisor", secondaryLabel:"Open in Attendance", group:"Automations",
    fields:[{k:"Site",v:"DC-03"},{k:"Clock-in",v:"Tue 06:54"},{k:"Clock-out",v:"none"},{k:"Source",v:"ID card (simulated)"}],
    history:[{when:"Today 07:30",text:"ID card clocks imported"},{when:"Today 07:35",text:"Attendance Reconciliation Agent listed the exception"}]},
  avsec:{kind:"Task", importance:"normal", icon:ICONS.work, age:"45m",
    title:"Conor Dunne: aviation security training lapsed",
    why:"Evidence expired on 30 November and he is rostered at AV-03 on Saturday.",
    detail:"The Training Oversight Agent flagged the shift for a person to review and drafted a renewal task for Declan Hughes. It has not changed the roster.",
    actionLabel:"Open in Training", secondaryLabel:"Ask Helios", group:"Work",
    fields:[{k:"Officer",v:"Conor Dunne"},{k:"Expired",v:"30 Nov 2026"},{k:"Next shift",v:"Sat, AV-03"},{k:"Owner",v:"Declan Hughes"}],
    history:[{when:"Mon 08:00",text:"Renewal task created for Declan Hughes"},{when:"Today 07:15",text:"Saturday shift flagged for review"}]},
  batch:{kind:"Approval", importance:"normal", icon:ICONS.approvals, age:"20m",
    title:"Payroll batch PB-2026-50, week 50",
    why:"162 of 172 lines verified across roster, clocks, timesheet and Planet. 10 are held back with exceptions.",
    detail:"Niall Brennan submits the verified lines; final approval sits with the Director of Operations or the Managing Director. The export to Planet is a simulated CSV. Nothing here runs payroll.",
    actionLabel:"Open Sign-off", secondaryLabel:"Show readiness", group:"Approvals",
    fields:[{k:"Batch",v:"PB-2026-50"},{k:"Pay date",v:"Fri 18 Dec"},{k:"Verified",v:"162 of 172"},{k:"Status",v:"In preparation"}],
    history:[{when:"Today 07:48",text:"Payroll Verification Agent prepared the review queue"},{when:"Today 07:45",text:"Planet export imported (simulated)"}]}
};
const ORDER = ["cover","payq","clock","avsec","batch"];

/* Static answers. The ones that read live numbers are built in pickAnswer below. */
const ANSWERS = {
  sync:{tool:"integrations_status", effect:"read",
    text:"Every simulated import ran this morning: ID card clocks at 07:30, site timesheets at 07:40 and the Planet export at 07:45. Articulate 360 completions came in on Monday. One ID card swipe is held because its reader is not mapped to a site; that is a data question for a person, not a broken connection.",
    actions:[["Open Integrations",1,{page:"Integrations"}],["Show attendance exceptions",0]]},
  fallback:{tool:"core_search", effect:"read",
    text:"I can answer that from the records your role can see: rosters, attendance, payroll lines, cases and training. Everything I reach goes through a registered tool, and I propose rather than change anything. Try coverage, approvals, payroll readiness, attendance exceptions or training reviews.",
    actions:[["How is coverage this week?",1],["What needs my approval?",0]]}
};

// Turns a plain-English filter name into a full dashboard area, the "primitive
// vibe-coding" bit: no real backend, just a seeded generator so the same phrase
// always produces the same numbers, with direction and vocabulary nudged by
// keywords in the text (expansion/growth trends up, risk/issue trends down, a
// region/cost/people/ops/customer word picks which metrics show).
function synthesizeCustomArea(name){
  const trimmed = (name || "").trim();
  if (!trimmed) return null;
  let seed = 0;
  for (let i = 0; i < trimmed.length; i++) seed = (seed * 31 + trimmed.charCodeAt(i)) >>> 0;
  const rnd = (n) => (((seed >>> (n % 24)) ^ (seed << ((n * 7) % 13))) >>> 0) % 997 / 997;
  const low = trimmed.toLowerCase();
  const has = (...words) => words.some(w => low.indexOf(w) > -1);
  const growth = has("expansion","growth","launch","scale","pilot","new site","open","opening","grow");
  const risk = has("risk","issue","delay","problem","complaint","fault","incident","churn","decline");
  const dir = risk ? -1 : (growth ? 1 : (rnd(2) > 0.45 ? 1 : -1));

  let vocab = "generic";
  if (has("scotland","ireland","wales","england","region","dublin","belfast","cork","galway","london","glasgow","edinburgh"))
    vocab = "region";
  else if (has("cost","spend","budget","saving","margin")) vocab = "cost";
  else if (has("staff","hiring","team","recruit","headcount")) vocab = "people";
  else if (has("relief","cover","post","shift","roster")) vocab = "ops";
  else if (has("customer","client","site","contract")) vocab = "customer";

  const V = {
    region:   {labels:["Shifts covered","Open shifts","Hours rostered","Coverage"], unit:"SHIFTS · 30 DAYS"},
    cost:     {labels:["Overtime","Cost per shift","Savings found","Budget used"], unit:"EUR · 30 DAYS"},
    people:   {labels:["Headcount","Open roles","Time to hire","Retention"], unit:"PEOPLE"},
    ops:      {labels:["Relief cover","Hours to fill","Open posts","Requests raised"], unit:"SHIFTS"},
    customer: {labels:["Active sites","Repeat requests","Complaints","Satisfaction"], unit:"SITES"},
    generic:  {labels:["Volume","Rate","Cost","Coverage"], unit:"ACTIVITY · 30 DAYS"}
  }[vocab];

  const months = ["Sep","Oct","Nov","Dec","Jan","Feb","Mar","Apr","May","Jun","Jul","Aug"];
  let v0 = 40 + Math.floor(rnd(1) * 220);
  const chart = months.map((m, i) => {
    v0 = Math.max(8, Math.round(v0 * (1 + dir * (0.03 + rnd(i + 3) * 0.07))));
    return [m, v0, String(v0)];
  });
  const metrics = V.labels.map((label, i) => {
    const val = 20 + Math.floor(rnd(i + 5) * 400);
    const pct = 2 + Math.round(rnd(i + 9) * 18);
    const up = dir > 0 ? rnd(i + 12) > 0.25 : rnd(i + 12) > 0.7;
    const bars = [0,1,2,3,4,5,6,7,8].map(k => 0.3 + rnd(i * 3 + k) * 0.7);
    return [label, i === 1 ? pct + "%" : String(val), (up ? "+" : "\u2212") + pct + (i === 1 ? "pt" : "%"), up ? "up" : "down", "vs last month", bars];
  });
  const capName = trimmed.replace(/\b\w/g, c => c.toUpperCase());
  const split = [
    [capName + ", direct", String(Math.round(v0 * 0.5)), "48%", 1],
    ["Existing sites", String(Math.round(v0 * 0.3)), "31%", 0],
    ["Everything else", String(Math.round(v0 * 0.2)), "21%", 0]
  ];
  const table = [1,2,3].map(w => [capName + ", week " + w, String(20 + Math.floor(rnd(20 + w) * 200)),
    (dir > 0 ? "+" : "\u2212") + (3 + Math.floor(rnd(23 + w) * 14)) + "%", "Auto-tagged from records mentioning \u201c" + low + "\u201d"]);
  table.push(["Everything else", String(20 + Math.floor(rnd(30) * 200)), "0%", "Baseline"]);
  return {
    id: trimmed, label: capName, color: "var(--accent)", owner: "CUSTOM DASHBOARD",
    description: "Built from \u201c" + trimmed + "\u201d in plain words, out of the records Pulse already reads. Rename it to tighten it up.",
    kind: "columns", chartTitle: capName + " over time", chartUnit: V.unit,
    chart, splitTitle: "Where \u201c" + low + "\u201d shows up", split,
    tableCols: ["Item","Value","Change","Note"], table,
    metrics, legend: [capName, "Existing sites", "Other"]
  };
}

/* Home answers. The ones about the week read the live ICTS store at the moment you ask,
   so an assignment, approval or resolution made elsewhere shows in the next answer.
   An action's third element {page, focus} opens that ICTS workspace instead of asking. */
const hm = (m) => Math.floor(m / 60) + "h" + (m % 60 ? " " + String(m % 60).padStart(2, "0") + "m" : "");
const eur = (n) => "€" + Math.round(n).toLocaleString("en-IE");
function liveAnswer(kind){
  const db = getDb();
  if (kind === "coverage"){
    const c = coverage(db);
    const open = c.open;
    return {tool:"rostering_coverage", effect:"read",
      text:"Week 50 is " + c.pct + "% covered: " + c.filled + " of " + c.required + " shifts across 13 sites have an officer. " +
        (open.length ? open.length + " still open. The one that matters first is " + (open[0] ? shiftLabel(db, open[0]) : "") + ", which starts soonest." : "Nothing is open.") +
        " Nothing is assigned until a person confirms it.",
      cols:["Shift","Why it is open"],
      rows:open.slice(0, 5).map(s => [shiftLabel(db, s), s.openReason || "Not yet staffed"]),
      actions:[["Who can cover DC-05 Wednesday night?",1],["Open Rostering",0,{page:"Rostering"}]]};
  }
  if (kind === "cover"){
    const s = shiftOf(db, JOE_SHIFT);
    if (s && s.personId){
      const p = personOf(db, s.personId);
      return {tool:"rostering_find_cover", effect:"read",
        text:"DC-05 Wednesday night is already covered: " + (p ? p.name : "an officer") + " is on it, and the change is in the audit log.",
        actions:[["Open Rostering",1,{page:"Rostering", focus:{shiftId:JOE_SHIFT}}]]};
    }
    const top = suggestCover(db, JOE_SHIFT).slice(0, 4);
    const first = top[0];
    return {tool:"rostering_find_cover", effect:"read",
      text:"I ranked the 18 relief officers for DC-05 Wednesday night, 19:00 to 07:00. " + (first ? first.person.name + " comes first: " + first.why.map(w => /^[A-Z][a-z]/.test(w) ? w.charAt(0).toLowerCase() + w.slice(1) : w).join(", ") + "." : "") +
        " Every check ran against the 48 h week and 11 h rest. I have not assigned anyone; confirming it is yours or Ciara's to do in Rostering.",
      cols:["Officer","Hours this week","Checks"],
      rows:top.map(c => [c.person.name, Math.round(c.hrs) + " h", c.checks.length ? c.checks[0].text : "All clear"]),
      actions:[["Review in Rostering",1,{page:"Rostering", focus:{shiftId:JOE_SHIFT}}],["How is coverage this week?",0]]};
  }
  if (kind === "approvals"){
    const d = decisions(db);
    const ps = payrollSummary(db);
    const rows = d.map(x => [x.title, x.meta]);
    rows.push(["Payroll batch " + db.batch.id, ps.submitted ? ps.submitted + " lines submitted for final approval" : "Not yet submitted. " + ps.verified + " of " + ps.lines + " lines verified"]);
    return {tool:"approvals_queue", effect:"read",
      text:(d.length ? d.length === 1 ? "One decision is waiting on you: " + (t => t.charAt(0).toLowerCase() + t.slice(1))(d[0].title) + "." : d.length + " decisions are waiting on you." : "Nothing is waiting on you right now.") +
        " Payroll final approval comes once Niall submits the verified lines; it sits with you or Eoin, never with an agent.",
      cols:["Decision","Where it stands"], rows,
      actions:d.length ? [["Open " + (d[0].page === "SignOff" ? "Sign-off" : d[0].page),1,{page:d[0].page, focus:d[0].extra}],["Show payroll readiness",0]] : [["Show payroll readiness",1]]};
  }
  if (kind === "payroll"){
    const ps = payrollSummary(db);
    return {tool:"payroll_readiness", effect:"read",
      text:db.batch.label + ", pay date " + db.batch.payDate + ". " + ps.readiness + "% of lines are ready: " + ps.ready + " of " + ps.lines +
        " officers agree across roster, ID card clocks, timesheet and Planet. " + ps.exception + " are held back with exceptions until a person resolves them. Verified gross so far is " + eur(ps.gross) + ". Nothing here runs payroll; the export to Planet is simulated.",
      cols:["Stage","Lines"],
      rows:[["Verified, ready to submit", String(ps.verified)],["Held back with exceptions", String(ps.exception)],["Submitted", String(ps.submitted)],["Approved", String(ps.approved)]],
      actions:[["Open Payroll validation",1,{page:"Payroll"}],["Show attendance exceptions",0]]};
  }
  if (kind === "exceptions"){
    const ex = exceptions(db);
    return {tool:"attendance_exceptions", effect:"read",
      text:ex.length + " attendance exceptions are open for Monday and Tuesday. Each one has its clocks, timesheet and Planet record side by side and a proposed fix. Original swipes are never edited; a resolution adds a record beside them.",
      cols:["Shift","Officer","What differs"],
      rows:ex.slice(0, 6).map(r => [shiftLabel(db, r.shift), r.person ? r.person.name : "", explain(db, r)]),
      actions:[["Open Attendance",1,{page:"Attendance"}],["Show payroll readiness",0]]};
  }
  if (kind === "clock"){
    const r = attendanceOf(db, "sh-dc-03-1d0");
    const done = !r || r.state === "resolved";
    return {tool:"attendance_explain", effect:"read",
      text:done ? "Tomasz Nowak's Tuesday shift at DC-03 is resolved, with the evidence on the record." :
        explain(db, r) + " The fix is to ask the DC-03 supervisor when he was relieved, then add a manual clock-out beside the original. I can draft that message; a person sends it.",
      actions:[["Open the shift in Attendance",1,{page:"Attendance", focus:{shiftId:"sh-dc-03-1d0"}}]]};
  }
  if (kind === "query"){
    const c = db.cases.find(x => x.id === "c418");
    const r = attendanceOf(db, "sh-fs-01-0d0");
    return {tool:"hr_case_read", effect:"read",
      text:"Seán Murphy asked why his pay preview shows 11.5 hours for Monday at FS-01. The records back him: he clocked out at 21:05 and the supervisor's timesheet says 14 h, signed, because his relief was late. " +
        (r && r.state === "resolved" ? "The overtime is approved, so the reply can confirm the corrected hours." : "Approve the overtime first and the reply can confirm the corrected hours.") +
        " The HR Administration Agent has drafted it; Sinéad edits and sends it. Case " + (c ? c.ref + ", " + c.status.toLowerCase() : "HR-2026-0418") + ".",
      actions:[["Open the case",1,{page:"HR", focus:{caseId:"c418"}}],["Open the shift",0,{page:"Attendance", focus:{shiftId:"sh-fs-01-0d0"}}]]};
  }
  if (kind === "training"){
    const t = trainingSummary(db);
    const rows = trainingRows(db).filter(r => r.worst === "expired" || r.worst === "missing" || (r.worst === "expiring" && r.quals.some(q => q.days != null && q.days <= 10)));
    return {tool:"training_review", effect:"read",
      text:t.completion + "% of required training is current across " + t.records.toLocaleString("en-IE") + " records. " + t.flaggedPeople + " officers have something expiring or missing, and " + t.rosterFlags +
        " of them is rostered on a shift that now needs a person to review it. The platform flags; it never removes anyone from a shift on its own.",
      cols:["Officer","Evidence","State"],
      rows:rows.slice(0, 4).map(r => { const q = r.quals.find(x => x.state !== "valid"); return [r.person.name, q ? q.qual.name : "", q ? (q.state === "expiring" ? "expires in " + q.days + " days" : q.state) : ""]; }),
      actions:[["Open Training",1,{page:"Training"}]]};
  }
  return null;
}

function pickAnswer(q){
  const s = q.toLowerCase();
  let kind = null;
  if (/training|avsec|conor|expir|certificate|compliance/.test(s)) kind = "training";
  else if (/cover (dc|for)|who can cover|relief|dc-05|joe/.test(s)) kind = "cover";
  else if (/approv|sign.?off|decision|waiting on me/.test(s)) kind = "approvals";
  else if (/payroll|pay run|batch|readiness|pb-2026/.test(s)) kind = "payroll";
  else if (/coverage|open shift|roster|this week/.test(s)) kind = "coverage";
  else if (/tomasz|clock-out|clock out|dc-03/.test(s)) kind = "clock";
  else if (/se[aá]n|pay query|hr-2026|case/.test(s)) kind = "query";
  else if (/exception|attendance|mismatch/.test(s)) kind = "exceptions";
  else if (/sync|planet|import|integration|id card|excel|articulate/.test(s)) return ANSWERS.sync;
  return (kind && liveAnswer(kind)) || ANSWERS.fallback;
}

/* Client sites, anonymised: [site, type, officers rostered this week, region, status]. */
const ORGS = [
  ["DC-05","Data centre","28 officers","Leinster region","open shift"],
  ["DC-02","Data centre","24 officers","Dublin region","ad hoc request"],
  ["AV-03","Aviation","30 officers","West region","training review"],
  ["FS-01","Financial services","12 officers","Dublin region","active"],
  ["PH-01","Pharmaceutical","20 officers","Munster region","active"],
  ["CO-01","Corporate office","8 officers","Dublin region","active"]
];
const TEAMS = [
  ["Rostering","2 members","Ciara Doyle","roster:edit"],
  ["Payroll","2 members","Niall Brennan","payroll:prepare"],
  ["HR","2 members","Sinéad Kavanagh","hr:cases"],
  ["Training","1 member","Declan Hughes","training:records"],
  ["Management","2 members","Alan McEvoy","payroll:approve"]
];
const LOCATIONS = [
  ["Dublin region","DC-01 to DC-03, FS-01, CO-01, AV-01, AV-02","7 sites","active"],
  ["Leinster region","DC-04 to DC-06","3 sites","active"],
  ["Munster region","PH-01, PH-02","2 sites","active"],
  ["West region","AV-03","1 site","active"]
];

/* The six ICTS agents: same ids, names, shapes and tints as src/icts/agents.ts.
   Each thread runs trigger, evidence, proposal, a person's decision, outcome. Agents propose;
   a person approves. Helios orchestrates and is not one of these. */
const AGENT_DEFS = [
  {id:"week50", name:"Week 50 payroll", shape:"rim-capsule", tint:"#1b2430", state:"working", group:true,
   members:["attendance","payroll","hradmin"], role:"Attendance, Payroll and HR working the same week",
   when:"07:50", preview:"payroll: 162 of 172 lines verified.",
   thread:[
     {kind:"stamp", text:"Today 07:46"},
     {kind:"routine", text:"Ran routine", routine:"Payroll verification"},
     {kind:"agent", from:"attendance", text:"Monday and Tuesday are matched. 168 shifts agree; 10 exceptions are explained with their evidence."},
     {kind:"agent", from:"payroll", text:"162 of 172 lines agree across roster, clocks, timesheet and Planet. The 10 with exceptions stay out of the batch."},
     {kind:"agent", from:"hradmin", text:"Seán Murphy's pay query is about one of those 10: his FS-01 overtime on Monday. I've linked the case to the shift and drafted a reply. Not sent."},
     {kind:"user", text:"approve the overtime, I've seen the timesheet"},
     {kind:"agent", from:"payroll", text:"Approving is yours to press in Attendance: it is written as you, with the timesheet attached. Once it is, his line moves to verified."},
     {kind:"agent", from:"hradmin", text:"And Sinéad gets the reply with the corrected hours in it, ready for her to edit and send."}
   ]},
  {id:"roster", name:"Roster Assistant", shape:"crown-pebble", tint:"#1b2430", state:"waiting",
   role:"Finds cover, checks rest, hours, qualifications and availability, and proposes assignments for a person to confirm",
   when:"06:50", preview:"Joe Bloggs is the best fit for DC-05 tonight.",
   thread:[
     {kind:"stamp", text:"Today 06:41"},
     {kind:"agent", text:"Ciara removed Michael Tierney from DC-05 Wednesday night: certified sick leave to Friday. The shift starts at 19:00."},
     {kind:"agent", text:"I checked all 18 relief officers:", lines:[
       {k:"Joe Bloggs", v:"available · 0 h this week · DC-05 induction and PSA licence current"},
       {k:"Rest", v:"no shift in the 11 h before 19:00"},
       {k:"Hours", v:"12 h this week after the shift, well under 48"}]},
     {kind:"agent", text:"I propose Joe. I have not assigned him: a person confirms it in Rostering, and the change goes in the audit log as them."},
     {kind:"user", text:"leave it with Ciara"},
     {kind:"agent", text:"Done. It's in her queue with the checks attached. I'll tell you once she confirms."}
   ]},
  {id:"attendance", name:"Attendance Reconciliation Agent", shape:"shield", tint:"#16241f", state:"working",
   role:"Matches ID card clocks to the roster and timesheets, explains each exception and drafts supervisor confirmations",
   when:"07:35", preview:"10 exceptions on Monday and Tuesday, each explained.",
   thread:[
     {kind:"stamp", text:"Today 07:30"},
     {kind:"routine", text:"Ran routine", routine:"ID card clock import"},
     {kind:"agent", text:"Tuesday's swipes are in (simulated export). 168 shifts match the roster; 10 don't."},
     {kind:"agent", text:"The one to clear first: Tomasz Nowak clocked in at DC-03 at 06:54 on Tuesday and no clock-out followed. Without it his hours can't be calculated."},
     {kind:"agent", text:"I've drafted a message asking the DC-03 supervisor when he was relieved. Nothing is sent and the original swipe stays as it is."},
     {kind:"user", text:"send it to the supervisor"},
     {kind:"agent", text:"Sending is yours to press in Attendance, where the shift and the draft sit together. Her reply comes back onto the same record."}
   ]},
  {id:"payroll", name:"Payroll Verification Agent", shape:"control-cube", tint:"#191c1f", state:"working",
   role:"Checks roster, attendance, timesheet and Planet line by line and prepares verified lines for approval. Never runs payroll",
   when:"07:48", preview:"94% of week 50 is ready. 10 lines held back.",
   thread:[
     {kind:"stamp", text:"Today 07:45"},
     {kind:"routine", text:"Ran routine", routine:"Payroll verification"},
     {kind:"agent", text:"PB-2026-50, pay date Friday 18 December:", lines:[
       {k:"Verified", v:"162 of 172 lines agree across all four sources"},
       {k:"Held back", v:"10 lines with attendance exceptions"},
       {k:"Planet", v:"3 records differ from verified attendance"}]},
     {kind:"agent", text:"Two Planet records hold the wrong hours and one has the wrong rate at AV-02. I've listed them for Niall to correct in Planet; I don't write to it."},
     {kind:"user", text:"who signs this off"},
     {kind:"agent", text:"Niall submits the verified lines; final approval is you or Eoin. The export to Planet is a simulated CSV. Nothing here pays anyone."}
   ]},
  {id:"hradmin", name:"HR Administration Agent", shape:"offset-pebble", tint:"#241b2e", state:"waiting",
   role:"Classifies incoming cases, gathers records and drafts replies and letters for HR to edit and approve. Never sends",
   when:"07:46", preview:"Seán Murphy's pay query linked and a reply drafted.",
   thread:[
     {kind:"stamp", text:"Today 07:45"},
     {kind:"agent", text:"New email from Seán Murphy: his pay preview shows 11.5 hours for Monday at FS-01, but he stayed until 9pm. Logged as HR-2026-0418, assigned to Sinéad."},
     {kind:"agent", text:"The records agree with him. Clocked 06:57 to 21:05, timesheet 14 h signed by the supervisor, Planet 11.5 h. The gap is overtime nobody has approved yet."},
     {kind:"agent", text:"I've drafted a reply that confirms the hours once the overtime is approved. It isn't sent: Sinéad edits it and sends it herself."},
     {kind:"user", text:"good, keep it plain"},
     {kind:"agent", text:"It's four sentences, no jargon, and it names the shift. It waits in the case for her."}
   ]},
  {id:"training", name:"Training Oversight Agent", shape:"low-dome", tint:"#2a2118", state:"attention",
   role:"Watches certificate expiry, flags rostered officers who need review and drafts reminders and refresher tasks",
   when:"07:15", preview:"Conor Dunne's AvSec lapsed. Saturday at AV-03 needs a review.",
   thread:[
     {kind:"stamp", text:"Today 07:15"},
     {kind:"agent", text:"Conor Dunne's aviation security training lapsed on 30 November. He is rostered at AV-03 on Saturday."},
     {kind:"agent", text:"I've flagged the Saturday shift for a person to review and drafted a renewal task for Declan. I haven't changed the roster."},
     {kind:"agent", text:"Also coming up: Gráinne O'Neill's first aid certificate expires on 18 December. A two-day refresher is waiting on approval."},
     {kind:"user", text:"book Gráinne's refresher"},
     {kind:"agent", text:"The booking is in Approvals with the dates and cost. Once you approve it, Declan confirms the place with the provider."}
   ]},
  {id:"exec", name:"Executive Intelligence Agent", shape:"executive-capsule", tint:"#10282a", state:"complete",
   role:"Summarises the week for directors: coverage, exceptions, payroll readiness, compliance and where time was recovered",
   when:"07:02", preview:"Coverage 99.2%. Three things need you today.",
   thread:[
     {kind:"stamp", text:"Today 07:00"},
     {kind:"routine", text:"Ran routine", routine:"Operations briefing"},
     {kind:"agent", text:"Your operations briefing:", lines:[
       {k:"Coverage", v:"99.2% · 619 of 624 shifts · DC-05 tonight is open"},
       {k:"Attendance", v:"10 exceptions on Monday and Tuesday"},
       {k:"Payroll", v:"94% ready · 162 of 172 lines verified"}]},
     {kind:"agent", text:"Three things need you today: cover for DC-05 tonight, Seán Murphy's overtime, and a review of Conor Dunne's Saturday shift. The rest is in hand."},
     {kind:"user", text:"put the overtime first"},
     {kind:"agent", text:"Moved to the top of your Approvals. I'll show it as done in tomorrow's briefing once you've decided."}
   ]}
];

/* The core KPI row. Figures match the week 50 seed in src/icts/seed.ts. */
const KPI_DEFS = {
  coverage:{label:"Shift coverage", value:"99.2%", delta:"619 of 624", dir:"up", hint:"week 50", hero:true},
  open:{label:"Open shifts", value:"5", delta:"1 tonight", dir:"down", hint:"to cover this week"},
  exceptions:{label:"Attendance exceptions", value:"10", delta:"−6 vs wk 49", dir:"up", hint:"Mon and Tue"},
  readiness:{label:"Payroll readiness", value:"94%", delta:"162 of 172", dir:"up", hint:"lines verified"},
  training:{label:"Training current", value:"99.8%", delta:"14 flagged", dir:"up", hint:"of 1,162 records"},
  cases:{label:"Open HR cases", value:"10", delta:"0 overdue", dir:"up", hint:"assigned"},
  officers:{label:"Officers", value:"224", delta:"18 relief", dir:"up", hint:"across 13 sites"},
  hours:{label:"Hours rostered", value:"7,488", delta:"+12", dir:"up", hint:"week 50"}
};

/* One dashboard per area. Months run January to December 2026. EUR charts are in thousands. */
const ASPECT_DEFS = [
  {id:"coverage", label:"Coverage", color:"var(--accent)", owner:"CIARA DOYLE", description:"Shifts staffed across the 13 sites, and the ones still open.",
   kind:"columns", chartTitle:"Shifts covered by month", chartUnit:"SHIFTS",
   chart:[["Jan",2671,"2,671"],["Feb",2418,"2,418"],["Mar",2684,"2,684"],["Apr",2602,"2,602"],["May",2690,"2,690"],["Jun",2611,"2,611"],["Jul",2694,"2,694"],["Aug",2688,"2,688"],["Sep",2607,"2,607"],["Oct",2696,"2,696"],["Nov",2610,"2,610"],["Dec",2702,"2,702"]],
   splitTitle:"Week 50 by division",
   split:[["Corporate","407 of 410","99.3%",1],["Aviation","212 of 214","99.1%",0]],
   tableCols:["Open shift","Site","Why","Status"],
   table:[["Wed night","DC-05","Sick leave certificate","Cover proposed"],["Thu night","DC-02","Ad hoc client request","Open"],["Fri night","AV-01","Annual leave","Open"],["Sat day","PH-02","Officer moved to PH-01","Open"]],
   metrics:[["Coverage","99.2%","+0.3pt","up","week 50",[.6,.62,.66,.64,.7,.72,.7,.76,.8]],
     ["Open shifts","5","−2","up","this week",[.7,.66,.6,.62,.56,.5,.48,.44,.4]],
     ["Relief officers used","11","+3","up","of 18",[.4,.44,.5,.46,.52,.56,.6,.62,.66]],
     ["Roster changes","4","+1","up","since version 2",[.3,.36,.34,.4,.42,.46,.44,.5,.54]]]},
  {id:"attendance", label:"Attendance trends", color:"#9fd6f0", owner:"CIARA DOYLE", description:"ID card clocks matched to the roster, and the exceptions a person resolves.",
   kind:"dots", target:160, targetLabel:"Target: 160 exceptions a month or fewer", chartTitle:"Exceptions by month", chartUnit:"COUNT",
   chart:[["Jan",212,"212"],["Feb",198,"198"],["Mar",204,"204"],["Apr",186,"186"],["May",181,"181"],["Jun",176,"176"],["Jul",169,"169"],["Aug",172,"172"],["Sep",161,"161"],["Oct",154,"154"],["Nov",148,"148"],["Dec",41,"41"]],
   splitTitle:"This week by cause",
   split:[["Missing clock","4","40%",1],["Hours differ","3","30%",0],["Roster amended","1","10%",0],["Rate or duplicate","2","20%",0]],
   tableCols:["Shift","Officer","Exception","Status"],
   table:[["FS-01 Mon day","Seán Murphy","Overtime","Awaiting approval"],["DC-03 Tue day","Tomasz Nowak","Missing clock-out","Supervisor asked"],["DC-06 Mon night","Paul Byrne","Roster amended","Proposed fix"],["PH-01 Tue day","Niamh Kelly","Left early","Proposed fix"]],
   metrics:[["Shifts matched","168","of 178","up","Mon and Tue",[.5,.56,.6,.58,.64,.7,.72,.76,.8]],
     ["Exceptions","10","−6","up","vs week 49",[.8,.76,.7,.72,.66,.6,.56,.5,.46]],
     ["Auto-matched","94%","+2pt","up","no person needed",[.6,.62,.64,.66,.66,.7,.72,.74,.76]],
     ["Time to resolve","4.2 h","−1.1 h","up","median",[.8,.74,.7,.66,.6,.56,.52,.5,.46]]]},
  {id:"payroll", label:"Payroll readiness", color:"#e6c78a", owner:"NIALL BRENNAN", description:"Lines checked across roster, clocks, timesheet and Planet before anyone approves.",
   kind:"funnel", funnel:[["Pay lines","172","Week 50",172],["Roster agrees","171","99% of lines",171],["Clocks agree","164","95% of lines",164],["Timesheet agrees","163","95% of lines",163],["Planet agrees","162","94% of lines",162]], chartTitle:"Verified gross pay by month", chartUnit:"EUR",
   chart:[["Jan",528,"€528k"],["Feb",482,"€482k"],["Mar",531,"€531k"],["Apr",519,"€519k"],["May",534,"€534k"],["Jun",521,"€521k"],["Jul",538,"€538k"],["Aug",536,"€536k"],["Sep",522,"€522k"],["Oct",541,"€541k"],["Nov",526,"€526k"],["Dec",246,"€246k"]],
   splitTitle:"Week 50 lines",
   split:[["Verified","162","94%",1],["Held with exceptions","10","6%",0],["Submitted","0","0%",0]],
   tableCols:["Officer","Hours","Status","Note"],
   table:[["Seán Murphy","13h 30m","Held","Overtime to approve"],["Lukas Schmidt","11h 30m","Held","Planet rate differs"],["Niamh Kelly","7h 40m","Held","Planet hours differ"],["Joe Bloggs","0h","Verified","No shifts yet"]],
   metrics:[["Readiness","94%","+3pt","up","lines verified",[.5,.56,.6,.66,.7,.74,.8,.86,.94]],
     ["Lines held","10","−4","up","with exceptions",[.8,.74,.7,.66,.6,.5,.46,.4,.36]],
     ["Planet corrections","3","−2","up","to fix in Planet",[.7,.66,.6,.54,.5,.46,.42,.4,.36]],
     ["Verified gross","€33,321","Mon and Tue","up","so far",[.2,.3,.4,.5,.6,.7,.8,.9,1]]]},
  {id:"compliance", label:"Compliance & training", color:"#7fd8a4", owner:"DECLAN HUGHES", description:"Licences and training evidence, and the rostered officers who need a review.",
   kind:"rows", rows:[["PSA licence","224 current",224],["Data protection","221 current",221],["Manual handling","219 current",219],["DC site induction","95 current",95],["Aviation security","73 current",73],["First aid","41 current",41]], chartTitle:"Records current by month", chartUnit:"RECORDS",
   chart:[["Jan",1121,"1,121"],["Feb",1124,"1,124"],["Mar",1130,"1,130"],["Apr",1128,"1,128"],["May",1133,"1,133"],["Jun",1137,"1,137"],["Jul",1135,"1,135"],["Aug",1140,"1,140"],["Sep",1142,"1,142"],["Oct",1146,"1,146"],["Nov",1147,"1,147"],["Dec",1160,"1,160"]],
   splitTitle:"Evidence by state",
   split:[["Current","1,148","98.8%",1],["Expiring in 30 days","12","1%",0],["Expired","1","0.1%",0],["Missing","1","0.1%",0]],
   tableCols:["Officer","Evidence","State","Owner"],
   table:[["Conor Dunne","Aviation security","Expired 30 Nov","Declan Hughes"],["Adebayo Okafor","DC site induction","No evidence on file","Declan Hughes"],["Dermot Clancy","PSA licence","Expires in 8 days","Declan Hughes"],["Gráinne O'Neill","First aid","Expires in 9 days","Declan Hughes"]],
   metrics:[["Training current","99.8%","+0.2pt","up","of required records",[.6,.62,.62,.66,.68,.7,.72,.74,.76]],
     ["Expiring soon","12","+3","down","next 30 days",[.3,.34,.36,.4,.44,.46,.5,.56,.6]],
     ["Shifts to review","1","0","up","rostered with lapsed evidence",[.4,.4,.36,.3,.3,.26,.24,.2,.2]],
     ["Refreshers booked","6","+2","up","this month",[.2,.26,.3,.34,.4,.44,.5,.54,.6]]]}
];

/* Metrics: what each area's day-by-day activity grid counts, and about how many a
   day, keyed by ASPECT_DEFS id. A new area without an entry counts "records". */
const ASPECT_ACTIVITY = {
  coverage:{grid:"Shifts worked", unit:"shifts", week:"Shifts by weekday", rate:89},
  attendance:{grid:"Exceptions raised", unit:"exceptions", week:"Exceptions by weekday", rate:5},
  payroll:{grid:"Lines verified", unit:"lines", week:"Lines by weekday", rate:24},
  compliance:{grid:"Completions recorded", unit:"completions", week:"Completions by weekday", rate:6}
};

/* Add dashboard: one-tap ideas, named the way the owner talks. Each becomes a live dashboard
   built by synthesizeCustomArea. Re-skin per client. */
const DASHBOARD_IDEAS = ["Aviation sites", "Relief pool hours", "Overtime this quarter", "Dublin region", "Ad hoc client requests"];

const FILTER_GROUPS = [
  {title:"AREA", items:["Coverage","Attendance trends","Payroll readiness","Compliance & training"]},
  {title:"SPINE", items:["Site","Region","Officer","Team","Module"]},
  {title:"TIME", items:["This week","This month","This quarter","Year to date"]}
];

const OPS_DEFS = [
  {id:"o1", name:"Operations briefing", kind:"report", owner:"Executive Intelligence Agent", ownerKind:"agent", initials:"EI",
   trigger:"Weekdays, 07:00", triggerKind:"schedule", next:"Tomorrow", last:"Delivered 07:02", status:"healthy", rate:100, on:true,
   what:"Reads coverage, attendance, payroll and training overnight and tells the Director of Operations the few things that need him.",
   why:"The morning used to start with five spreadsheets and a phone call to each team.",
   saved:"8 hours a month",
   steps:[["Trigger","Every weekday at 07:00"],["Find","Overnight changes across all four areas"],["Check","Drop anything already handled"],["Draft","Write the briefing"],["Send","Post to Home"]],
   runs:[["Today 07:00","21s","ok","1 briefing","€0.02"],["Yesterday 07:00","19s","ok","1 briefing","€0.02"],["Mon 07:00","23s","ok","1 briefing","€0.02"]]},
  {id:"o2", name:"ID card clock import", kind:"automation", owner:"Attendance Reconciliation Agent", ownerKind:"agent", initials:"AR",
   trigger:"Daily, 07:30", triggerKind:"schedule", next:"Tomorrow 07:30", last:"178 shifts matched", status:"healthy", rate:100, on:true,
   what:"Reads the day's badge swipes from the simulated export, matches them to the roster and explains every exception.",
   why:"Clock records were checked by hand on Thursday afternoons, after the payroll cut-off had already started.",
   saved:"14 hours a month",
   steps:[["Trigger","Every day at 07:30"],["Find","Yesterday's swipes from the ID card export"],["Check","Match each to its rostered shift"],["Draft","Explain each exception with its evidence"],["Update","List them in Attendance"]],
   runs:[["Today 07:30","38s","ok","178 shifts","€0.03"],["Yesterday 07:30","35s","ok","89 shifts","€0.02"]]},
  {id:"o3", name:"Payroll verification", kind:"automation", owner:"Payroll Verification Agent", ownerKind:"agent", initials:"PV",
   trigger:"Daily, 07:45", triggerKind:"schedule", next:"Tomorrow 07:45", last:"162 lines verified", status:"approval", rate:100, on:true,
   what:"Checks every pay line across roster, clocks, timesheet and Planet, and prepares the verified lines for a person to submit.",
   why:"Mismatches between Planet and the timesheets were being found after payday.",
   saved:"20 hours a month",
   steps:[["Trigger","Every day at 07:45"],["Find","Pay lines for the open batch"],["Check","Roster, clocks, timesheet and Planet agree"],["Approval","Payroll submits, a director approves","gate"],["Update","Mark lines verified or held"]],
   runs:[["Today 07:45","52s","ok","162 of 172 verified","€0.04"],["Yesterday 07:45","44s","ok","81 verified","€0.03"]]},
  {id:"o4", name:"Certificate expiry check", kind:"routine", owner:"Training Oversight Agent", ownerKind:"agent", initials:"TO",
   trigger:"30 days before expiry", triggerKind:"event", next:"Tomorrow 07:15", last:"2 flagged", status:"healthy", rate:100, on:true,
   what:"Watches every licence and training record and flags rostered officers whose evidence lapses before the shift.",
   why:"A lapsed certificate on a rostered shift is the kind of thing a client audit finds first.",
   saved:"6 hours a month",
   steps:[["Trigger","30 days before evidence expires"],["Find","The officer's rostered shifts"],["Check","Is a refresher already booked?"],["Draft","Renewal task for Training"],["Approval","A person reviews the shift","gate"]],
   runs:[["Today 07:15","6s","ok","2 flagged","€0.01"],["Yesterday 07:15","5s","ok","1 flagged","€0.01"]]},
  {id:"o5", name:"Cover finder", kind:"routine", owner:"Roster Assistant", ownerKind:"agent", initials:"RA",
   trigger:"Shift opened", triggerKind:"event", next:"Event-based", last:"Ranked 18 for DC-05", status:"approval", rate:100, on:true,
   what:"When a shift opens, ranks the relief pool against rest, weekly hours, availability and the site's required evidence.",
   why:"Cover was found by ringing round, and the 11 h rest rule was checked from memory.",
   saved:"10 hours a month",
   steps:[["Trigger","A shift opens"],["Find","Relief officers free that day"],["Check","Rest, 48 h week, evidence for the site"],["Approval","Roster admin confirms","gate"],["Update","Assign and log the change"]],
   runs:[["Today 06:50","4s","ok","18 ranked","€0.01"],["Tue 15:05","4s","ok","18 ranked","€0.01"]]},
  {id:"o6", name:"HR case intake", kind:"automation", owner:"HR Administration Agent", ownerKind:"agent", initials:"HR",
   trigger:"Email to HR", triggerKind:"event", next:"Event-based", last:"HR-2026-0418 logged", status:"healthy", rate:100, on:true,
   what:"Classifies emails to HR, links them to the right officer, shift and pay line, and drafts a reply for HR to edit.",
   why:"Pay queries sat in a shared inbox with nobody sure who owned them.",
   saved:"7 hours a month",
   steps:[["Trigger","An email reaches HR"],["Find","The officer, shifts and pay line"],["Draft","A reply in plain English"],["Approval","HR edits and sends","gate"],["Update","File it on the case"]],
   runs:[["Today 07:45","5s","ok","1 case","€0.01"],["Tue 11:20","6s","ok","1 case","€0.01"]]},
  {id:"o7", name:"Site timesheet upload", kind:"task", owner:"Payroll", ownerKind:"person", initials:"NB",
   trigger:"Daily, 07:40", triggerKind:"schedule", next:"Tomorrow 07:40", last:"12 of 13 sites", status:"healthy", rate:100, on:true,
   what:"Reads each site supervisor's Excel workbook for the day and lines it up against the clocks.",
   why:"Workbooks arrived by email in thirteen layouts.",
   saved:"5 hours a month",
   steps:[["Trigger","Every day at 07:40"],["Find","Workbooks uploaded since yesterday"],["Check","Each row against its shift"],["Update","Attach to the attendance record"]],
   runs:[["Today 07:40","14s","ok","12 sites","€0.01"],["Yesterday 07:40","15s","ok","13 sites","€0.01"]]},
  {id:"o8", name:"Weekly roster publish reminder", kind:"task", owner:"Rostering", ownerKind:"person", initials:"CD",
   trigger:"Thu, 14:00", triggerKind:"schedule", next:"Thu 14:00", last:"Version 3 published", status:"healthy", rate:100, on:true,
   what:"Reminds the roster administrator to publish next week's roster, with any draft changes listed.",
   why:"Supervisors need the roster by Thursday evening to brief their teams.",
   saved:"2 hours a month",
   steps:[["Trigger","Every Thursday at 14:00"],["Find","Draft changes for next week"],["Send","Remind the roster administrator"]],
   runs:[["Thu 3 Dec 14:00","2s","ok","1 reminder","€0.00"]]}
];

const OPS_FILTERS = [
  ["all","All"], ["routine","Agent routines"], ["automation","Automations"],
  ["report","Scheduled reports"], ["task","Recurring tasks"], ["approval","Needs approval"]
];

const WORK_SECTIONS = [
  {id:"tasks", label:"Tasks", blurb:"Everything assigned to you or your team, in one permission-filtered list.",
   views:["All tasks","Due tasks","Review","Done"], filters:["Due date","Any status","Anyone","Any due date"]},
  {id:"canvas", label:"Canvas", blurb:"Pages, sheets, trackers and files in one place, filed by client and team.",
   views:[], filters:[]},
  {id:"signatures", label:"Signatures", blurb:"Send a PDF, place the fields, and watch it come back signed.",
   views:[], filters:[]},
  {id:"schedules", label:"Calendar", blurb:"Meetings, agent routines and time blocked for tasks, beside the list of what is next.",
   views:[], filters:[]}
];

const WORK_TASKS = [
  {id:"w1", title:"Confirm cover for DC-05 Wednesday night", status:"In progress", priority:"High", who:"CD",
   due:"Due 19:00", late:false, client:"DC-05", day:"Today", mins:"10 mins", view:"Due tasks"},
  {id:"w2", title:"Approve Seán Murphy's overtime, FS-01 Monday", status:"Review", priority:"High", who:"AM",
   due:"Due Fri 12:00", late:false, client:"FS-01", day:"Today", mins:"5 mins", view:"Review"},
  {id:"w3", title:"Clear Tomasz Nowak's missing clock-out", status:"In progress", priority:"Medium", who:"CD",
   due:"Due Thu", late:false, client:"DC-03", day:"Thu", mins:"15 mins", view:"Due tasks"},
  {id:"w4", title:"Renew Conor Dunne's aviation security training", status:"Not started", priority:"High", who:"DH",
   due:"Before Sat", late:false, client:"AV-03", day:"Fri", mins:"30 mins", view:"All tasks"},
  {id:"w5", title:"Staff the DC-02 ad hoc post, Thursday night", status:"Not started", priority:"Medium", who:"CD",
   due:"Thursday", late:false, client:"DC-02", day:"Thu", mins:"20 mins", view:"All tasks"},
  {id:"w6", title:"Publish week 50 roster, version 3", status:"Done", priority:"Medium", who:"CD",
   due:"Done Fri", late:false, client:"All sites", day:"Fri", mins:"1 hour", view:"Done", done:true}
];

const WORKFLOWS = [
  {name:"Cover finder", state:"live", trigger:"event · rostering.shift.opened",
   actions:[["roster.rank","read"],["notify.inbox","write"]], lastRun:"Today 06:50",
   result:"ok", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok"]},
  {name:"Overtime routing to a director", state:"live", trigger:"event · attendance.exception.overtime",
   actions:[["approvals.route","read"],["notify.inbox","write"]], lastRun:"Today 07:46",
   result:"ok", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok"]},
  {name:"Certificate expiry check", state:"live", trigger:"schedule · daily 07:15",
   actions:[["training.flag","write"],["tasks.create","write"]], lastRun:"Today 07:15",
   result:"ok", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","idle","ok","ok","ok","ok","ok","idle","ok","ok","ok","ok","ok"]},
  {name:"Planet export check (simulated)", state:"live", trigger:"schedule · daily 07:45",
   actions:[["planet.read","read"]], lastRun:"Today 07:45",
   result:"ok", resultKind:"ok", runSummary:"14 ok",
   runs:["ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok","ok"]}
];

const SCHEDULES = [
  {id:"s1", name:"Operations briefing", cadence:"Every weekday · 07:00", next:"Tomorrow 07:00", owner:"Executive Intelligence Agent", on:true, day:1},
  {id:"s2", name:"ID card clock import", cadence:"Daily · 07:30", next:"Tomorrow 07:30", owner:"Attendance Reconciliation Agent", on:true, day:1},
  {id:"s3", name:"Payroll verification", cadence:"Daily · 07:45", next:"Tomorrow 07:45", owner:"Payroll Verification Agent", on:true, day:0},
  {id:"s4", name:"Payroll cut-off", cadence:"Thursdays · 12:00", next:"Thu 12:00", owner:"Niall Brennan", on:true, day:3},
  {id:"s5", name:"Roster publish", cadence:"Thursdays · 14:00", next:"Thu 14:00", owner:"Ciara Doyle", on:true, day:3}
];

const WIDGET_DEFS = [["brief","Operations briefing"],["ops","Week 50 at a glance"],["inbox","Agents"],["work","My work"],["activity","Activity"],["kpi","Today's numbers"],["visits","Open shifts"]];
const WORK_WIDGETS = [
  {id:"queue", label:"My queue", value:"6", hint:"assigned to you", icon:"work", queue:"mine"},
  {id:"late", label:"Running late", value:"0", hint:"past their due date", icon:"health", queue:"overdue"},
  {id:"unassigned", label:"Open shifts", value:"5", hint:"nobody on them yet", icon:"teams", queue:"unassigned"},
  {id:"week", label:"Next 7 days", value:"4", hint:"due this week", icon:"visits", queue:"upcoming"}
];
const PERSONALITIES = ["Straight-talking","Warm","Formal","Dry"];
const ANSWER_STYLES = ["Short answers","Show the working","Ask before acting"];
/* Every context source and every registered tool the agent could be granted,
   the builder shows the whole catalogue, grouped, rather than a sample. */
const CONTEXT_DEFS = [
  ["Sites","records","Posts, required evidence, supervisors"],
  ["Officers","records","Contracts, availability, badges"],
  ["Files","records","Assignment instructions, policies, certificates"],
  ["Shifts","work","The roster and every amendment"],
  ["Clock records","work","ID card swipes (simulated export)"],
  ["Approvals","work","What is waiting on a decision"],
  ["Timesheets","money","Site supervisor workbooks"],
  ["Pay lines","money","Verified hours per officer"],
  ["Planet records","money","Pay records (simulated export)"],
  ["HR cases","system","Queries, leave, correspondence"],
  ["Training records","system","Completions and expiry dates"],
  ["Activity log","system","Every event, agent and person"]
];
const CONTEXT_SOURCES = CONTEXT_DEFS.map(c => c[0]);
const SKILL_DEFS = [
  ["Search records","read"],["Summarise activity","read"],["Read clock records","read"],
  ["Read pay lines","read"],["Check permissions","read"],
  ["Draft reply","write"],["Create task","write"],["Propose roster change","write"],
  ["Flag a shift for review","write"],["Raise approval","write"],
  ["Send email","external"],["Send Teams message","external"],["Write to Planet","external"],["Update ID card system","external"]
];
/* The two questions the agent asks back once it knows the job. */
const TRAIN_PHASES = [
  ["Reading the whole ontology", "3,418 records"],
  ["Learning how ICTS words things", "person → officer"],
  ["Reading the working time and site policies", "9 documents"],
  ["Writing its own system prompt", "1,180 tokens"]
];
const BRIEF_QUESTIONS = [
  {title:"What should it cover?", sub:"Pick as many as you like. We can refine later.",
   options:[["Coverage","Open shifts and who could cover"],["Attendance","Exceptions since yesterday"],
            ["Payroll","Readiness for the open batch"],["Compliance","Evidence expiring on rostered officers"],
            ["Something else","Tell me in the next message"]]},
  {title:"When should it land?", sub:"One is enough to start.",
   options:[["Every morning 07:00","Before the day shift settles"],["Weekdays 08:00","Monday to Friday only"],
            ["Only when something changes","Event-driven, no noise"],["On demand","When you ask for it"]]}
];
/* The words under a name, keyed to the same state the face lights with. */
const STATE_LABELS = {working:"working", thinking:"thinking", waiting:"waiting on you",
  complete:"up to date", attention:"needs you", idle:"idle"};

/* Every agent is a ball with two eyes (components/AgentFace.tsx); this picks its eyes.
   The ids are the ones agents already store, from when they named an outline. */
const FACE_SHAPES = [
  ["crown-pebble","Steady eyes"],["executive-capsule","Round eyes"],["shield","Keen eyes"],
  ["glass-visor","Visor"],["control-cube","Square eyes"],["low-dome","Smiling eyes"],
  ["offset-pebble","Soft eyes"],["rim-capsule","Narrow eyes"],["wide-eyed","Wide eyes"],
  ["precision-brow","Lidded eyes"],["tall-unit","Small eyes"],["soft-asymmetric","One eye"]
];
/* Agent colours. Each pair is [deep, name, shell]: the shell is the bright body
   every theme shows, the deep tone draws the eyes. The first value is the id an
   agent stores. The badge on the shoulder keeps the state, cut out from the body. */
const FACE_TINTS = [
  ["#191c1f","Lemon","#ffd35c"],["#1b2430","Sky","#5eaefc"],["#241b2e","Violet","#a98bff"],
  ["#2a2118","Tangerine","#ff9f5a"],["#16241f","Mint","#4fdaa0"],["#2b1b1e","Coral","#ff7b8f"],
  ["#10282a","Teal","#38cfd0"],["#1f2a10","Lime","#b5e655"]
];

/* ---- ontology graph: generation, Dijkstra traversal, canvas render ---- */
const CLUSTERS = [
  ["Sites",          "#c8f04b", 0.00, 0.62, 46],
  ["Officers",       "#6ad0f0", 0.90, 0.70, 52],
  ["Files",          "#b06cf0", 1.75, 0.66, 58],
  ["Shifts",         "#f0c04b", 2.55, 0.72, 44],
  ["Pay lines",      "#f0567f", 3.35, 0.60, 38],
  ["Clock records",  "#5fe0a8", 4.15, 0.70, 40],
  ["Qualifications", "#f0803a", 4.95, 0.64, 30],
  ["Cases",          "#5f7cf0", 5.65, 0.72, 34]
];

function mulberry(seed){
  return function(){
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* Hub-and-spoke clusters around a dense phyllotaxis core, in unit space
   (-1..1 on both axes) so the layout is resolution independent. */
const _hexCache = {};
function hexRGB(hex){
  if (_hexCache[hex]) return _hexCache[hex];
  const h = hex.replace("#", "");
  const v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  _hexCache[hex] = v;
  return v;
}


function buildGraph(){
  const rnd = mulberry(20260902);
  const nodes = [], edges = [], adj = [];
  const add = (x, y, z, r, cluster, kind) => {
    nodes.push({x, y, z, r, cluster, kind}); adj.push([]); return nodes.length - 1;
  };
  const link = (a, b) => {
    const dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y, dz = nodes[a].z - nodes[b].z;
    const w = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.004;
    const id = edges.length;
    edges.push({a, b, w});
    adj[a].push([b, w, id]); adj[b].push([a, w, id]);
  };

  // the core is a filled sphere on a Fibonacci lattice, not a disc
  const CORE = 880, coreIds = [];
  for (let i = 0; i < CORE; i++){
    const t = (i + 0.5) / CORE;
    const phi = Math.acos(1 - 2 * t);
    const theta = i * 2.39996;
    const shell = 0.16 + 0.28 * Math.pow(rnd(), 0.5);
    const grade = rnd();
    coreIds.push(add(
      Math.sin(phi) * Math.cos(theta) * shell * 1.04,
      Math.cos(phi) * shell * 0.96,
      Math.sin(phi) * Math.sin(theta) * shell,
      grade < 0.06 ? 3.4 + rnd() * 1.4 : grade < 0.3 ? 2.1 + rnd() * 0.7 : 1.0 + rnd() * 0.8, 0, "core"));
  }
  // lattice neighbours plus a mesh of chords, so the sphere reads as a volume
  for (let i = 1; i < coreIds.length; i++){
    link(coreIds[i], coreIds[i - 1]);
    if (i >= 13) link(coreIds[i], coreIds[i - 13]);
    if (i >= 21 && i % 2 === 0) link(coreIds[i], coreIds[i - 21]);
    if (i >= 34 && i % 3 === 0) link(coreIds[i], coreIds[i - 34]);
    if (i >= 55 && i % 4 === 0) link(coreIds[i], coreIds[i - 55]);
    if (i >= 89 && i % 5 === 0) link(coreIds[i], coreIds[i - 89]);
    if (i % 6 === 0) link(coreIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
  }

  // a mid shell between the nucleus and the lobes: the layer that makes it
  // read as a network rather than a ball with satellites
  const MID = 560, midIds = [];
  for (let i = 0; i < MID; i++){
    const t = (i + 0.5) / MID;
    const phi = Math.acos(1 - 2 * t), theta = i * 2.39996 + 0.7;
    const d = 0.52 + 0.16 * Math.pow(rnd(), 0.6);
    const g2 = rnd();
    midIds.push(add(
      Math.sin(phi) * Math.cos(theta) * d * 1.02,
      Math.cos(phi) * d * 0.96,
      Math.sin(phi) * Math.sin(theta) * d,
      g2 < 0.05 ? 2.6 + rnd() * 1.0 : g2 < 0.3 ? 1.6 + rnd() * 0.6 : 0.8 + rnd() * 0.7, 0, "core"));
  }
  for (let i = 0; i < midIds.length; i++){
    if (i >= 1) link(midIds[i], midIds[i - 1]);
    if (i >= 17) link(midIds[i], midIds[i - 17]);
    if (i >= 29 && i % 2 === 0) link(midIds[i], midIds[i - 29]);
    // radial spokes tying the shell to the nucleus
    if (i % 2 === 0) link(midIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
    if (i % 9 === 0) link(midIds[i], coreIds[Math.floor(rnd() * coreIds.length)]);
  }

  // clusters ride a sphere: each hub gets its own latitude as well as longitude
  const hubs = [], clusterLeaves = [];
  const onSphere = (lon, lat, d0) => { const d = d0 * 1.22;
    return [Math.cos(lat) * Math.cos(lon) * d * 1.02, Math.sin(lat) * d * 0.96, Math.cos(lat) * Math.sin(lon) * d]; };
  CLUSTERS.forEach((c, ci) => {
    const [, , ang, dist, leaves] = c;
    const lat = (ci % 2 ? 1 : -1) * (0.26 + rnd() * 0.5);
    const wob = 1.06 + rnd() * 0.16;
    const hp = onSphere(ang, lat, dist * wob);
    const hub = add(hp[0], hp[1], hp[2], 5.4, ci, "hub");
    hubs.push(hub);
    const mine = [];
    clusterLeaves.push(mine);
    for (let k = 0; k < 3; k++) link(hub, coreIds[Math.floor(rnd() * coreIds.length)]);
    for (let k = 0; k < 5; k++) link(hub, midIds[Math.floor(rnd() * midIds.length)]);

    const subs = 5 + Math.floor(rnd() * 4);
    const subIds = [];
    for (let s = 0; s < subs; s++){
      const sa = ang + (rnd() - 0.5) * 0.52, sl = lat + (rnd() - 0.5) * 0.3;
      const sd = dist + 0.08 + rnd() * 0.18;
      const sp = onSphere(sa, sl, sd);
      const sub = add(sp[0], sp[1], sp[2], 3.2, ci, "sub");
      subIds.push(sub);
      link(sub, hub);
      if (s > 0 && rnd() < 0.7) link(sub, subIds[s - 1]);
      const fan = Math.floor((leaves * 7.4) / subs);
      const spread = 0.17 + rnd() * 0.2;
      let prev = -1;
      for (let l = 0; l < fan; l++){
        const la = sa + (rnd() - 0.5) * spread * 2 + (rnd() - 0.5) * 0.06;
        const ll = sl + (rnd() - 0.5) * spread * 1.1;
        const ld = sd + 0.03 + Math.pow(rnd(), 0.8) * 0.17;
        const lp = onSphere(la, ll, ld);
        const lg = rnd();
        const leaf = add(lp[0], lp[1], lp[2],
          lg < 0.08 ? 2.8 + rnd() * 1.2 : lg < 0.34 ? 1.8 + rnd() * 0.6 : 1.0 + rnd() * 0.7, ci, "leaf");
        link(leaf, sub);
        mine.push(leaf);
        if (rnd() < 0.14) link(leaf, hub);
        if (prev >= 0 && rnd() < 0.34) link(leaf, prev);
        if (rnd() < 0.16) link(leaf, midIds[Math.floor(rnd() * midIds.length)]);
        prev = leaf;
      }
    }
  });
  // far satellites hanging off the outer leaves
  CLUSTERS.forEach((c, ci) => {
    const [, , ang, dist] = c;
    for (let s = 0; s < 7; s++){
      const sa = ang + (rnd() - 0.5) * 1.5, sl = (rnd() - 0.5) * 1.3;
      const sd = dist + 0.42 + rnd() * 0.22;
      const ap = onSphere(sa, sl, sd);
      const anchor = add(ap[0], ap[1], ap[2], 2.4, ci, "sub");
      link(anchor, hubs[ci]);
      const n = 14 + Math.floor(rnd() * 18);
      for (let l = 0; l < n; l++){
        const la = sa + (rnd() - 0.5) * 0.9, ll = sl + (rnd() - 0.5) * 0.7;
        const ld = sd + 0.02 + Math.pow(rnd(), 0.8) * 0.18;
        const p = onSphere(la, ll, ld);
        const leaf = add(p[0], p[1], p[2], 0.8 + rnd() * 0.9, ci, "leaf");
        link(leaf, anchor);
        clusterLeaves[ci].push(leaf);
      }
    }
  });

  // two hub rings and long chords across the sphere
  hubs.forEach((h, i) => {
    link(h, hubs[(i + 1) % hubs.length]);
    link(h, hubs[(i + 2) % hubs.length]);
    if (i % 3 === 0) link(h, hubs[(i + 4) % hubs.length]);
  });
  // neighbouring clusters share records, so their leaves cross-link
  for (let ci = 0; ci < clusterLeaves.length; ci++){
    const a = clusterLeaves[ci], b = clusterLeaves[(ci + 1) % clusterLeaves.length];
    const n = 26 + Math.floor(rnd() * 16);
    for (let k = 0; k < n; k++){
      link(a[Math.floor(rnd() * a.length)], b[Math.floor(rnd() * b.length)]);
    }
    // and a good number reach right across to the far side
    for (let k = 0; k < 12; k++){
      const far = clusterLeaves[(ci + 3) % clusterLeaves.length];
      link(a[Math.floor(rnd() * a.length)], far[Math.floor(rnd() * far.length)]);
    }
    for (let k = 0; k < 8; k++){
      const far = clusterLeaves[(ci + 4) % clusterLeaves.length];
      link(a[Math.floor(rnd() * a.length)], far[Math.floor(rnd() * far.length)]);
    }
  }

  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const n of nodes){
    if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y; if (n.y > maxY) maxY = n.y;
    if (n.z < minZ) minZ = n.z; if (n.z > maxZ) maxZ = n.z;
  }
  const bounds = {minX, maxX, minY, maxY, cx:(minX + maxX) / 2, cy:(minY + maxY) / 2,
    cz:(minZ + maxZ) / 2, w:maxX - minX, h:maxY - minY, d:maxZ - minZ,
    radius: Math.max(maxX - minX, maxY - minY, maxZ - minZ) / 2,
    reach: nodes.reduce((m, n) => Math.max(m, Math.sqrt(n.x * n.x + n.y * n.y + n.z * n.z)), 0)};
  return {nodes, edges, adj, hubs, coreIds, bounds};
}

export {
  INK,
  BODY,
  DIM,
  FAINT,
  LIME,
  GREEN,
  AMBER,
  RED,
  NEUTRAL,
  MONO,
  ICONS,
  REC_SECTIONS,
  CONTACTS,
  FILE_TREE,
  ONTO_NODES,
  ONTO_EDGES,
  REC_TEMPLATES,
  REC_TEMPLATE_CATS,
  PEOPLE,
  ROLE_LEVELS,
  PERM_KEYS,
  GRANT_DEFS,
  ROLE_SCOPES,
  DEFAULT_PERMS,
  INTEGRATIONS,
  BG_DEFS,
  THEMES,
  ADMIN_ICONS,
  ADMIN_CARDS,
  ADMIN_GROUPS,
  ADMIN_CHOICES,
  SRC_TINT,
  SRC_ABBR,
  DATA_EVENTS,
  PEOPLE_EVENTS,
  AI_EVENTS,
  STREAM_DEFS,
  NAV,
  OWNER,
  NOTIFY,
  TEAM_TODAY,
  GEO,
  ITEMS,
  ORDER,
  ANSWERS,
  synthesizeCustomArea,
  pickAnswer,
  ORGS,
  TEAMS,
  LOCATIONS,
  AGENT_DEFS,
  KPI_DEFS,
  ASPECT_DEFS,
  ASPECT_ACTIVITY,
  FILTER_GROUPS,
  DASHBOARD_IDEAS,
  OPS_DEFS,
  OPS_FILTERS,
  WORK_SECTIONS,
  WORK_TASKS,
  WORKFLOWS,
  SCHEDULES,
  WIDGET_DEFS,
  WORK_WIDGETS,
  PERSONALITIES,
  ANSWER_STYLES,
  CONTEXT_DEFS,
  CONTEXT_SOURCES,
  SKILL_DEFS,
  TRAIN_PHASES,
  BRIEF_QUESTIONS,
  STATE_LABELS,
  FACE_SHAPES,
  FACE_TINTS,
  CLUSTERS,
  mulberry,
  _hexCache,
  hexRGB,
  buildGraph
};
