/* The ICTS demo dataset. Deterministic: the same records every load.
   13 fictional sites, 224 fictional security officers (206 site-based, 18 in the relief pool),
   the week of Monday 7 December 2026. Data is "as of" Wednesday 9 December, 08:00.
   Nothing here is real ICTS data: names, sites, rates and hours are demonstration assumptions. */
import {
  DAY, rng, hash, type Db, type Person, type Qual, type Site, type Shift, type Clock, type Case, type Task,
  type ImportRun, type Audit, type Sector, type Division, type Avail, type QualRecord, type UnmatchedRecord,
  minToIso, isoToMin,
} from "./model";

export const SEED_NOW = 2 * DAY + 8 * 60; // Wed 9 Dec 08:00
const CUT0 = 2 * DAY + 7 * 60 + 30; // imports ran to Wed 07:30

/* ── qualifications ───────────────────────────────────────────────────── */
export const QUALS: Qual[] = [
  { id: "psa", name: "PSA licence (static guarding)", short: "PSA", validityMonths: 36, source: "Licence record", appliesTo: "all" },
  { id: "induction", name: "ICTS induction", short: "Induction", validityMonths: 0, source: "Articulate 360", appliesTo: "all" },
  { id: "dp", name: "Data protection awareness", short: "Data prot.", validityMonths: 24, source: "Articulate 360", appliesTo: "all" },
  { id: "manual", name: "Manual handling", short: "Manual h.", validityMonths: 36, source: "Classroom", appliesTo: "all" },
  { id: "dcaccess", name: "Data centre site induction", short: "DC induction", validityMonths: 12, source: "Articulate 360", appliesTo: ["Data centre"] },
  { id: "avsec", name: "Aviation security training", short: "AvSec", validityMonths: 12, source: "Certificate", appliesTo: ["Aviation"] },
  { id: "ofa", name: "Occupational first aid", short: "First aid", validityMonths: 24, source: "Certificate", appliesTo: ["Pharmaceutical"] },
  { id: "gdp", name: "GMP and GDP awareness", short: "GMP/GDP", validityMonths: 12, source: "Articulate 360", appliesTo: ["Pharmaceutical"] },
  { id: "fire", name: "Fire warden", short: "Fire warden", validityMonths: 24, source: "Classroom", appliesTo: ["Financial services", "Corporate office"] },
];
const BASE_QUALS = ["psa", "induction", "dp", "manual"];
const SECTOR_QUALS: Record<Sector, string[]> = {
  "Data centre": ["dcaccess"],
  Aviation: ["avsec"],
  Pharmaceutical: ["ofa", "gdp"],
  "Financial services": ["fire"],
  "Corporate office": ["fire"],
};

/* ── sites: anonymous identifiers only ────────────────────────────────── */
type SiteDef = [code: string, sector: Sector, division: Division, region: string, day: number, night: number, officers: number];
const SITE_DEFS: SiteDef[] = [
  ["DC-01", "Data centre", "Corporate", "Dublin region", 4, 3, 16],
  ["DC-02", "Data centre", "Corporate", "Dublin region", 4, 3, 15],
  ["DC-03", "Data centre", "Corporate", "Dublin region", 4, 3, 16],
  ["DC-04", "Data centre", "Corporate", "Leinster region", 4, 3, 15],
  ["DC-05", "Data centre", "Corporate", "Leinster region", 4, 3, 15],
  ["DC-06", "Data centre", "Corporate", "Leinster region", 4, 3, 15],
  ["PH-01", "Pharmaceutical", "Corporate", "Munster region", 3, 2, 12],
  ["PH-02", "Pharmaceutical", "Corporate", "Munster region", 3, 2, 12],
  ["FS-01", "Financial services", "Corporate", "Dublin region", 3, 1, 10],
  ["CO-01", "Corporate office", "Corporate", "Dublin region", 2, 1, 8],
  ["AV-01", "Aviation", "Aviation", "Dublin region", 6, 4, 24],
  ["AV-02", "Aviation", "Aviation", "Dublin region", 6, 4, 24],
  ["AV-03", "Aviation", "Aviation", "West region", 6, 4, 24],
];
const SECTOR_NAME: Record<Sector, string> = {
  "Data centre": "Data centre",
  Pharmaceutical: "Pharmaceutical site",
  "Financial services": "Financial services site",
  "Corporate office": "Corporate office",
  Aviation: "Aviation site",
};

