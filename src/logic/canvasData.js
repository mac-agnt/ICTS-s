/* Seed data for Work › Canvas (pages, sheets, trackers, pipelines and files).
   Re-skin per client like data.js: names, folders, people and contents.
   ICTS Ireland: every site, person and figure here is fictional demonstration data.
   Sites are anonymous identifiers only (DC-01, PH-01, AV-01 ...). */

/* People who own or edit things. "me" is whoever is signed in. */
export const CANVAS_PEOPLE = {
  me:       {name:"Alan McEvoy", short:"Me", initials:"AM", tint:"var(--accent)"},
  eoin:     {name:"Eoin Gallagher", short:"Eoin Gallagher", initials:"EG", tint:"#9fd6f0"},
  ciara:    {name:"Ciara Doyle", short:"Ciara Doyle", initials:"CD", tint:"#e6c78a"},
  niall:    {name:"Niall Brennan", short:"Niall Brennan", initials:"NB", tint:"#c8b4f0"},
  sinead:   {name:"Sinéad Kavanagh", short:"Sinéad Kavanagh", initials:"SK", tint:"#e2a08c"},
  declan:   {name:"Declan Hughes", short:"Declan Hughes", initials:"DH", tint:"#a8e0c0"},
  uploaded: {name:"Uploaded", short:"Uploaded", initials:"", tint:""},
  signed:   {name:"Signatures", short:"Signatures", initials:"", tint:""}
};

export const CANVAS_FOLDERS = [
  {id:"sites", name:"Sites", parent:null},
  {id:"dc", name:"Data centres", parent:"sites"},
  {id:"pharma", name:"Pharmaceutical", parent:"sites"},
  {id:"aviation", name:"Aviation", parent:"sites"},
  {id:"corporate", name:"Corporate and financial", parent:"sites"},
  {id:"ops", name:"Operations", parent:null},
  {id:"rostering", name:"Rostering", parent:"ops"},
  {id:"payroll", name:"Payroll", parent:"ops"},
  {id:"hr", name:"People and HR", parent:"ops"},
  {id:"relief", name:"Relief pool", parent:null},
  {id:"training", name:"Training", parent:null},
  {id:"compliance", name:"Compliance", parent:null},
  {id:"reports", name:"Reports", parent:null},
  {id:"signed", name:"Signed documents", parent:null},
  {id:"templates", name:"Templates", parent:null}
];

/* kind: page | sheet | tracker | pipeline | pdf | image | file
   access: me (only me) | people (n people) | company | public (link) | records
   ago: minutes since the last activity. live: who has it open right now. */
