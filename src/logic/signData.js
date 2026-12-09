/* Signatures (Work › Signatures): seed data for the e-sign tab.
   Re-skin per client like data.js: people, documents and wording all live here.
   Times are minutes before the page loads, so the demo always reads as recent.
   ICTS Ireland: policy and site acknowledgements only. No employment decisions are made
   through this tab. Every person, site and reference here is fictional. */

const D = 1440, H = 60;

/* Who is signed in. Envelopes with this email show "Your turn to sign". */
export const SIGN_ME = { name: "Alan McEvoy", email: "alan.mcevoy@icts.ie" };

/* One colour per signer, in the order they are added. Muted enough to read on dark and light. */
export const SIGN_COLORS = ["#5b8def", "#d98a3a", "#a07ad6", "#2fa39a"];

/* Shown in the audit trail next to each signer's IP. */
export const SIGN_WHERE = "Dublin, IE";

/* Closing clauses every seeded document shares. */
export const SIGN_COMMON_CLAUSES = [
  ["Questions", "Any question about this document goes to HR at ICTS HQ. Questions are answered in writing within five working days."],
  ["Records", "A signed copy is kept on the officer's HR file and can be requested at any time. Signing records that the document was read; it does not change any term of employment."],
  ["Governing law", "This document is governed by the laws of Ireland."]
];

/* Documents render as real pages. `sides` label the two signature columns; `org`/`addr` set the letterhead.
   The ICTS column is found by the word "ICTS" in its label. */