/* ── names ────────────────────────────────────────────────────────────── */
const FIRST = ["Aidan","Aisling","Amy","Andrius","Anna","Barry","Brian","Bronagh","Caoimhe","Cathal","Chidi","Ciarán","Clodagh","Colm","Daniel","David","Deirdre","Dermot","Dylan","Eamon","Eilís","Emeka","Enda","Eoghan","Fearghal","Fionn","Gareth","Gavin","Gerard","Hannah","Ioana","Jakub","James","Jason","John","Karen","Karl","Katarzyna","Keith","Laura","Liam","Lorcan","Louise","Mairéad","Marcin","Mark","Matthew","Mary","Michał","Mícheál","Muireann","Neil","Nuala","Oisín","Olu","Orla","Pádraig","Patrick","Peter","Piotr","Rafael","Rónán","Ross","Ruairí","Saoirse","Shauna","Siobhán","Stephen","Tadhg","Thomas","Tomás","Una","Vytautas","Wiktoria","Yvonne","Zofia","Declan","Edel","Fiachra","Gintaras","Hugh","Ifeoma","Joanne","Kieran","Lucia","Malachy","Nikola","Owen","Rory","Sinead","Tiago","Vivienne"];
const LAST = ["Ahern","Barrett","Begley","Boland","Bowe","Brady","Breen","Burke","Cahill","Carey","Clancy","Coakley","Coffey","Collins","Conlon","Connolly","Corcoran","Costello","Coughlan","Cronin","Crowley","Cullen","Daly","Deasy","Delaney","Dempsey","Devlin","Dolan","Donnelly","Dowling","Duffy","Egan","Farrell","Fennelly","Finnegan","Flood","Foley","Furlong","Geraghty","Gleeson","Grogan","Hanlon","Harte","Healy","Hegarty","Hennessy","Hogan","Horgan","Keane","Keegan","Kenny","Keogh","Lally","Lawlor","Lynch","Madden","Maher","Malone","McCarthy","McGrath","McKenna","Moloney","Mooney","Moriarty","Mulcahy","Nolan","O'Connor","O'Donnell","O'Hara","O'Leary","O'Mahony","O'Shea","O'Sullivan","Phelan","Power","Quigley","Rafferty","Redmond","Regan","Sheehan","Sheridan","Slattery","Tobin","Tracey","Twomey","Walsh","Ward","Kowalski","Wiśniewski","Petrauskas","Popescu","Silva","Adeyemi","Okonkwo","Novak","Santos"];

/* Named people the scenarios depend on. key → [first, last, siteCode|null(relief), rate] */
const NAMED: Record<string, [string, string, string | null, number]> = {
  joe: ["Joe", "Bloggs", null, 17],
  tomasz: ["Tomasz", "Nowak", "DC-03", 17],
  aoife: ["Aoife", "Brennan", "AV-01", 17.5],
  sean: ["Seán", "Murphy", "FS-01", 17.5],
  kevin: ["Kevin", "O'Brien", "DC-01", 17],
  niamh: ["Niamh", "Kelly", "PH-01", 17],
  paul: ["Paul", "Byrne", "DC-06", 16.5],
  darren: ["Darren", "Fitzpatrick", "DC-06", 16.5],
  lukas: ["Lukas", "Schmidt", "AV-02", 17.5],
  emma: ["Emma", "Doyle", "CO-01", 16.5],
  jamie: ["Jamie", "Whelan", "DC-02", 16.5],
  rachel: ["Rachel", "Moran", "PH-02", 17],
  grainne: ["Gráinne", "O'Neill", "PH-01", 17],
  conor: ["Conor", "Dunne", "AV-03", 17.5],
  michael: ["Michael", "Tierney", "DC-05", 17],
  ruth: ["Ruth", "Gallagher", "DC-04", 16.5],
  aishling: ["Aishling", "Quinn", "DC-01", 16.5],
  fiona: ["Fiona", "Byrne", null, 17],
  markk: ["Mark", "Kinsella", null, 17],
  adebayo: ["Adebayo", "Okafor", null, 16.5],
  lisa: ["Lisa", "Carroll", null, 16.5],
  shane: ["Shane", "Kenny", null, 17],
};
export const P: Record<string, string> = {}; // named key → person id (filled during seeding)

const pid = (n: number) => "p" + (1000 + n);

function addMonths(iso: string, m: number) {
  const [y, mo, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, mo - 1 + m, Math.min(d, 28)));
  return dt.toISOString().slice(0, 10);
}

