/* Seed data for Briefing, the Director of Operations' morning brief. Re-skin per client like data.js.
   The shape is fixed (CLAUDE.md, "Brief"): change the words, never the sections.

   Text tokens keep the demo reading as this morning, whatever day it is opened:
     {today}   this weekday, e.g. "Tuesday"
     {in:N}    the weekday N days from today, e.g. {in:2} on a Tuesday is "Thursday"
     {owner}   the owner's first name (the Home greeting name)
   Sources are keys of BRIEF_SOURCES. Every line names one. Figures follow the week 50 seed
   in src/icts/seed.ts. Every integration here is simulated. */

/* Every tool the brief read this morning and when it last synced. A source may carry `failed`,
   the reason it did not come through; the demo has none, so the rail reads "Every tool came through". */
export const BRIEF_SOURCES = {
  planet:     {name:"Planet (simulated)", abbr:"PN", tint:"#6ad0f0", synced:"07:45"},
  idcard:     {name:"ID card system (simulated)", abbr:"ID", tint:"#5fe0a8", synced:"07:30"},
  excel:      {name:"Excel timesheets (simulated)", abbr:"XL", tint:"#7fd8a4", synced:"07:40"},
  m365:       {name:"Microsoft 365 (simulated)", abbr:"MS", tint:"#8fa6ff", synced:"07:52"},
  articulate: {name:"Articulate 360 (simulated)", abbr:"A3", tint:"#e6c78a", synced:"Mon 06:00"},
  calendar:   {name:"Calendar", abbr:"CA", tint:"#c8b4f0", synced:"07:00"},
  pulse:      {name:"Pulse", abbr:"PL", tint:"var(--accent)", synced:"07:00"}
};