export const SIGN_DOCS = {
  "dc05-ai": {
    title: "Assignment Instructions Acknowledgement, DC-05", ref: "ICTS-AI-DC05-v4",
    intro: "This acknowledgement is made between ICTS Ireland (“ICTS”) and the officer named below, who is rostered at site DC-05. It confirms the officer has read version 4 of the site's assignment instructions.",
    sides: ["For ICTS Ireland", "Officer"],
    clauses: [
      ["Assignment instructions", "The officer has read the DC-05 assignment instructions, version 4, and the post orders summary for the site."],
      ["Clocking", "The officer clocks in and out with their ID card at the start and end of every shift, and at handover."],
      ["Shift pattern", "Day shifts run 07:00 to 19:00 and night shifts 19:00 to 07:00, each with a 30 minute unpaid break."],
      ["Site induction", "The officer holds a current data centre site induction and will not take a post without it."],
      ["Changes", "Any change to a published assignment goes through the roster administrator and is recorded on the roster."]
    ]
  },
  "wt-policy": {
    title: "Working Time Policy Acknowledgement", ref: "ICTS-HR-WTP-2026",
    intro: "This acknowledgement is made between ICTS Ireland (“ICTS”) and the officer named below. It confirms the officer has read the 2026 working time policy.",
    sides: ["Officer", "For ICTS Ireland"],
    clauses: [
      ["Weekly hours", "Rosters are planned to an average of no more than 48 hours a week, measured over the reference period in the policy."],
      ["Rest", "Every officer has at least 11 consecutive hours' rest between shifts and one full rest day each week."],
      ["Breaks", "A shift of more than six hours includes a 30 minute break. Breaks are unpaid unless the assignment instructions say otherwise."],
      ["Extra shifts", "An officer may decline an extra shift that would take them past the weekly limit. Declining is never held against them."],
      ["Records", "Hours are recorded from ID card clocks and the site timesheet, and officers can ask HR for their own record."]
    ]
  },
  "dp-policy": {
    title: "Data Protection Policy Acknowledgement", ref: "ICTS-HR-DPP-2026",
    intro: "This acknowledgement is made between ICTS Ireland (“ICTS”) and the officer named below. It confirms the officer has read the ICTS data protection policy.",
    sides: ["For ICTS Ireland", "Officer"],
    clauses: [
      ["Personal data", "Officers handle personal data only as their assignment instructions require, and only on site systems."],
      ["Visitors and logs", "Visitor logs and incident reports stay on site and are never copied to personal devices."],
      ["Reporting", "A suspected data protection breach is reported to the site supervisor and HQ straight away."],
      ["Training", "Officers complete data protection awareness training every two years through Articulate 360."]
    ]
  },
  "ph01-induction": {
    title: "Site Induction Acknowledgement, PH-01", ref: "ICTS-IND-PH01",
    intro: "This acknowledgement is made between ICTS Ireland (“ICTS”) and the officer named below. It confirms the officer completed the PH-01 site induction.",
    sides: ["For ICTS Ireland", "Officer"],
    clauses: [
      ["Induction", "The officer completed the PH-01 site induction with the training administrator."],
      ["GMP and GDP awareness", "The officer completed the GMP and GDP awareness briefing that applies to pharmaceutical sites."],
      ["First aid", "The officer holds a current occupational first aid certificate, which PH-01 requires."]
    ]
  },
  "av02-ai": {
    title: "Assignment Instructions Acknowledgement, AV-02", ref: "ICTS-AI-AV02-v4",
    intro: "This acknowledgement is made between ICTS Ireland (“ICTS”) and the officer named below, who is rostered at site AV-02. It confirms the officer has read version 4 of the site's assignment instructions.",
    sides: ["For ICTS Ireland", "Officer"],
    clauses: [
      ["Assignment instructions", "The officer has read the AV-02 assignment instructions, version 4, and the post orders summary for the site."],
      ["Aviation security training", "The officer holds current aviation security training and will tell the training administrator before it lapses."],
      ["Clocking", "The officer clocks in and out with their ID card at the start and end of every shift, and at handover."]
    ]
  },
  "dc03-ai": {
    title: "Assignment Instructions Acknowledgement, DC-03", ref: "ICTS-AI-DC03-v4",
    intro: "This acknowledgement is made between ICTS Ireland (“ICTS”) and the officer named below, who is rostered at site DC-03.",
    sides: ["For ICTS Ireland", "Officer"],
    clauses: [
      ["Assignment instructions", "The officer has read the DC-03 assignment instructions, version 4."],
      ["Site induction", "The officer holds a current data centre site induction."],
      ["Timesheets", "The site supervisor signs off the weekly timesheet workbook every Monday for the week before."]
    ]
  },
  "handover": {
    title: "Shift Handover Procedure Acknowledgement", ref: "ICTS-OPS-HO-2026",
    intro: "This acknowledgement is made between ICTS Ireland (“ICTS”) and the officer named below. It confirms the officer has read the shift handover procedure.",
    sides: ["For ICTS Ireland", "Officer"],
    clauses: [
      ["Handover", "The outgoing officer briefs the incoming officer on anything open before leaving the post."],
      ["Clocking", "Both officers clock with their ID card at handover, so the record shows who held the post and when."],
      ["Open items", "Anything still open is written in the handover note and passed to the site supervisor."]
    ]
  },
  "confidentiality": {
    title: "Site Confidentiality Undertaking", ref: "ICTS-OPS-CU-2026",
    intro: "This undertaking is made by the officer named below to ICTS Ireland (“ICTS”) for the sites the officer is rostered at.",
    sides: ["For ICTS Ireland", "Officer"],
    clauses: [
      ["Confidential information", "Site layouts, access arrangements, procedures and anything marked confidential that the officer learns on duty."],
      ["Use", "Confidential information is used only to carry out the officer's duties and is not discussed outside work."],
      ["Duration", "The undertaking continues after the officer leaves the site or ICTS."]
    ]
  }
};

/* What "From Canvas" offers. `doc` points at SIGN_DOCS. */
export const SIGN_CANVAS_PICKS = [
  { name: "AV-02 assignment instructions v4.pdf", where: "Sites / Aviation", meta: "2 pages", doc: "av02-ai" },
  { name: "DC-03 assignment instructions v4.pdf", where: "Sites / Data centres", meta: "2 pages", doc: "dc03-ai" },
  { name: "Shift handover template.pdf", where: "Templates", meta: "2 pages", doc: "handover" },
  { name: "Site confidentiality undertaking.pdf", where: "Compliance", meta: "2 pages", doc: "confidentiality" }
];

