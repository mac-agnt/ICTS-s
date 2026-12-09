/* Weekly roster: one row per site, Monday to Sunday across, each cell holding the
   day and night posts as small chips. Click a chip to open that shift. */
import type { CSSProperties } from "react";
import { dayOf, type Db, type Division, type Site } from "../../../../icts/model";
import { matchInfo, shiftInfos, toneWord, dayShort, type ShiftInfo } from "./rosterModel";

export const SunGlyph = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M12 2.5v2 M12 19.5v2 M4.6 4.6l1.4 1.4 M18 18l1.4 1.4 M2.5 12h2 M19.5 12h2 M4.6 19.4 6 18 M18 6l1.4-1.4" />
  </svg>
);
export const MoonGlyph = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </svg>
);

/** One shift as a chip: surname or "Open", tone from the roster checks, draft outlined. */
export function ShiftChip({ i, dim, onOpen }: { i: ShiftInfo; dim?: boolean; onOpen: (id: string) => void }) {
  const cls = [
    "rs-chip",
    "is-" + i.tone,
    i.s.state === "draft" && "is-draft",
    i.past && "is-past",
    dim && "is-dim",
  ].filter(Boolean).join(" ");
  const who = i.person ? i.person.name : "Open";
  const title = [
    i.site.code + " " + (i.s.kind === "day" ? "day" : "night") + ", " + i.post,
    who,
    i.s.state === "draft" ? "Draft, not yet published" : "Published",
    i.s.adhoc ? "Ad hoc" : "",
    ...i.checks.map((c) => c.text),
  ].filter(Boolean).join("\n");
  return (
    <button type="button" className={cls} title={title} onClick={() => onOpen(i.s.id)} aria-label={title.replace(/\n/g, ". ")}>
      {i.s.adhoc && <b className="rs-chip-plus" aria-hidden="true">+</b>}
      {(i.tone === "review" || i.tone === "conflict") && <b className="rs-chip-bang" aria-hidden="true">!</b>}
      <span>{i.person ? i.person.last : "Open"}</span>
    </button>
  );
}

export interface GridGroup {
  division: Division;
  sites: Site[];
}

export function RosterGrid({ db, groups, q, attention, onOpen }: { db: Db; groups: GridGroup[]; q: string; attention: boolean; onOpen: (id: string) => void }) {
  const infos = shiftInfos(db);
  const all = [...infos.values()];
  const today = dayOf(db.now);
  const shown = new Set(groups.flatMap((g) => g.sites.map((s) => s.id)));
  const perDay = Array.from({ length: 7 }, (_, d) => {
    const l = all.filter((i) => i.s.day === d && shown.has(i.site.id));
    return { filled: l.filter((i) => i.person).length, total: l.length, flags: l.filter((i) => i.attention).length };
  });
  const cellOf = (site: Site, d: number) => {
    const l = all.filter((i) => i.site.id === site.id && i.s.day === d);
    const sort = (a: ShiftInfo, b: ShiftInfo) => (a.s.adhoc ? 1 : 0) - (b.s.adhoc ? 1 : 0) || a.s.id.localeCompare(b.s.id);
    return { day: l.filter((i) => i.s.kind === "day").sort(sort), night: l.filter((i) => i.s.kind === "night").sort(sort) };
  };
  const siteQ = (site: Site) => !!q && (site.code.toLowerCase().includes(q) || site.name.toLowerCase().includes(q));
  const dimmed = (i: ShiftInfo, site: Site) => (attention && !i.attention) || (!!q && !siteQ(site) && !matchInfo(i, q));

  return (
    <div className="rs-grid-wrap">
      <div className="rs-grid" role="table" aria-label="Weekly roster by site">
        <div className="rs-row is-head" role="row">
          <div className="rs-site" role="columnheader">Site</div>
          {perDay.map((p, d) => (
            <div key={d} className={"rs-dh" + (d === today ? " is-today" : "")} role="columnheader">
              <b>{dayShort(d)} {7 + d}</b>
              <small>
                {p.filled} of {p.total}
                {p.flags ? " · " + p.flags + " to check" : ""}
              </small>
            </div>
          ))}
        </div>
        {groups.map((g) => (
          <div key={g.division} role="rowgroup">
            <div className="rs-row is-group" role="row">
              <div className="rs-site" role="rowheader">
                {g.division} <small>{g.sites.length} site{g.sites.length === 1 ? "" : "s"}</small>
              </div>
              <div className="rs-group-fill" />
            </div>
            {g.sites.map((site, r) => (
              <div key={site.id} className="rs-row" role="row" style={{ "--i": r } as CSSProperties}>
                <div className="rs-site" role="rowheader">
                  <b>{site.code}</b>
                  <small>{site.sector}</small>
                  <small>
                    {site.posts.day} day, {site.posts.night} night
                  </small>
                </div>
                {Array.from({ length: 7 }, (_, d) => {
                  const c = cellOf(site, d);
                  return (
                    <div key={d} className={"rs-cell" + (d === today ? " is-today" : "") + (d < today ? " is-before" : "")} role="cell">
                      <div className="rs-band" title="Day shifts, 07:00 to 19:00">
                        <span className="rs-glyph"><SunGlyph /></span>
                        <div className="rs-chips">
                          {c.day.map((i) => <ShiftChip key={i.s.id} i={i} dim={dimmed(i, site)} onOpen={onOpen} />)}
                        </div>
                      </div>
                      <div className="rs-band" title="Night shifts, 19:00 to 07:00">
                        <span className="rs-glyph is-night"><MoonGlyph /></span>
                        <div className="rs-chips">
                          {c.night.map((i) => <ShiftChip key={i.s.id} i={i} dim={dimmed(i, site)} onOpen={onOpen} />)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Key to the chip styles, under the grid. */
export function RosterLegend() {
  const item = (cls: string, label: string, text: string) => (
    <span className="rs-legend-item">
      <span className={"rs-chip is-sample " + cls} aria-hidden="true"><span>{text}</span></span>
      {label}
    </span>
  );
  return (
    <div className="rs-legend">
      {item("is-clear", "Published", "Byrne")}
      {item("is-clear is-draft", "Draft, not yet published", "Byrne")}
      {item("is-open", "Open post", "Open")}
      {item("is-conflict", toneWord.conflict + " or " + toneWord.review.toLowerCase(), "Hayes")}
      {item("is-warning", "Expiry or hours warning", "Walsh")}
      {item("is-clear is-past", "Finished", "Nolan")}
      <span className="rs-legend-item"><b className="rs-chip-plus">+</b> Ad hoc</span>
    </div>
  );
}