export function buildSeed(): Db {
  const r = rng(20261207);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];

  /* sites */
  const sites: Site[] = SITE_DEFS.map(([code, sector, division, region, day, night]) => ({
    id: "s-" + code.toLowerCase(),
    code,
    name: SECTOR_NAME[sector] + " " + code,
    division,
    sector,
    region,
    posts: { day, night },
    requires: BASE_QUALS.concat(SECTOR_QUALS[sector]),
    supervisorId: "",
    docs: [
      { name: "Assignment instructions " + code + " (v4)", kind: "Word", updated: "2026-10-14" },
      { name: "Post orders summary " + code, kind: "PDF", updated: "2026-09-02" },
      { name: "Site timesheet " + code + " week 50", kind: "Excel", updated: "2026-12-09" },
    ],
  }));
  const siteByCode = (c: string) => sites.find((s) => s.code === c)!;

  /* people */
  const people: Person[] = [];
  const used = new Set<string>();
  let n = 0;
  const mk = (first: string, last: string, site: Site | null, rate: number, role: Person["role"]): Person => {
    const id = pid(n++);
    used.add(first + " " + last);
    const contract = site ? (r() < 0.82 ? "Full-time, 48 h average" : "Part-time, 36 h") : "Relief, flexible hours";
    const pattern = !site ? "Relief cover" : role === "Site supervisor" ? "Days, Mon to Fri" : pick(["4 on 4 off", "4 on 4 off", "Days", "Nights", "Rotating days and nights"]);
    const startYear = 2012 + Math.floor(r() * 14);
    return {
      id,
      ref: "ICT-" + (10230 + n * 7),
      first,
      last,
      name: first + " " + last,
      initials: (first[0] + last.replace(/^O'/, "")[0]).toUpperCase(),
      role,
      division: site ? site.division : "Corporate",
      siteId: site ? site.id : null,
      relief: !site,
      contract,
      contractHours: contract.startsWith("Part") ? 36 : 48,
      rate,
      pattern,
      startDate: startYear + "-" + String(1 + Math.floor(r() * 12)).padStart(2, "0") + "-" + String(1 + Math.floor(r() * 27)).padStart(2, "0"),
      availability: ["available", "available", "available", "available", "available", "available", "available"],
      quals: {},
      badge: String(30000 + Math.floor(r() * 9000)),
    };
  };
  const named: Record<string, Person> = {};
  Object.entries(NAMED).forEach(([key, [first, last, code, rate]]) => {
    const p = mk(first, last, code ? siteByCode(code) : null, rate, code ? "Security officer" : "Relief officer");
    named[key] = p;
    P[key] = p.id;
    people.push(p);
  });
  named.joe.startDate = "2023-03-13";
  named.joe.contract = "Relief, flexible hours";
  const uniqueName = () => {
    for (;;) {
      const nm = pick(FIRST) + " " + pick(LAST);
      if (!used.has(nm)) return nm.split(" ");
    }
  };
  SITE_DEFS.forEach(([code, , , , , , officers]) => {
    const site = siteByCode(code);
    const have = people.filter((p) => p.siteId === site.id).length;
    for (let i = have; i < officers; i++) {
      const [f, l] = uniqueName();
      const role: Person["role"] = i === have ? "Site supervisor" : r() < 0.18 ? "Senior security officer" : "Security officer";
      const rate = role === "Site supervisor" ? 19.5 : role === "Senior security officer" ? 18 : pick([16.5, 16.5, 17, 17, 17.5]);
      const p = mk(f, l, site, rate, role);
      people.push(p);
      if (role === "Site supervisor") site.supervisorId = p.id;
    }
  });
  const reliefNow = people.filter((p) => p.relief).length;
  for (let i = reliefNow; i < 18; i++) {
    const [f, l] = uniqueName();
    people.push(mk(f, l, null, pick([16.5, 17, 17]), "Relief officer"));
  }

  /* availability and leave */
  const setLeave = (p: Person, from: number, to: number, type: string) => {
    p.leave = { from, to, type };
    for (let d = from; d <= to; d++) if (d >= 0 && d < 7) p.availability[d] = "leave";
  };
  setLeave(named.niamh, 2, 3, "Sick leave (certified)");
  setLeave(named.michael, 2, 4, "Sick leave (certified)");
  setLeave(named.lisa, 2, 6, "Annual leave");
  const siteOfficers = people.filter((p) => !p.relief && p.role !== "Site supervisor" && !Object.values(named).includes(p));
  for (let i = 0; i < 9; i++) {
    const p = siteOfficers[Math.floor(r() * siteOfficers.length)];
    if (p.leave) continue;
    const from = Math.floor(r() * 5);
    setLeave(p, from, from + 1 + Math.floor(r() * 2), "Annual leave");
  }
  // Generic relief officers are committed elsewhere on Thursday, so the ad hoc cover request
  // on Thursday night is answered from the named relief officers.
  people.filter((p) => p.relief && !Object.values(named).includes(p)).forEach((p) => {
    p.availability[3] = "unavailable";
  });
  named.darren.availability[0] = "unavailable"; // not rostered Monday; he swapped in by phone
  named.darren.availability[1] = "unavailable";
  named.joe.availability[3] = "unavailable"; // resting after Wednesday night

  /* qualifications: dates relative to Wed 9 Dec 2026 */
  const TODAY = isoToMin("2026-12-09");
  people.forEach((p) => {
    const site = p.siteId ? sites.find((s) => s.id === p.siteId)! : null;
    const need = site ? site.requires : BASE_QUALS.concat(["dcaccess", "avsec"]);
    need.forEach((qid) => {
      const q = QUALS.find((x) => x.id === qid)!;
      const monthsAgo = q.validityMonths ? Math.floor(r() * (q.validityMonths - 2)) + 1 : Math.floor(r() * 60) + 3;
      const completed = addMonths("2026-12-09", -monthsAgo);
      const rec: QualRecord = {
        completed,
        expires: q.validityMonths ? addMonths(completed, q.validityMonths) : undefined,
        evidence: q.source === "Articulate 360" ? "Articulate 360 completion export" : q.source === "Licence record" ? "Licence card copy (PDF)" : "Certificate (PDF)",
        source: q.source,
      };
      p.quals[qid] = rec;
    });
  });
  // A small, realistic number of near-expiry records across the workforce.
  const pool = people.filter((p) => !Object.values(named).includes(p));
  for (let i = 0; i < 11; i++) {
    const p = pool[Math.floor(r() * pool.length)];
    const ids = Object.keys(p.quals).filter((k) => QUALS.find((q) => q.id === k)!.validityMonths);
    const qid = ids[Math.floor(r() * ids.length)];
    const days = 6 + Math.floor(r() * 24);
    p.quals[qid].expires = minToIso(TODAY + days * DAY);
  }
  // Scenario E: Gráinne's first aid certificate expires on Friday 18 December.
  named.grainne.quals.ofa = { completed: "2024-12-18", expires: "2026-12-18", evidence: "Certificate (PDF)", source: "Certificate" };
  // Conor's aviation security refresher lapsed on 30 November.
  named.conor.quals.avsec = { completed: "2025-11-30", expires: "2026-11-30", evidence: "Certificate (PDF)", source: "Certificate" };
  // Adebayo has no data centre induction on file.
  delete named.adebayo.quals.dcaccess;
  // Joe is fully current.
  ["psa", "induction", "dp", "manual", "dcaccess", "avsec"].forEach((qid) => {
    const q = QUALS.find((x) => x.id === qid)!;
    named.joe.quals[qid] = { completed: "2026-03-20", expires: q.validityMonths ? addMonths("2026-03-20", q.validityMonths) : undefined, evidence: qid === "psa" ? "Licence card copy (PDF)" : "Articulate 360 completion export", source: q.source };
  });

  /* ── roster ─────────────────────────────────────────────────────────── */
  const shifts: Shift[] = [];
  sites.forEach((site) => {
    for (let d = 0; d < 7; d++) {
      (["day", "night"] as const).forEach((kind) => {
        const count = site.posts[kind];
        for (let i = 0; i < count; i++) {
          const start = d * DAY + (kind === "day" ? 7 * 60 : 19 * 60);
          shifts.push({
            id: "sh-" + site.code.toLowerCase() + "-" + d + kind[0] + i,
            siteId: site.id, day: d, kind, start, end: start + 720,
            personId: null, state: "published", amendments: [],
          });
        }
      });
    }
  });
  const sid = (code: string, d: number, kind: "d" | "n", i = 0) => "sh-" + code.toLowerCase() + "-" + d + kind + i;
  const shiftById = (id: string) => shifts.find((s) => s.id === id)!;
  const load: Record<string, Shift[]> = {};
  const canTake = (p: Person, s: Shift) => {
    if (p.availability[s.day] !== "available") return false;
    const mine = load[p.id] || [];
    if (mine.length >= 4) return false;
    return mine.every((m) => m.end + 11 * 60 <= s.start || s.end + 11 * 60 <= m.start);
  };
  const place = (p: Person, s: Shift) => {
    s.personId = p.id;
    (load[p.id] = load[p.id] || []).push(s);
  };
  // Pinned placements the scenarios depend on.
  const pins: [string, string][] = [
    ["tomasz", sid("DC-03", 1, "d")],
    ["aoife", sid("AV-01", 0, "n")],
    ["sean", sid("FS-01", 0, "d")],
    ["kevin", sid("DC-01", 1, "n")],
    ["niamh", sid("PH-01", 1, "d")],
    ["paul", sid("DC-06", 0, "n")],
    ["lukas", sid("AV-02", 1, "d")],
    ["emma", sid("CO-01", 0, "d")],
    ["jamie", sid("DC-02", 0, "n")],
    ["rachel", sid("PH-02", 1, "n")],
    ["grainne", sid("PH-01", 4, "d")],
    ["conor", sid("AV-03", 5, "d")],
    ["ruth", sid("DC-04", 2, "d")],
    ["fiona", sid("DC-04", 0, "d", 3)],
    ["markk", sid("DC-01", 0, "d", 3)],
    ["markk", sid("DC-02", 1, "d", 3)],
    ["markk", sid("AV-01", 5, "d", 5)],
    ["markk", sid("AV-02", 6, "d", 5)],
    ["adebayo", sid("AV-01", 1, "d", 5)],
    ["shane", sid("DC-03", 3, "d", 3)],
  ];
  pins.forEach(([k, id]) => place(named[k], shiftById(id)));
  const reserved = new Set(["joe", "fiona", "markk", "adebayo", "lisa", "shane"].map((k) => named[k].id));
  // Fill every post from the home site first, preferring whoever has worked least, then relief.
  const order = shifts.slice().sort((a, b) => a.start - b.start);
  order.forEach((s) => {
    if (s.personId) return;
    const cands = people
      .filter((p) => p.siteId === s.siteId && canTake(p, s))
      .filter((p) => !(p.role === "Site supervisor" && s.kind === "night"))
      .filter((p) => !(p.pattern === "Days" && s.kind === "night") && !(p.pattern === "Nights" && s.kind === "day"));
    cands.sort((a, b) => (load[a.id]?.length || 0) - (load[b.id]?.length || 0) || hash(a.id + s.id) - hash(b.id + s.id));
    if (cands[0]) return place(cands[0], s);
    const relief = people.filter((p) => p.relief && !reserved.has(p.id) && canTake(p, s));
    relief.sort((a, b) => (load[a.id]?.length || 0) - (load[b.id]?.length || 0) || hash(a.id + s.id) - hash(b.id + s.id));
    if (relief[0]) place(relief[0], s);
  });
  // Paul and Darren: Darren must be free on Monday night for the swap to read true.
  // Open posts the demo needs.
  const open = (id: string, reason: string) => {
    const s = shiftById(id);
    if (s.personId) load[s.personId] = (load[s.personId] || []).filter((x) => x !== s);
    s.personId = null;
    s.openReason = reason;
  };
  open(sid("DC-05", 2, "n", 2), "Officer on certified sick leave, Wednesday to Friday");
  open(sid("AV-01", 4, "n", 3), "Annual leave approved after the roster was issued");
  open(sid("PH-02", 5, "d", 2), "Officer moved to the day pattern at PH-01");
  open(sid("DC-04", 6, "n", 1), "Annual leave approved on 3 December");
  // Scenario C: an ad hoc extra post requested for Thursday night at DC-02.
  shifts.push({
    id: "sh-dc-02-3n-adhoc", siteId: siteByCode("DC-02").id, day: 3, kind: "night",
    start: 3 * DAY + 19 * 60, end: 3 * DAY + 31 * 60, personId: null, state: "published",
    adhoc: { reason: "Client requested one extra officer for planned maintenance works", requestedBy: "DC-02 site supervisor", at: 2 * DAY + 7 * 60 + 12 },
    openReason: "Ad hoc request, not yet staffed", amendments: [],
  });
  // Amendment history on a few published shifts.
  const amend = (id: string, at: number, by: string, text: string) => shiftById(id).amendments.push({ at, by, text });
  amend(sid("DC-05", 2, "n", 2), 2 * DAY + 6 * 60 + 41, "Ciara Doyle", "Michael Tierney removed: certified sick leave to Friday");
  amend(sid("AV-01", 4, "n", 3), 1 * DAY + 15 * 60 + 5, "Ciara Doyle", "Officer removed: annual leave approved");
  amend(sid("PH-01", 1, "d"), 1 * DAY + 15 * 60 + 20, "PH-01 supervisor", "Niamh Kelly went home unwell at 15:10. Cover arranged from the day team.");

  /* ── clock records that differ from the normal pattern ──────────────── */
  const cid = (s: string, k: string) => "ck-" + s + "-" + k;
  const ck = (shift: Shift, person: Person, at: number, dir: "in" | "out", k: string, reader?: string): Clock => {
    const site = sites.find((x) => x.id === shift.siteId)!;
    return { id: cid(shift.id, k), personId: person.id, siteId: site.id, at, dir, source: "ID card", reader: reader || site.code + (dir === "in" ? "-GATE-01" : "-GATE-02") };
  };
  const S = (id: string) => shiftById(id);
  const clockOverride: Record<string, Clock[]> = {};
  const e1 = S(sid("DC-03", 1, "d")); clockOverride[e1.id] = [ck(e1, named.tomasz, e1.start - 6, "in", "a")];
  const e2 = S(sid("AV-01", 0, "n")); clockOverride[e2.id] = [ck(e2, named.aoife, e2.end + 3, "out", "b")];
  const e3 = S(sid("FS-01", 0, "d")); clockOverride[e3.id] = [ck(e3, named.sean, e3.start - 3, "in", "a"), ck(e3, named.sean, e3.end + 125, "out", "b")];
  const e4 = S(sid("DC-01", 1, "n")); clockOverride[e4.id] = [ck(e4, named.kevin, e4.start - 5, "in", "a"), ck(e4, named.kevin, e4.start - 3, "in", "a2"), ck(e4, named.kevin, e4.end + 2, "out", "b")];
  const e5 = S(sid("PH-01", 1, "d")); clockOverride[e5.id] = [ck(e5, named.niamh, e5.start - 2, "in", "a"), ck(e5, named.niamh, e5.start + 490, "out", "b")];
  const e6 = S(sid("DC-06", 0, "n")); clockOverride[e6.id] = [ck(e6, named.darren, e6.start - 4, "in", "a"), ck(e6, named.darren, e6.end + 5, "out", "b")];
  const e8 = S(sid("CO-01", 0, "d")); clockOverride[e8.id] = [ck(e8, named.emma, e8.start - 7, "in", "a")];
  const e9 = S(sid("DC-02", 0, "n")); clockOverride[e9.id] = [ck(e9, named.jamie, e9.start - 9, "in", "a")];
  const w1 = S(sid("DC-04", 2, "d")); clockOverride[w1.id] = [ck(w1, named.ruth, w1.start - 4, "in", "a")]; // Wed: shows on the next import

  const timesheetOverride: Db["timesheetOverride"] = {
    [e3.id]: { minutes: 840, note: "Late relief. Stayed until 21:00 on my instruction." },
    [e5.id]: { minutes: 490, note: "Went home unwell at 15:10." },
    [e6.id]: { personId: named.darren.id, note: "Darren covered for Paul (swapped by phone)." },
    [S(sid("PH-02", 1, "n")).id]: { minutes: 660, note: "" },
  };
  const planetOverride: Db["planetOverride"] = {
    [e3.id]: { hours: 11.5 },
    [e5.id]: { hours: 11.5 },
    [S(sid("AV-02", 1, "d")).id]: { rate: 16.5 },
  };

  /* ── HR cases ───────────────────────────────────────────────────────── */
  const H = (h: number, d = 2) => d * DAY + h * 60;
  const cases: Case[] = [
    { id: "c418", ref: "HR-2026-0418", type: "Pay query", personId: named.sean.id, subject: "Monday hours on my pay preview",
      message: "Hi, my pay preview shows 11.5 hours for Monday at FS-01 but I stayed until 9pm because my relief was late. The supervisor said it would be sorted. Can you check please? Seán",
      opened: H(7.75), due: H(17, 4), status: "New", assignee: "Sinéad Kavanagh", priority: "High", confidential: false,
      links: { shiftIds: [e3.id], payroll: true }, notes: [{ at: H(7.75), by: "Seán Murphy", text: "Query received by email.", kind: "employee" }] },
    { id: "c417", ref: "HR-2026-0417", type: "Employment query", personId: named.aishling.id, subject: "Employment confirmation letter for a mortgage application",
      message: "Could I get a letter confirming my employment, start date and contracted hours? The bank needs it by next week.",
      opened: H(16.5, 1), due: H(17, 7), status: "New", assignee: "Sinéad Kavanagh", priority: "Normal", confidential: false,
      links: {}, notes: [{ at: H(16.5, 1), by: "Aishling Quinn", text: "Request received through the HR mailbox.", kind: "employee" }] },
    { id: "c416", ref: "HR-2026-0416", type: "Absence", personId: named.niamh.id, subject: "Sick leave from Tuesday afternoon",
      message: "Medical certificate attached for Wednesday and Thursday.",
      opened: H(15.5, 1), due: H(12, 4), status: "In progress", assignee: "Sinéad Kavanagh", priority: "Normal", confidential: true,
      links: { shiftIds: [e5.id], payroll: true }, notes: [{ at: H(15.5, 1), by: "PH-01 supervisor", text: "Niamh went home unwell at 15:10. Cover arranged.", kind: "note" }, { at: H(9, 2) - 60, by: "Sinéad Kavanagh", text: "Medical certificate received and filed.", kind: "note" }] },
    { id: "c415", ref: "HR-2026-0415", type: "Contract", personId: named.lukas.id, subject: "Rate change from 1 December not showing on Planet",
      message: "My new contract says the rate changed on 1 December. Will this week be paid at the new rate?",
      opened: H(10, 0), due: H(17, 3), status: "In progress", assignee: "Sinéad Kavanagh", priority: "Normal", confidential: false,
      links: { shiftIds: [S(sid("AV-02", 1, "d")).id], payroll: true }, notes: [{ at: H(10, 0), by: "Lukas Schmidt", text: "Query received.", kind: "employee" }] },
    { id: "c414", ref: "HR-2026-0414", type: "Leave request", personId: named.markk.id, subject: "Annual leave, 21 to 24 December",
      message: "Requesting four days annual leave over Christmas week.",
      opened: H(12, 1), due: H(17, 5), status: "New", assignee: "Sinéad Kavanagh", priority: "Normal", confidential: false, links: {}, notes: [] },
    { id: "c413", ref: "HR-2026-0413", type: "Correspondence", personId: named.grainne.id, subject: "First aid refresher booking",
      message: "My first aid cert runs out soon. Is there a course booked for me?",
      opened: H(9, 0), due: H(17, 4), status: "In progress", assignee: "Declan Hughes", priority: "Normal", confidential: false,
      links: { qualId: "ofa" }, notes: [] },
    { id: "c412", ref: "HR-2026-0412", type: "Absence", personId: named.michael.id, subject: "Certified sick leave, Wednesday to Friday",
      message: "Certificate covers 9 to 11 December.", opened: H(6.6), due: H(12, 3), status: "In progress", assignee: "Sinéad Kavanagh",
      priority: "Normal", confidential: true, links: {}, notes: [] },
    { id: "c411", ref: "HR-2026-0411", type: "Pay query", personId: named.kevin.id, subject: "Swiped in twice on Tuesday night",
      message: "I tapped my card twice going in on Tuesday. Will that cause a problem with my hours?",
      opened: H(7.2), due: H(17, 4), status: "New", assignee: "Sinéad Kavanagh", priority: "Low", confidential: false,
      links: { shiftIds: [e4.id], payroll: true }, notes: [] },
    { id: "c410", ref: "HR-2026-0410", type: "General", personId: named.darren.id, subject: "Shift swaps arranged by phone",
      message: "Supervisor note: Darren and Paul swapped Monday night without telling the roster office.",
      opened: H(8, 1), due: H(17, 6), status: "New", assignee: "Sinéad Kavanagh", priority: "Low", confidential: false,
      links: { shiftIds: [e6.id] }, notes: [] },
    { id: "c409", ref: "HR-2026-0409", type: "Leave request", personId: named.lisa.id, subject: "Annual leave, 9 to 13 December",
      message: "Approved leave for this week.", opened: H(10, -7), due: H(17, -2), status: "Resolved", assignee: "Sinéad Kavanagh",
      priority: "Normal", confidential: false, links: {}, notes: [], outcome: "Approved by Ciara Doyle on 2 December." },
    { id: "c408", ref: "HR-2026-0408", type: "General", personId: named.adebayo.id, subject: "Payslip copies for the last three months",
      message: "Could I get copies of my last three payslips for a tenancy application?",
      opened: H(14, 0), due: H(17, 4), status: "In progress", assignee: "Sinéad Kavanagh", priority: "Low", confidential: false, links: {}, notes: [] },
    { id: "c407", ref: "HR-2026-0407", type: "Contract", personId: named.joe.id, subject: "Relief contract renewal paperwork",
      message: "Signed relief contract returned.", opened: H(11, -3), due: H(17, -1), status: "Resolved", assignee: "Sinéad Kavanagh",
      priority: "Low", confidential: false, links: {}, notes: [], outcome: "Signed contract filed on Joe Bloggs' personnel record." },
  ];

  const tasks: Task[] = [
    { id: "t1", title: "Collect week 50 timesheet from AV-03", detail: "Workbook not yet uploaded for Wednesday.", siteId: siteByCode("AV-03").id, due: H(12), status: "Open", source: "Attendance", owner: "Niall Brennan", created: H(7.5) },
    { id: "t2", title: "Renew aviation security training: Conor Dunne", detail: "Lapsed on 30 November. Rostered at AV-03 on Saturday.", personId: named.conor.id, qualId: "avsec", due: H(17, 4), status: "Open", source: "Training", owner: "Declan Hughes", created: H(6, 1) },
    { id: "t3", title: "Data centre induction for Adebayo Okafor", detail: "No completion on the Articulate 360 export.", personId: named.adebayo.id, qualId: "dcaccess", due: H(17, 6), status: "Open", source: "Training", owner: "Declan Hughes", created: H(9, 0) },
  ];

  /* ── imports, unmatched records, audit ──────────────────────────────── */
  const imports: ImportRun[] = [
    { id: "im-art-49", source: "articulate", at: H(6, 0), file: "Articulate360_completions_2026-12-07.csv", records: 312, matched: 309, duplicates: 3, unmatched: 0, errors: 0, by: "Declan Hughes" },
    { id: "im-id-mon", source: "idcard", at: H(7.5, 1), file: "badge_export_2026-12-08_0730.csv", records: 178, matched: 177, duplicates: 0, unmatched: 1, errors: 0, by: "Scheduled import" },
    { id: "im-id-tue", source: "idcard", at: CUT0, file: "badge_export_2026-12-09_0730.csv", records: 182, matched: 178, duplicates: 4, unmatched: 0, errors: 0, by: "Scheduled import" },
    { id: "im-xl-tue", source: "excel", at: CUT0 + 10, file: "Site timesheets week 50 (Mon to Tue).xlsx", records: 178, matched: 178, duplicates: 0, unmatched: 0, errors: 0, by: "Niall Brennan" },
    { id: "im-pl-tue", source: "planet", at: CUT0 + 15, file: "planet_shift_export_2026-12-09.csv", records: 178, matched: 178, duplicates: 0, unmatched: 0, errors: 0, by: "Niall Brennan" },
  ];
  const unmatched: UnmatchedRecord[] = [
    { id: "um-1", source: "idcard", importId: "im-id-mon", at: e8.end + 6, text: "Clock-out at reader CO1-RCP-02", detail: "Badge " + named.emma.badge + " (Emma Doyle) at 19:06 Mon. Reader CO1-RCP-02 is not mapped to a site, so the record could not be matched to her CO-01 shift." },
  ];
  const A = (at: number, actor: string, kind: Audit["actorKind"], module: Audit["module"], action: string, target: string, detail?: string): Audit =>
    ({ id: "a" + at + action.length + target.length, at, actor, actorKind: kind, module, action, target, detail });
  const audit: Audit[] = [
    A(H(16.33, 0), "Ciara Doyle", "person", "Rostering", "Published roster version 3", "Week 50 roster", "4 amendments since version 2"),
    A(H(6, 0), "Declan Hughes", "person", "Integrations", "Imported Articulate 360 completions", "312 records", "3 duplicates skipped"),
    A(H(7.5, 1), "System", "system", "Integrations", "Imported ID card records", "Mon 7 Dec", "1 record could not be matched"),
    A(H(7.55, 1), "Attendance Reconciliation Agent", "agent", "Attendance", "Matched Monday attendance", "Mon 7 Dec", "Flagged 6 exceptions for review"),
    A(H(15.33, 1), "Ciara Doyle", "person", "Rostering", "Amended shift", "AV-01 Fri night", "Officer removed: annual leave approved"),
    A(H(6.68), "Ciara Doyle", "person", "Rostering", "Amended shift", "DC-05 Wed night", "Michael Tierney removed: certified sick leave"),
    A(CUT0, "System", "system", "Integrations", "Imported ID card records", "Tue 8 Dec"),
    A(CUT0 + 5, "Attendance Reconciliation Agent", "agent", "Attendance", "Matched Tuesday attendance", "Tue 8 Dec", "Flagged 5 exceptions for review"),
    A(CUT0 + 10, "Niall Brennan", "person", "Integrations", "Uploaded site timesheets", "Mon to Tue"),
    A(CUT0 + 15, "Niall Brennan", "person", "Integrations", "Imported Planet shift export", "Mon to Tue"),
    A(CUT0 + 18, "Payroll Verification Agent", "agent", "Payroll", "Prepared review queue", "Week 50 batch", "Auto-matched lines held back from review"),
    A(H(7.2), "Roster Assistant", "agent", "Rostering", "Flagged ad hoc request", "DC-02 Thu night", "Client asked for one extra officer"),
    A(H(7.25), "Training Oversight Agent", "agent", "Training", "Flagged lapsed evidence", "Conor Dunne", "Aviation security training lapsed 30 Nov; rostered Sat at AV-03"),
    A(H(7.75), "HR Administration Agent", "agent", "HR", "Logged pay query", "HR-2026-0418", "Linked to FS-01 Mon day shift and the week 50 payroll line"),
  ].sort((a, b) => b.at - a.at);

  return {
    sites, quals: QUALS, people, shifts, clockOverride, timesheetOverride, planetOverride,
    clockCutoff: CUT0, timesheetCutoff: CUT0, planetCutoff: CUT0, now: SEED_NOW,
    resolutions: {},
    confirmations: {
      [e2.id]: { requestedBy: "Attendance Reconciliation Agent", at: H(7.6, 1), reply: { by: "AV-01 supervisor", at: H(8.1, 1), text: "Aoife forgot her badge. She signed the control room sheet at 18:57 and was on post all night." } },
    },
    pay: {},
    batch: { id: "PB-2026-50", label: "Week 50 · 7 to 13 Dec 2026", payDate: "Fri 18 Dec 2026", status: "In preparation" },
    cases, tasks, imports, unmatched, audit,
    rosterVersions: [
      { id: "v1", label: "Version 1", publishedAt: -5 * DAY + 14 * 60, by: "Ciara Doyle", changes: 0 },
      { id: "v2", label: "Version 2", publishedAt: -3 * DAY + 11 * 60, by: "Ciara Doyle", changes: 7 },
      { id: "v3", label: "Version 3", publishedAt: H(16.33, 0), by: "Ciara Doyle", changes: 4 },
    ],
    settings: { maxWeeklyHours: 48, minRestHours: 11, clockToleranceMins: 10, breakMins: 30, expiryWarnDays: 30 },
    role: "dirops",
    seq: 1,
  };
}

/* What a supervisor says back when asked to confirm an exception (simulated Teams reply). */
export function supervisorReply(issue: string, personName: string, site: string): string {
  switch (issue) {
    case "missing-out": return personName.split(" ")[0] + " was relieved at 19:04 and left site then. Handover is in the occurrence book.";
    case "missing-in": return personName.split(" ")[0] + " signed the control room sheet at 18:57 and was on post all shift.";
    case "overtime": return "Confirmed. Relief was two hours late, so I kept " + personName.split(" ")[0] + " on post until 21:00.";
    case "short": return personName.split(" ")[0] + " went home unwell at 15:10. The day team covered the rest of the shift.";
    case "roster-amended": return "Yes, the two officers swapped by phone. The officer who clocked in worked the full shift.";
    case "timesheet-mismatch": return "My mistake on the workbook. The full 12 hours were worked.";
    case "duplicate": return "Double tap at the gate. One shift only.";
    case "planet-rate": return "The contract rate went up on 1 December. HR has the signed contract.";
    default: return "Confirmed as worked at " + site + ".";
  }
}