/* Envelopes in the Sent list, newest work first. `party` is the signature column (0 left, 1 right). */
export const SIGN_ENVELOPES = [
  { id: "env-dc05", title: "DC-05 assignment instructions, Joe Bloggs", doc: "dc05-ai", status: "waiting", sentAgo: 3 * D + 2 * H,
    message: "Hi Joe, here are the DC-05 assignment instructions ahead of your shifts there. Please read and sign where marked. Alan",
    signers: [
      { name: "Alan McEvoy", email: "alan.mcevoy@icts.ie", party: 0, me: true, state: "signed", signedAgo: 3 * D + 2 * H - 4 },
      { name: "Joe Bloggs", email: "joe.bloggs@officers.icts.ie", party: 1, state: "viewed", viewedAgo: D + 3 * H }
    ] },
  { id: "env-wtp-fiona", title: "Working time policy, Fiona Byrne", doc: "wt-policy", status: "waiting", sentAgo: D + 5 * H,
    message: "Fiona, the 2026 working time policy for the relief pool. Sign first and I'll countersign. Alan",
    signers: [
      { name: "Fiona Byrne", email: "fiona.byrne@officers.icts.ie", party: 0, state: "signed", viewedAgo: D + 2 * H, signedAgo: 20 * H },
      { name: "Alan McEvoy", email: "alan.mcevoy@icts.ie", party: 1, me: true, state: "waiting" }
    ] },
  { id: "env-av02-dp", title: "Data protection refresher, AV-02 officers", doc: "dp-policy", status: "draft", editedAgo: 7 * D + 2 * H, signers: [] },
  { id: "env-handover", title: "Shift handover procedure, Tomasz Nowak", doc: "handover", status: "draft", editedAgo: 2 * D + 4 * H,
    message: "Tomasz, the shift handover procedure for DC-03. Ciara countersigns for ICTS. Alan",
    signers: [
      { name: "Ciara Doyle", email: "ciara.doyle@icts.ie", party: 0, state: "waiting" },
      { name: "Tomasz Nowak", email: "tomasz.nowak@officers.icts.ie", party: 1, state: "waiting" }
    ] },
  { id: "env-dc05-done", title: "DC-05 assignment instructions, Michael Tierney", doc: "dc05-ai", status: "signed", sentAgo: 9 * D,
    message: "Michael, the updated DC-05 assignment instructions, version 4. Alan",
    signers: [
      { name: "Alan McEvoy", email: "alan.mcevoy@icts.ie", party: 0, me: true, state: "signed", signedAgo: 9 * D - 10 },
      { name: "Michael Tierney", email: "michael.tierney@officers.icts.ie", party: 1, state: "signed", viewedAgo: 8 * D + 6 * H, signedAgo: 8 * D }
    ] },
  { id: "env-av01-dp", title: "Data protection policy, Aoife Brennan", doc: "dp-policy", status: "signed", sentAgo: 16 * D,
    message: "Aoife, the data protection policy for AV-01 officers. Alan",
    signers: [
      { name: "Alan McEvoy", email: "alan.mcevoy@icts.ie", party: 0, me: true, state: "signed", signedAgo: 13 * D },
      { name: "Aoife Brennan", email: "aoife.brennan@officers.icts.ie", party: 1, state: "signed", viewedAgo: 15 * D + 4 * H, signedAgo: 13 * D + 2 * H }
    ] },
  { id: "env-wtp-lisa", title: "Working time policy, Lisa Carroll", doc: "wt-policy", status: "signed", sentAgo: 22 * D,
    message: "Lisa, the 2026 working time policy for the relief pool. Sinéad countersigns for ICTS. Alan",
    signers: [
      { name: "Lisa Carroll", email: "lisa.carroll@officers.icts.ie", party: 0, state: "signed", viewedAgo: 22 * D - 50, signedAgo: 21 * D + 3 * H },
      { name: "Sinéad Kavanagh", email: "sinead.kavanagh@icts.ie", party: 1, state: "signed", signedAgo: 21 * D }
    ] },
  { id: "env-ph01", title: "PH-01 site induction, Gráinne O'Neill", doc: "ph01-induction", status: "signed", sentAgo: 30 * D,
    message: "Gráinne, the PH-01 site induction acknowledgement. Declan countersigns for ICTS. Alan",
    signers: [
      { name: "Declan Hughes", email: "declan.hughes@icts.ie", party: 0, state: "signed", signedAgo: 29 * D },
      { name: "Gráinne O'Neill", email: "grainne.oneill@officers.icts.ie", party: 1, state: "signed", viewedAgo: 30 * D - 40, signedAgo: 29 * D + H }
    ] }
];
