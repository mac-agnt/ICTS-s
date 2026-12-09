/* Seed data for Work › Calendar. Re-skin per client like data.js.
   Days are relative, so the demo always opens on a full week:
   - series: repeat on ISO weekdays (1 = Monday ... 7 = Sunday)
   - events: day = days from this week's Monday (negative = earlier weeks)
   - tasks: due = days from today
   ICTS Ireland: HQ operations week. All people, sites and meetings are fictional. */

export const CAL_PEOPLE = {
  me:     {name:"Alan McEvoy", initials:"AM", tint:"var(--accent)"},
  eoin:   {name:"Eoin Gallagher", initials:"EG", tint:"#9fd6f0"},
  ciara:  {name:"Ciara Doyle", initials:"CD", tint:"#e6c78a"},
  niall:  {name:"Niall Brennan", initials:"NB", tint:"#c8b4f0"},
  sinead: {name:"Sinéad Kavanagh", initials:"SK", tint:"#e2a08c"},
  declan: {name:"Declan Hughes", initials:"DH", tint:"#a8e0c0"}
};

/* kind: meeting | call | routine (an agent runs it) | focus (time blocked for work) */
export const CAL_SERIES = [
  {id:"s-brief", title:"Operations briefing", kind:"routine", days:[1,2,3,4,5], start:"07:00", end:"07:30",
   agent:"Executive Intelligence Agent", note:"Reads overnight coverage, attendance and payroll status and posts what needs you to Home."},
  {id:"s-clocks", title:"ID card clock import", kind:"routine", days:[1,2,3,4,5,6,7], start:"07:30", end:"07:45",
   agent:"Attendance Reconciliation Agent", note:"Matches the overnight ID card clocks to the roster and lists each exception with its evidence."},
  {id:"s-huddle", title:"HQ operations huddle", kind:"meeting", days:[1,2,3,4,5], start:"08:30", end:"09:00",
   who:["me","ciara","niall"], place:"ICTS HQ, Dublin"},
  {id:"s-cover", title:"Open shift check", kind:"routine", days:[1,2,3,4,5], start:"09:00", end:"09:20",
   agent:"Roster Assistant", note:"Ranks relief officers for any open shift in the next 72 hours and proposes cover for Ciara to confirm."},
  {id:"s-sup", title:"Supervisor check-ins", kind:"call", days:[2,4], start:"10:00", end:"11:00",
   who:["me","ciara"], meet:true},
  {id:"s-expiry", title:"Certificate expiry check", kind:"routine", days:[1,4], start:"09:30", end:"10:00",
   agent:"Training Oversight Agent", note:"Flags evidence expiring within 30 days and any rostered officer who needs review."},
  {id:"s-cases", title:"HR case review", kind:"meeting", days:[2], start:"14:00", end:"15:00",
   who:["me","sinead"], place:"ICTS HQ, Dublin"},
  {id:"s-payprep", title:"Payroll line verification", kind:"routine", days:[3,4], start:"11:00", end:"11:30",
   agent:"Payroll Verification Agent", note:"Checks roster, attendance, timesheet and Planet line by line and prepares verified lines for approval."},
  {id:"s-inbox", title:"HR inbox triage", kind:"routine", days:[1,2,3,4,5], start:"08:00", end:"08:20",
   agent:"HR Administration Agent", note:"Classifies new cases, gathers the records and drafts replies for Sinéad to edit and approve."},
  {id:"s-weekly", title:"Weekly operations report", kind:"routine", days:[5], start:"16:00", end:"16:30",
   agent:"Executive Intelligence Agent", note:"One page for Alan and Eoin: coverage, exceptions, payroll readiness and training compliance."}
];