export const CANVAS_DOCS = [
  {id:"d-roster-notes", title:"Week 50 roster notes", kind:"page", folder:"rostering", owner:"ciara", access:"people", people:3, ago:52, shared:true, live:["ciara"]},
  {id:"d-pay-exc", title:"Payroll exceptions tracker", kind:"tracker", folder:"payroll", owner:"niall", access:"people", people:4, ago:130, shared:true, live:["niall","ciara"]},
  {id:"d-dc05-plan", title:"DC-05 night cover plan", kind:"page", folder:"dc", owner:"me", access:"me", ago:240},
  {id:"d-mobilise", title:"New site mobilisations", kind:"pipeline", folder:"ops", owner:"me", access:"company", ago:60 * 20, starred:true},
  {id:"d-train", title:"Training renewals tracker", kind:"tracker", folder:"training", owner:"declan", access:"company", ago:60 * 26, shared:true, starred:true},
  {id:"d-xmas", title:"Christmas cover plan", kind:"page", folder:"rostering", owner:"me", access:"people", people:2, ago:60 * 30},
  {id:"d-hours", title:"Week 50 hours by site", kind:"sheet", folder:"rostering", owner:"me", access:"company", ago:60 * 72, starred:true, live:["ciara"]},
  {id:"d-relief", title:"Relief pool cover", kind:"sheet", folder:"relief", owner:"ciara", access:"company", ago:60 * 24 * 2, shared:true},
  {id:"d-playbook", title:"Attendance exceptions playbook", kind:"page", folder:"payroll", owner:"niall", access:"company", ago:60 * 24 * 5, shared:true},
  {id:"d-overtime", title:"Overtime by site, quarter 4", kind:"sheet", folder:"reports", owner:"niall", access:"people", people:2, ago:60 * 24 * 6, shared:true},
  {id:"f-av02-ai", title:"AV-02 assignment instructions v4.pdf", kind:"pdf", folder:"aviation", owner:"me", access:"records", ago:60 * 24 * 7, size:"640 KB", pages:4,
   body:["Assignment instructions for officers posted to AV-02. Read alongside the post orders summary and the site induction.",
     "Officers sign on with their ID card at the start of each shift and hand over to the incoming officer before signing off.",
     "Any change to a published assignment goes through the roster administrator and is recorded on the roster."]},
  {id:"d-rates", title:"Pay rates 2027, draft", kind:"sheet", folder:"payroll", owner:"me", access:"people", people:3, ago:60 * 24 * 8},
  {id:"d-onboarding", title:"Officer onboarding", kind:"page", folder:"hr", owner:"sinead", access:"company", ago:60 * 24 * 13, shared:true},
  {id:"f-dc-ai", title:"DC-03 assignment instructions v4.pdf", kind:"pdf", folder:"dc", owner:"uploaded", access:"records", ago:60 * 24 * 21, size:"412 KB", pages:6,
   body:["Assignment instructions for officers posted to DC-03. Every officer needs a current data centre site induction before their first shift.",
     "Day shifts run 07:00 to 19:00 and night shifts 19:00 to 07:00, with a 30 minute unpaid break on each.",
     "The site supervisor signs off the weekly timesheet workbook every Monday for the week before."]},
  {id:"f-wtp", title:"Working time policy 2026.pdf", kind:"pdf", folder:"hr", owner:"uploaded", access:"records", ago:60 * 24 * 19, size:"1.2 MB", pages:4,
   body:["Rosters are planned to an average of no more than 48 hours a week and at least 11 hours' rest between shifts.",
     "Each shift of more than six hours includes a 30 minute break. Breaks are unpaid unless the assignment instructions say otherwise.",
     "Any officer can raise a working time query with HR. Queries are answered in writing."]},
  {id:"f-relief", title:"Relief pool availability, December.pdf", kind:"pdf", folder:"relief", owner:"uploaded", access:"records", ago:60 * 24 * 40, size:"220 KB", pages:3,
   body:["Availability returned by the 18 relief officers for December, collected by the roster administrator.",
     "Relief officers keep current evidence for the common qualifications plus data centre and aviation induction where they cover those sites."]},
  {id:"f-psa", title:"PSA licence register 2026.pdf", kind:"pdf", folder:"compliance", owner:"uploaded", access:"records", ago:60 * 24 * 55, size:"2.4 MB", pages:9,
   body:["Licence numbers and expiry dates for every officer, checked against the training matrix each quarter.",
     "Officers renewing in the next 90 days are listed at the back and have been reminded."]},
  {id:"f-signed-dp", title:"Data protection policy acknowledgement, AV-01 (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 13, size:"318 KB", pages:3,
   body:["Acknowledgement of the ICTS Ireland data protection policy by officers posted to AV-01. Countersigned by Alan McEvoy.",
     "Each officer confirms they have read the policy and know how to report a data protection concern."]},
  {id:"f-signed-wtp", title:"Working time policy acknowledgement (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 16, size:"204 KB", pages:2,
   body:["Acknowledgement of the 2026 working time policy. Signed by Lisa Carroll and Sinéad Kavanagh."]},
  {id:"f-signed-dc05", title:"DC-05 assignment instructions acknowledgement (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 22, size:"96 KB", pages:2,
   body:["Acknowledgement of the DC-05 assignment instructions, version 4. Signed by Michael Tierney and Alan McEvoy."]},
  {id:"f-signed-ph01", title:"PH-01 site induction acknowledgement (signed).pdf", kind:"pdf", folder:"signed", owner:"signed", access:"records", ago:60 * 24 * 29, size:"151 KB", pages:2,
   body:["Acknowledgement of the PH-01 site induction and GMP and GDP awareness briefing. Signed by Gráinne O'Neill and Declan Hughes."]},
  {id:"d-tpl-handover", title:"Shift handover template", kind:"page", folder:"templates", owner:"me", access:"company", ago:60 * 24 * 34},
  {id:"d-tpl-visit", title:"Supervisor site visit form", kind:"page", folder:"templates", owner:"ciara", access:"company", ago:60 * 24 * 41, shared:true},
  {id:"d-tpl-hours", title:"Weekly hours sheet", kind:"sheet", folder:"templates", owner:"me", access:"company", ago:60 * 24 * 48},
  {id:"b-hours-49", title:"Week 49 hours by site", kind:"sheet", folder:"rostering", owner:"me", access:"company", ago:60 * 24 * 9, binned:true},
  {id:"b-xmas", title:"Christmas HQ opening hours, draft", kind:"page", folder:"", owner:"sinead", access:"company", ago:60 * 24 * 3, binned:true, shared:true}
];