export const BRIEF = {
  compiledAt: "07:00",
  readMins: 5,
  /* calm | watch | act: the chip beside the date */
  status: "watch",
  headline: "DC-05 needs cover by 19:00, Seán Murphy's overtime is waiting on you, and Conor Dunne's Saturday shift needs a review.",

  /* Needs you: at most three, the decisions only the owner can make.
     kind: decision | deadline | overdue | risk.
     Actions: done = mark handled with that label, ask = put the question to Helios on Home,
     open = an Approvals id whose work viewer opens, or "go:Page:key=value" for an ICTS workspace.
     sync ties an item to the rest of Pulse: inbox = an ITEMS key, approval = an Approvals id.
     joined: one fact per tool about the same record. */
  needs: [
    {id:"cover", kind:"deadline", title:"Cover DC-05 tonight: Joe Bloggs is the best fit",
     why:"Michael Tierney is on certified sick leave to Friday. Joe is available, has 0 h this week and holds every DC-05 requirement. Nothing is assigned until a person confirms it.",
     sources:["pulse","m365"],
     primary:{label:"Review cover", open:"go:Rostering:shiftId=sh-dc-05-2n2"}, secondary:{label:"Ask", ask:"Who can cover DC-05 Wednesday night?"},
     sync:{inbox:"cover"}},
    {id:"payq", kind:"decision", title:"Approve Seán Murphy's overtime, FS-01 on Monday",
     joined:[["idcard","Clocked in 06:57 and out at 21:05"], ["excel","Supervisor's timesheet: 14 h, signed, late relief"],
             ["planet","Holds 11.5 h for the shift"], ["m365","Seán emailed HR asking why"]],
     primary:{label:"Approve", done:"Approved"}, secondary:{label:"See the evidence", open:"a1"},
     sync:{inbox:"payq", approval:"a1"}},
    {id:"avsec", kind:"risk", title:"Review Conor Dunne's Saturday shift at AV-03",
     why:"His aviation security training lapsed on 30 November. The shift is flagged, not changed, and a renewal task is with Declan.",
     sources:["articulate","pulse"],
     primary:{label:"Open in Training", open:"go:Training:personId=p1013&qualId=avsec"}, secondary:{label:"Ask", ask:"Who needs a training review this week?"},
     sync:{inbox:"avsec"}}
  ],

  /* Everything else that happened, one area each, always in this order:
     inbox | messages | money | customers | operations. Reword titles and summaries; keep the ids.
     summary: the gist in one or two sentences. numbers: optional, what moved off its normal
     (tone up = good, down = bad; spark = recent shape, oldest first, 0 to 1).
     items: what happened, explained. Each has who (a person, company or system), at (when),
     tag [label, tone], title, text (what happened), note (why it matters, or what Pulse did),
     source, and at most one action. person = a key in calendarData.js CAL_PEOPLE for the avatar,
     otherwise initials + tint, otherwise the source's own badge.
     tone: ok | warn | bad | accent | neutral */
  areas: [
    {id:"inbox", title:"HR inbox", tab:"Inbox", sources:["m365"],
     summary:"Four emails to HR since yesterday evening. One is a pay query linked to this morning's overtime; the HR Administration Agent drafted every reply and sent none.",
     footer:"Every draft waits for Sinéad to edit and send. Nothing goes out on its own.",
     items:[
       {id:"e-sean", who:"Seán Murphy", org:"FS-01", initials:"SM", tint:"#e6c78a", at:"07:45", tag:["Pay query","warn"],
        title:"Monday hours on my pay preview",
        text:"His preview shows 11.5 hours for Monday, but he stayed until 9pm because his relief was late.",
        note:"Logged as HR-2026-0418 for Sinéad and linked to the shift. The reply is drafted and waits on the overtime decision.",
        action:{label:"Open the case", open:"go:HR:caseId=c418"}, source:"m365"},
       {id:"e-aishling", who:"Aishling Quinn", org:"DC-01", initials:"AQ", tint:"#a8e0c0", at:"Yesterday", tag:["Letter","neutral"],
        title:"Employment confirmation for a mortgage",
        text:"Asks for a letter confirming her role, start date and contracted hours.",
        note:"Letter drafted from her record. Sinéad approves and sends it.", source:"m365"},
       {id:"e-grainne", who:"Gráinne O'Neill", org:"PH-01", initials:"GO", tint:"#c8b4f0", at:"Yesterday", tag:["Training","neutral"],
        title:"First aid refresher dates",
        text:"Asks which dates suit for her refresher before her certificate expires on 18 December.",
        note:"A two-day booking for {in:5} and {in:6} is in Approvals.",
        action:{label:"See the booking", open:"a4"}, source:"m365"},
       {id:"e-michael", who:"Michael Tierney", org:"DC-05", initials:"MT", tint:"#9fd6f0", at:"06:30", tag:["Absence","neutral"],
        title:"Sick leave certificate",
        text:"Certificate covers Wednesday to Friday. Filed on his record as HR-2026-0412.",
        note:"Ciara opened his DC-05 night shift at 06:41.", source:"m365"}
     ]},

    {id:"messages", title:"Supervisors and sites", tab:"Supervisors", sources:["m365"],
     summary:"A supervisor confirmation came back and one client asked for an extra post. Nothing is waiting on a supervisor except Tomasz Nowak's clock-out.",
     items:[
       {id:"c-av01", who:"AV-01 supervisor", initials:"A1", tint:"#9fd6f0", at:"Tue 08:06", tag:["Confirmed","ok"],
        title:"Aoife Brennan was on post Monday night",
        text:"Aoife forgot her badge. She signed the control room sheet at 18:57 and was on post all night.",
        note:"The fix is ready in Attendance: a manual clock-in beside the original record.", source:"m365"},
       {id:"c-dc02", who:"DC-02 client contact", initials:"D2", tint:"#c8b4f0", at:"Yesterday", tag:["Ad hoc","accent"],
        title:"One extra officer on Thursday night",
        text:"The client asked for an additional post from 19:00 to 07:00 on {in:1}.",
        note:"Roster Assistant proposes Fiona Byrne. It is in Approvals.",
        action:{label:"See the proposal", open:"a2"}, source:"m365"},
       {id:"c-dc03", who:"DC-03 supervisor", initials:"D3", tint:"#e2a08c", at:"Not yet", tag:["To ask","warn"],
        title:"When was Tomasz Nowak relieved on Tuesday?",
        text:"He clocked in at 06:54 and no clock-out followed. A message to the supervisor is drafted, not sent.",
        action:{label:"Open in Attendance", open:"go:Attendance:shiftId=sh-dc-03-1d0"}, sync:{inbox:"clock"}, source:"m365"}
     ]},

    {id:"money", title:"Payroll", tab:"Payroll", sources:["planet","excel","idcard"],
     summary:"Week 50 is 94% ready: 162 of 172 lines agree across roster, clocks, timesheet and Planet. Ten are held back with exceptions. Nothing here runs payroll.",
     numbers:[
       {label:"Lines verified", value:"162 of 172", delta:"94%", tone:"up", note:"all four sources agree", source:"planet",
        spark:[.5,.56,.6,.66,.7,.74,.8,.86,.94]},
       {label:"Planet corrections", value:"3", delta:"for Niall", tone:"down", note:"hours or rate differ", source:"planet",
        spark:[.4,.5,.6,.5,.44,.4,.36,.3,.3]}
     ],
     items:[
       {id:"m-batch", who:"PB-2026-50", at:"07:48", tag:["In preparation","neutral"],
        title:"Week 50 batch, pay date Friday 18 December",
        text:"Niall submits the verified lines at Thursday's cut-off. Final approval is you or Eoin.",
        action:{label:"Payroll readiness", ask:"Show payroll readiness"}, source:"planet"},
       {id:"m-planet", who:"Planet", at:"07:45", tag:["To correct","warn"],
        title:"Three Planet records differ",
        text:"Seán Murphy and Niamh Kelly have the wrong hours, and the AV-02 rate is €16.50 instead of €17.50 for Lukas Schmidt.",
        note:"Listed for Niall to correct in Planet. Pulse never writes to it.",
        action:{label:"See the list", open:"a5"}, source:"planet"},
       {id:"m-sheets", who:"Site timesheets", at:"07:40", tag:["12 of 13","ok"],
        title:"Tuesday's workbooks are in",
        text:"Twelve sites uploaded on time. AV-03 usually lands by 10:00.", source:"excel"}
     ]},

    {id:"customers", title:"Sites", tab:"Sites", sources:["pulse"],
     summary:"All 13 sites are running. Two have something open this week: DC-05 tonight and the DC-02 ad hoc post on {in:1}.",
     numbers:[
       {label:"Sites fully covered", value:"9 of 13", delta:"this week", tone:"up", note:"every shift staffed", source:"pulse",
        spark:[.6,.62,.6,.66,.7,.68,.7,.72,.7]}
     ],
     items:[
       {id:"s-dc05", who:"DC-05", at:"19:00", tag:["Open","warn"],
        title:"Wednesday night is open",
        text:"Sick leave cover. Joe Bloggs proposed.",
        action:{label:"Review cover", open:"go:Rostering:shiftId=sh-dc-05-2n2"}, source:"pulse"},
       {id:"s-av03", who:"AV-03", at:"{in:3}", tag:["Review","warn"],
        title:"Saturday day shift flagged",
        text:"Conor Dunne's aviation security evidence lapsed on 30 November.", source:"pulse"},
       {id:"s-ph02", who:"PH-02", at:"{in:3}", tag:["Open","neutral"],
        title:"Saturday day shift open",
        text:"The rostered officer moved to the day pattern at PH-01. Cover is not urgent yet.", source:"pulse"}
     ]},

    {id:"operations", title:"Coverage and attendance", tab:"Coverage", sources:["pulse","idcard"],
     summary:"Week 50 is 99.2% covered, 619 of 624 shifts. Monday and Tuesday matched cleanly apart from 10 exceptions, each explained with its evidence.",
     numbers:[
       {label:"Coverage", value:"99.2%", delta:"619 of 624", tone:"up", note:"5 shifts open", source:"pulse",
        spark:[.6,.62,.66,.64,.7,.72,.7,.76,.8]},
       {label:"Attendance exceptions", value:"10", delta:"−6 on week 49", tone:"up", note:"Monday and Tuesday", source:"idcard",
        spark:[.8,.76,.7,.72,.66,.6,.56,.5,.46]}
     ],
     items:[
       {id:"o-clocks", who:"ID card clocks", at:"07:30", tag:["168 matched","ok"],
        title:"Tuesday's swipes imported",
        text:"168 shifts match the roster. The 10 exceptions are listed in Attendance with a proposed fix each.",
        action:{label:"Show exceptions", ask:"Show attendance exceptions"}, source:"idcard"},
       {id:"o-roster", who:"Ciara Doyle", person:"ciara", at:"06:41", tag:["Amended","neutral"],
        title:"DC-05 Wednesday night opened",
        text:"Michael Tierney removed on certified sick leave. The amendment is kept on the shift.", source:"pulse"},
       {id:"o-training", who:"Training", at:"07:15", tag:["14 flagged","warn"],
        title:"99.8% of training is current",
        text:"Fourteen officers have something expiring or missing. One of them is rostered on a shift that needs a review.",
        note:"Gráinne O'Neill's first aid expires on 18 December; her refresher is in Approvals.", source:"articulate"}
     ]}
  ],

  /* who = a person key in calendarData.js (CAL_PEOPLE). state: in | free | out | stretched */
  team: {
    summary: "HQ is in. Eoin is out of the office today.",
    people: [
      {who:"ciara", state:"stretched", note:"Covering DC-05 tonight and the DC-02 post {in:1}."},
      {who:"niall", state:"in", note:"Week 50 lines before Thursday's cut-off."},
      {who:"sinead", state:"in", note:"Seán Murphy's pay query is hers."},
      {who:"declan", state:"in", note:"Conor Dunne's AvSec renewal."}
    ]
  },

  /* Agents overnight: id = an agent in AGENT_DEFS (data.js), mins = work it saved */
  agents: [
    {id:"attendance", did:"Matched Monday and Tuesday's clocks. Explained 10 exceptions and changed no records.", mins:45},
    {id:"payroll", did:"Verified 162 of 172 lines and listed 3 Planet records for Niall.", mins:40},
    {id:"roster", did:"Ranked the relief pool for DC-05 tonight. Proposed Joe Bloggs; assigned nobody.", mins:20},
    {id:"hradmin", did:"Logged Seán Murphy's pay query and drafted a reply. Sent nothing.", mins:15}
  ],

  clear: ["rest rules", "48 h weeks", "backups", "every simulated import"],

  /* The voice note. Written for the ear: numbers the way people say them.
     target = a needs id, an area id, or headline | coming | agents | clear.
     {coming} is spoken from the calendar. Lines for needs already handled are skipped. */
  voice: {
    lang: ["en-IE", "en-GB", "en-AU", "en-US"],
    rate: 1,
    script: [
      {target:"headline", text:"Good morning {owner}. Here's your operations briefing for {today}. Three things need you: cover for DC-05 tonight, Seán Murphy's overtime, and a review of Conor Dunne's Saturday shift."},
      {target:"cover", text:"First, DC-05. Michael Tierney is out sick to Friday, so tonight's night shift is open from seven. The Roster Assistant says Joe Bloggs is the best fit. He's free, he has no hours this week, and his evidence for the site is current. Nobody's assigned until someone confirms it."},
      {target:"payq", text:"Second, Seán Murphy. He stayed until five past nine on Monday at FS-01 because his relief was late. The card reader, the supervisor's timesheet and his own email all agree, but Planet only has eleven and a half hours. Approve the overtime and his line goes through."},
      {target:"avsec", text:"Third, Conor Dunne. His aviation security training lapsed on the thirtieth of November, and he's down for AV-03 on Saturday. The shift is flagged, not changed. Declan has the renewal."},
      {target:"inbox", text:"In the HR inbox, four emails. Seán's pay query, a mortgage letter for Aishling Quinn, Gráinne asking about her first aid refresher, and Michael's sick cert. Every reply is drafted. None are sent."},
      {target:"messages", text:"From the sites. The AV-01 supervisor confirmed Aoife was on post Monday night. DC-02 want an extra officer on {in:1} night, and Fiona Byrne is proposed. And we still need the DC-03 supervisor to say when Tomasz Nowak was relieved."},
      {target:"money", text:"On payroll. Week fifty is ninety-four percent ready. A hundred and sixty-two of a hundred and seventy-two lines agree across all four sources. Ten are held back, and three Planet records need Niall to correct them."},
      {target:"customers", text:"On sites. All thirteen are running. DC-05 tonight and the DC-02 post on {in:1} are the two to watch."},
      {target:"operations", text:"On coverage. Ninety-nine point two percent of the week is covered, six hundred and nineteen of six hundred and twenty-four shifts. Ten attendance exceptions on Monday and Tuesday, six fewer than last week."},
      {target:"coming", text:"{coming}"},
      {target:"agents", text:"Overnight the agents put in about two hours. Clocks matched, payroll lines verified, cover ranked for DC-05 and a reply drafted for Seán. They proposed everything and changed nothing."},
      {target:"clear", text:"Everything else checked out: rest rules, weekly hours and every simulated import. That's you sorted, {owner}."}
    ]
  }
};
