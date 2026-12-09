/* Rostering view model: one record per shift with its checks, tone and post label.
   Pure and memoised per database snapshot, built only from the shared selectors. */
import { DAY, DAY_LONG, DAY_SHORT, dayLabel, hhmm, type Db, type Person, type Shift, type Site } from "../../../../icts/model";
import { personOf, rosterChecks, shiftLabel, shiftsOf, siteOf, type Check } from "../../../../icts/derive";

export type Tone = "open" | "conflict" | "review" | "warning" | "clear";

export interface ShiftInfo {
  s: Shift;
  site: Site;
  person: Person | null;
  checks: Check[];
  tone: Tone;
  /** finished before the demo clock */
  past: boolean;
  /** running now */
  live: boolean;
  /** shows under "Needs attention" */
  attention: boolean;
  /** "Post 3 of 3" or "Extra post" */
  post: string;
}

const memo = new WeakMap<Db, Map<string, ShiftInfo>>();

export function shiftInfos(db: Db): Map<string, ShiftInfo> {
  const hit = memo.get(db);
  if (hit) return hit;
  const out = new Map<string, ShiftInfo>();
  const groups = new Map<string, Shift[]>();
  db.shifts.forEach((s) => {
    if (s.adhoc) return;
    const k = s.siteId + "|" + s.day + "|" + s.kind;
    const l = groups.get(k) || [];
    l.push(s);
    groups.set(k, l);
  });
  groups.forEach((l) => l.sort((a, b) => a.id.localeCompare(b.id)));
  db.shifts.forEach((s) => {
    const site = siteOf(db, s.siteId)!;
    const person = personOf(db, s.personId);
    const checks = person ? rosterChecks(db, person.id, s.id, true).filter((c) => c.level !== "ok") : [];
    const tone: Tone = !person
      ? "open"
      : checks.some((c) => c.level === "conflict")
        ? "conflict"
        : checks.some((c) => c.level === "review")
          ? "review"
          : checks.some((c) => c.level === "warning")
            ? "warning"
            : "clear";
    const past = s.end <= db.now;
    const live = !past && s.start <= db.now;
    const attention = (!person && !past) || tone === "conflict" || (!past && (!!s.adhoc || tone !== "clear" || s.state === "draft"));
    let post = "Extra post";
    if (!s.adhoc) {
      const l = groups.get(s.siteId + "|" + s.day + "|" + s.kind) || [];
      post = "Post " + (l.indexOf(s) + 1) + " of " + l.length;
    }
    out.set(s.id, { s, site, person, checks, tone, past, live, attention, post });
  });
  memo.set(db, out);
  return out;
}

export const TONE_RANK: Record<Tone, number> = { open: 0, conflict: 1, review: 2, warning: 3, clear: 4 };

export const toneWord: Record<Tone, string> = {
  open: "Open",
  conflict: "Conflict",
  review: "Needs review",
  warning: "Warning",
  clear: "Clear",
};

/** "Wed 9 Dec, 19:00 to 07:00" */
export const whenText = (s: Shift) => dayLabel(s.day) + ", " + hhmm(s.start) + " to " + hhmm(s.end);
export const dayName = (d: number) => DAY_LONG[d] || "";
export const dayShort = (d: number) => DAY_SHORT[d] || "";
export const kindWord = (s: Shift) => (s.kind === "day" ? "Day" : "Night");
export { shiftLabel };

/** Plain words for a check, for drawers and the assistant. */
export function checkWords(c: Check): string {
  if (c.kind === "availability") return c.text + ". The officer cannot work this shift.";
  if (c.kind === "overlap") return c.text + ". One person cannot be on two posts at once.";
  if (c.kind === "rest") return c.text + ".";
  if (c.kind === "hours") return c.text + ". Allowed, but needs a person to agree.";
  if (c.kind === "qual" && c.level === "review") return c.text + ". Review before the shift starts.";
  return c.text + ".";
}

/** The rest either side of a shift for one officer. */
export function restAround(db: Db, personId: string, s: Shift) {
  const mine = shiftsOf(db, personId).filter((x) => x.id !== s.id);
  const prev = mine.filter((x) => x.end <= s.start).pop() || null;
  const next = mine.find((x) => x.start >= s.end) || null;
  return {
    prev,
    next,
    before: prev ? Math.round((s.start - prev.end) / 60) : null,
    after: next ? Math.round((next.start - s.end) / 60) : null,
  };
}

/** "07:30" to minutes of the day; null when malformed. */
export function parseHm(v: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(v.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  if (h > 23 || mm > 59) return null;
  return h * 60 + mm;
}

export const startOfDay = (d: number) => d * DAY;

/** Does the shift (its site or its officer) match a free-text search? */
export function matchInfo(i: ShiftInfo, q: string) {
  if (!q) return true;
  return i.site.code.toLowerCase().includes(q) || i.site.name.toLowerCase().includes(q) || (!!i.person && i.person.name.toLowerCase().includes(q));
}
export function siteMatches(site: Site, q: string) {
  return !q || site.code.toLowerCase().includes(q) || site.name.toLowerCase().includes(q) || site.sector.toLowerCase().includes(q);
}

/* Agent proposals are logged once per shift and officer per session, and only after a click. */
const proposed = new Set<string>();
export function onceProposed(key: string) {
  if (proposed.has(key)) return false;
  proposed.add(key);
  return true;
}