/* Page contents. Each block: [type, text, checked]. Types: h1 h2 h3 p bullet number todo quote callout divider */
export const CANVAS_PAGES = {
  "d-roster-notes": [
    ["callout","Week 50 is 99.2% covered, 619 of 624 shifts. Five are open; the first is DC-05 Wednesday night, 19:00 to 07:00."],
    ["h2","Where the roster stands"],
    ["p","624 shifts across 13 sites, published on Friday. Two changes since then: the DC-05 Wednesday night vacancy and an ad hoc extra night at DC-02 on Thursday."],
    ["h2","To do this week"],
    ["todo","Confirm cover for DC-05 Wednesday night. Roster Assistant recommends Joe Bloggs.", false],
    ["todo","Record the Monday shift swap at DC-06 on the roster", true],
    ["todo","Confirm ad hoc cover for DC-02 Thursday night", false],
    ["todo","Publish the week 51 roster by Friday", false],
    ["h2","Watch"],
    ["bullet","Conor Dunne is rostered at AV-03 on Saturday with aviation security training lapsed. Needs review before the shift."],
    ["bullet","Mark Kinsella would pass 60 hours if he takes the DC-02 extra night."],
    ["quote","Joe has done DC-05 nights before and his induction is current. Happy for him to take Wednesday. Ciara, Tuesday"]
  ],
  "d-dc05-plan": [
    ["callout","DC-05 needs three officers on nights. Wednesday night is one short."],
    ["h2","The plan"],
    ["p","Cover the Wednesday gap from the relief pool. The Roster Assistant ranked the relief officers on rest, weekly hours and site evidence, and Joe Bloggs came out first with nothing to review."],
    ["h2","Next steps"],
    ["todo","Check Joe's data centre induction is current", true],
    ["todo","Confirm Joe on the shift and publish", false],
    ["todo","Ask the DC-05 supervisor to expect him at 19:00", false],
    ["p","If Joe can't take it, Fiona Byrne is next with no checks to review."]
  ],
  "d-xmas": [
    ["h2","Scope"],
    ["p","Cover for 24 December to 2 January across all 13 sites, with the relief pool held back for short-notice gaps."],
    ["bullet","Aviation sites run their normal pattern throughout"],
    ["bullet","Corporate office and financial services sites move to reduced posts on bank holidays"],
    ["bullet","Every officer keeps at least 11 hours' rest between shifts"],
    ["h2","Relief pool"],
    ["p","Twelve of the 18 relief officers have returned availability. Ciara is following up with the other six."],
    ["h2","Sign-off"],
    ["p","Ciara drafts the roster by 16 December. Alan signs off by 18 December."]
  ],
  "d-playbook": [
    ["p","How we clear attendance exceptions before payroll, in order. The Attendance Reconciliation Agent prepares the first two steps and stops at the third for a person."],
    ["h2","The ladder"],
    ["number","Match every ID card clock to the published roster."],
    ["number","For each exception, gather the clocks, the timesheet and the Planet record side by side."],
    ["number","Ask the site supervisor to confirm the facts. A person records the outcome."],
    ["number","Add any manual record beside the original data. Originals are never edited."],
    ["h2","This week"],
    ["p","Tomasz Nowak has a missing clock-out at DC-03 on Tuesday. Seán Murphy's FS-01 overtime differs between the timesheet and Planet."],
    ["divider"],
    ["p","Last reviewed by Niall Brennan, November 2026."]
  ],
  "d-onboarding": [
    ["p","What a new officer needs in their first week, in the order they need it."],
    ["h2","Day one"],
    ["todo","ID card issued and badge number recorded", false],
    ["todo","PSA licence copied into Compliance", false],
    ["todo","ICTS induction completed in Articulate 360", false],
    ["h2","Before the first shift"],
    ["todo","Site induction for the home site", false],
    ["todo","Read and acknowledge the assignment instructions", false],
    ["todo","Shadow shift with the site supervisor", false]
  ],
  "d-tpl-handover": [
    ["h2","Shift"],
    ["p","Site, date, outgoing and incoming officer."],
    ["h2","Handover"],
    ["p","Anything the incoming officer needs to know."],
    ["h2","Open items"],
    ["p","What is still open and who it is with."],
    ["h2","Sign-off"],
    ["p","Both officers clock with their ID card at handover."]
  ],
  "d-tpl-visit": [
    ["p","Fill this in on the visit. Notes go in the site folder."],
    ["h2","Site"],
    ["bullet","Site code and date"],
    ["bullet","Officers on post"],
    ["h2","Checks"],
    ["bullet","Assignment instructions on file and current"],
    ["bullet","Timesheet workbook up to date"],
    ["h2","Follow-up"],
    ["p","What needs doing, and by whom."]
  ],
  "b-xmas": [
    ["p","HQ closes at 1pm on 24 Dec and reopens on 29 Dec. The roster desk stays on call throughout."]
  ],
  "t-meeting": [
    ["p","Date, time and who was there."],
    ["h2","Decisions"],
    ["bullet",""],
    ["h2","Actions"],
    ["todo","", false]
  ]
};