export const CAL_EVENTS = [
  {day:-5, title:"Week 50 roster review", kind:"meeting", start:"11:00", end:"12:00", who:["me","ciara"], place:"ICTS HQ, Dublin"},
  {day:-3, title:"Week 49 payroll sign-off", kind:"call", start:"14:00", end:"14:45", who:["me","eoin","niall"], meet:true},
  {day:-2, title:"Relief pool planning", kind:"focus", start:"10:00", end:"11:30", who:["me","ciara"]},
  {day:0, title:"DC-05 supervisor call", kind:"call", start:"15:30", end:"16:00", who:["me","ciara"], meet:true},
  {day:1, title:"Training matrix review", kind:"meeting", start:"11:00", end:"11:45", who:["me","declan"], place:"ICTS HQ, Dublin"},
  {day:2, title:"Seán Murphy pay query, case review", kind:"call", start:"12:00", end:"12:30", who:["sinead","niall"], meet:true},
  {day:2, title:"Directors' catch-up", kind:"meeting", start:"16:00", end:"16:45", who:["me","eoin"], place:"ICTS HQ, Dublin"},
  {day:3, title:"Payroll cut-off", kind:"focus", start:"12:00", end:"13:00", who:["me","niall"]},
  {day:3, title:"AvSec renewal, Conor Dunne", kind:"meeting", start:"14:00", end:"17:00", who:["declan"], place:"Training room, Dublin"},
  {day:4, title:"Payroll final approval", kind:"meeting", start:"10:00", end:"10:45", who:["me","eoin","niall"], place:"ICTS HQ, Dublin"},
  {day:4, title:"Publish week 51 roster", kind:"focus", start:"14:00", end:"15:00", who:["me","ciara"]},
  {day:7, title:"Week 51 coverage review", kind:"meeting", start:"10:00", end:"11:00", who:["me","ciara","eoin"], place:"ICTS HQ, Dublin"},
  {day:8, title:"First aid refresher, Gráinne O'Neill", kind:"meeting", start:"09:30", end:"16:30", who:["declan"], place:"Training room, Cork"},
  {day:9, title:"Christmas roster sign-off", kind:"call", start:"11:00", end:"11:45", who:["me","ciara"], meet:true},
  {day:11, title:"Quarterly compliance review", kind:"meeting", start:"14:00", end:"15:30", who:["me","eoin","declan"], place:"ICTS HQ, Dublin"}
];

/* All-day checklists on the given weekdays. The first one is already ticked on past days. */
export const CAL_CHECKLISTS = [
  {title:"Overnight clock exceptions", days:[1,3,5]},
  {title:"Open shifts next 72 hours", days:[1,3,5]},
  {title:"Supervisor timesheets in", days:[1,3,5]}
];

/* Up next. leverage: 1 to 5, how much finishing it moves the business. mins: how long it takes. */
export const CAL_TASKS = [
  {title:"Confirm cover for DC-05 Wed night", due:0, leverage:5, priority:"High", mins:15},
  {title:"Approve payroll batch PB-2026-50", due:1, leverage:5, priority:"High", mins:30},
  {title:"Resolve Tomasz Nowak missing clock-out", due:0, leverage:5, priority:"High", mins:15},
  {title:"Review AvSec flag on Conor Dunne's shift", due:0, leverage:4, priority:"High", mins:20},
  {title:"Approve reply to Seán Murphy pay query", due:1, leverage:4, priority:"Medium", mins:20},
  {title:"Confirm ad hoc cover for DC-02 Thu night", due:1, leverage:4, priority:"High", mins:20},
  {title:"Publish week 51 roster", due:2, leverage:4, priority:"Medium", mins:45},
  {title:"Sign off week 49 overtime summary", due:-5, leverage:3, priority:"Medium", mins:30},
  {title:"Book first aid refresher for Gráinne O'Neill", due:0, leverage:3, priority:"Medium", mins:15},
  {title:"DC induction for Adebayo Okafor", due:3, leverage:3, priority:"Medium", mins:30},
  {title:"Review relief pool availability for Christmas", due:5, leverage:3, priority:"Medium", mins:45},
  {title:"Update AV-02 assignment instructions", due:6, leverage:2, priority:"Low", mins:30},
  {title:"Refresh the officer onboarding page", due:9, leverage:2, priority:"Low", mins:45}
];