/* Sheets. rows: first row first; strings starting with = are formulas.
   fmt: per-column number format (eur | pct). bold: 1-based rows drawn bold. */
export const CANVAS_SHEETS = {
  "d-hours": [
    {name:"By site", widths:{A:150, E:170}, fmt:{D:"pct"}, bold:[1, 16],
     rows:[
       ["Site","Shifts","Filled","Cover","Notes"],
       ["DC-01","49","49","=C2/B2",""],
       ["DC-02","50","50","=C3/B3","Ad hoc night Thu"],
       ["DC-03","49","49","=C4/B4",""],
       ["DC-04","49","49","=C5/B5",""],
       ["DC-05","49","48","=C6/B6","Wed night open"],
       ["DC-06","49","49","=C7/B7",""],
       ["PH-01","35","35","=C8/B8",""],
       ["PH-02","35","35","=C9/B9",""],
       ["FS-01","28","28","=C10/B10",""],
       ["CO-01","21","21","=C11/B11",""],
       ["AV-01","70","70","=C12/B12",""],
       ["AV-02","70","70","=C13/B13",""],
       ["AV-03","70","70","=C14/B14",""],
       [],
       ["All sites","=SUM(B2:B14)","=SUM(C2:C14)","=C16/B16",""]
     ]},
    {name:"Hours", widths:{A:150}, fmt:{}, bold:[1],
     rows:[
       ["Shift","Length","Break","Payable"],
       ["Day 07:00 to 19:00","12","0.5","=B2-C2"],
       ["Night 19:00 to 07:00","12","0.5","=B3-C3"]
     ]}
  ],
  "d-overtime": [
    {name:"Quarter 4", widths:{A:150}, fmt:{}, bold:[1, 9],
     rows:[
       ["Site","October","November","December","Total"],
       ["DC-01","14","18","6","=SUM(B2:D2)"],
       ["DC-03","22","16","9","=SUM(B3:D3)"],
       ["DC-05","19","24","12","=SUM(B4:D4)"],
       ["FS-01","8","11","5","=SUM(B5:D5)"],
       ["AV-01","31","27","10","=SUM(B6:D6)"],
       ["AV-03","26","29","8","=SUM(B7:D7)"],
       [],
       ["Hours","=SUM(B2:B7)","=SUM(C2:C7)","=SUM(D2:D7)","=SUM(E2:E7)"]
     ]}
  ],
  "d-relief": [
    {name:"Week 50", widths:{A:180}, bold:[1], fmt:{},
     rows:[
       ["Officer","Hours rostered","Available","Max hours","Room"],
       ["Joe Bloggs","36","Wed, Thu","48","=D2-B2"],
       ["Fiona Byrne","24","Wed, Thu, Fri","48","=D3-B3"],
       ["Mark Kinsella","48","Thu","48","=D4-B4"],
       ["Adebayo Okafor","24","Thu, Fri","48","=D5-B5"],
       ["Lisa Carroll","36","Sat, Sun","48","=D6-B6"],
       ["Shane Kenny","12","Wed, Sat","48","=D7-B7"]
     ]}
  ],
  "d-rates": [
    {name:"2027 draft", widths:{A:220}, fmt:{B:"eur", C:"eur", D:"pct"}, bold:[1],
     rows:[
       ["Role","2026 rate","2027 draft","Change"],
       ["Security officer","16.5","17","=C2/B2-1"],
       ["Senior security officer","17","17.5","=C3/B3-1"],
       ["Relief officer","17","17.5","=C4/B4-1"],
       ["Site supervisor","18.5","19","=C5/B5-1"]
     ]}
  ],
  "d-tpl-hours": [
    {name:"Hours", widths:{A:210}, fmt:{}, bold:[1, 7],
     rows:[
       ["Officer","Shifts","Hours each","Total"],
       ["","0","11.5","=B2*C2"],
       ["","0","11.5","=B3*C3"],
       ["","0","11.5","=B4*C4"],
       ["","0","11.5","=B5*C5"],
       [],
       ["Site total","","","=SUM(D2:D5)"]
     ]}
  ],
  "b-hours-49": [
    {name:"Week 49", widths:{A:150}, fmt:{}, bold:[1],
     rows:[["Site","Shifts"],["DC-01","49"],["DC-02","49"]]}
  ]
};

/* Trackers and pipelines. who: a key of CANVAS_PEOPLE. value: euro, pipelines only. */
export const CANVAS_BOARDS = {
  "d-pay-exc": {view:"board",
    columns:[{id:"todo", name:"Not started"},{id:"doing", name:"In progress"},{id:"done", name:"Done"}],
    cards:[
      {id:"c1", title:"Tomasz Nowak, DC-03 Tue day: missing clock-out", col:"doing", who:"ciara", due:"Today", tag:"High"},
      {id:"c2", title:"Seán Murphy, FS-01 overtime differs from Planet", col:"doing", who:"niall", due:"Today", tag:"High"},
      {id:"c3", title:"DC-06 Monday swap not recorded on the roster", col:"todo", who:"ciara", due:"Thu", tag:"Medium"},
      {id:"c4", title:"AV-01 duplicate clock-in, Tuesday", col:"todo", who:"niall", due:"Thu", tag:"Medium"},
      {id:"c5", title:"PH-02 timesheet short by 30 minutes", col:"todo", who:"niall", due:"Thu", tag:"Low"},
      {id:"c6", title:"DC-01 Monday clocks matched", col:"done", who:"niall", due:"Done", tag:"Low"},
      {id:"c7", title:"AV-02 Planet rate confirmed", col:"done", who:"niall", due:"Done", tag:"Medium"}
    ]},
  "d-train": {view:"table",
    columns:[{id:"todo", name:"Not started"},{id:"doing", name:"In progress"},{id:"done", name:"Done"}],
    cards:[
      {id:"m1", title:"Aviation security training renewal, Conor Dunne", col:"doing", who:"declan", due:"10 Dec", tag:"High"},
      {id:"m2", title:"First aid refresher, Gráinne O'Neill", col:"doing", who:"declan", due:"17 Dec", tag:"Medium"},
      {id:"m3", title:"Data centre site induction, Adebayo Okafor", col:"todo", who:"declan", due:"12 Dec", tag:"Medium"},
      {id:"m4", title:"Data protection refresher, AV-02 officers", col:"todo", who:"sinead", due:"18 Dec", tag:"Medium"},
      {id:"m5", title:"Fire warden refresher, CO-01", col:"done", who:"declan", due:"Done", tag:"Low"}
    ]},
  "d-mobilise": {view:"board",
    columns:[{id:"new", name:"New"},{id:"quoted", name:"Scoping"},{id:"talks", name:"Mobilising"},{id:"won", name:"Live"}],
    cards:[
      {id:"p1", title:"Data centre, Leinster region", col:"new", who:"me", due:"Intro call Fri", value:18400},
      {id:"p2", title:"Corporate office, Dublin region", col:"new", who:"eoin", due:"Waiting on scope", value:9800},
      {id:"p3", title:"Pharmaceutical site, Munster region", col:"quoted", who:"me", due:"Scope sent 18 Nov", value:12250},
      {id:"p4", title:"Financial services, Dublin region", col:"quoted", who:"ciara", due:"Scope sent 20 Nov", value:6900},
      {id:"p5", title:"Data centre expansion, DC-04", col:"talks", who:"me", due:"Mobilises 4 Jan", value:31000},
      {id:"p6", title:"Extra night post, AV-03", col:"won", who:"ciara", due:"Live since 1 Dec", value:4300}
    ]}
};

/* The template gallery. from: a seeded doc whose contents the template copies. */
export const CANVAS_TEMPLATES = [
  {id:"t-page", kind:"page", title:"Blank page", sub:"Write anything. Type / for blocks", blank:true},
  {id:"t-sheet", kind:"sheet", title:"Blank sheet", sub:"Formulas, totals, tabs", blank:true},
  {id:"t-tracker", kind:"tracker", title:"Blank tracker", sub:"Table and board views", blank:true},
  {id:"t-pipeline", kind:"pipeline", title:"Blank pipeline", sub:"Stages you drag cards through", blank:true},
  {id:"t-meeting", kind:"page", title:"Meeting notes", sub:"Who was there, decisions, actions", from:"t-meeting"},
  {id:"t-handover", kind:"page", title:"Shift handover", sub:"Shift, handover, open items, sign-off", from:"d-tpl-handover"},
  {id:"t-visit", kind:"page", title:"Supervisor site visit", sub:"Site, checks, follow-up", from:"d-tpl-visit"},
  {id:"t-hours", kind:"sheet", title:"Weekly hours", sub:"Shifts, payable hours and a site total", from:"d-tpl-hours"},
  {id:"t-relief", kind:"sheet", title:"Relief cover", sub:"Hours rostered against the limit", from:"d-relief"},
  {id:"t-checklist", kind:"tracker", title:"Training renewals", sub:"Owners, due dates, status", from:"d-train"},
  {id:"t-pipeline-sites", kind:"pipeline", title:"Site mobilisations", sub:"New to live, with values", from:"d-mobilise"},
  {id:"t-onboard", kind:"page", title:"Officer onboarding", sub:"The first week, step by step", from:"d-onboarding"}
];
