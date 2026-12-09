/* Daily roster: one day, every site, one row per post with the officer, times and checks. */
import type { CSSProperties } from "react";
import { hhmm, type Db, type Site } from "../../../../icts/model";
import { Btn, Chip, Empty } from "../../../../components/ui";
import { PersonCell } from "../shared";
import { matchInfo, shiftInfos, siteMatches, type ShiftInfo } from "./rosterModel";
import { MoonGlyph, SunGlyph, type GridGroup } from "./RosterGrid";

function CheckCell({ i }: { i: ShiftInfo }) {
  if (!i.person) return <Chip tone="bad" dot>{i.s.openReason || "No officer assigned"}</Chip>;
  if (!i.checks.length) return <Chip tone="ok" dot>All checks clear</Chip>;
  const c = i.checks[0];
  const tone = c.level === "warning" ? "warn" : "bad";
  return (
    <span className="rs-checkcell" title={i.checks.map((x) => x.text).join("\n")}>
      <Chip tone={tone} dot>{c.text}</Chip>
      {i.checks.length > 1 && <small>+{i.checks.length - 1}</small>}
    </span>
  );
}

export function RosterDay({ db, day, groups, q, attention, canEdit, onOpen }: {
  db: Db;
  day: number;
  groups: GridGroup[];
  q: string;
  attention: boolean;
  canEdit: boolean;
  onOpen: (id: string) => void;
}) {
  const infos = [...shiftInfos(db).values()].filter((i) => i.s.day === day);
  const rowsFor = (site: Site) =>
    infos
      .filter((i) => i.site.id === site.id)
      .filter((i) => !attention || i.attention)
      .filter((i) => siteMatches(site, q) || matchInfo(i, q))
      .sort((a, b) => (a.s.kind === b.s.kind ? 0 : a.s.kind === "day" ? -1 : 1) || (a.s.adhoc ? 1 : 0) - (b.s.adhoc ? 1 : 0) || a.s.id.localeCompare(b.s.id));
  const blocks = groups
    .map((g) => ({ ...g, sites: g.sites.map((site) => ({ site, rows: rowsFor(site) })).filter((x) => x.rows.length) }))
    .filter((g) => g.sites.length);
  if (!blocks.length) return <Empty title="Nothing to show for this day" sub="No posts match the search and filters. Clear them to see the full day." />;
  let n = 0;
  return (
    <div className="ui-table rs-day" style={{ "--cols": "92px 150px minmax(0,1.5fr) minmax(0,1.6fr) 96px 92px" } as CSSProperties}>
      <div className="ui-tr is-head">
        <span className="ui-td">Post</span>
        <span className="ui-td">Shift</span>
        <span className="ui-td">Officer</span>
        <span className="ui-td">Checks</span>
        <span className="ui-td">State</span>
        <span className="ui-td is-end" />
      </div>
      {blocks.map((g) => (
        <div key={g.division}>
          <div className="rs-day-group">{g.division}</div>
          {g.sites.map(({ site, rows }) => (
            <div key={site.id}>
              <div className="rs-day-site">
                <b>{site.code}</b>
                <span>{site.name}</span>
                <small>
                  {rows.filter((r) => r.person).length} of {rows.length} filled
                </small>
              </div>
              {rows.map((i) => (
                <div key={i.s.id} className={"ui-tr is-click" + (i.past ? " rs-past" : "")} style={{ "--i": n++ % 12 } as CSSProperties} onClick={() => onOpen(i.s.id)}>
                  <span className="ui-td rs-post">
                    {i.s.kind === "day" ? <SunGlyph /> : <MoonGlyph />}
                    {i.post.replace("Post ", "").replace(" of ", "/")}
                  </span>
                  <span className="ui-td rs-times">
                    {hhmm(i.s.start)} to {hhmm(i.s.end)}
                    {i.live && <small>On shift now</small>}
                    {i.past && <small>Finished</small>}
                  </span>
                  <span className="ui-td">
                    {i.person ? (
                      <PersonCell
                        name={i.person.name}
                        sub={i.person.role + (i.person.relief ? ", relief pool" : i.person.siteId !== site.id ? ", home site elsewhere" : "")}
                      />
                    ) : (
                      <span className="rs-open-who">Open post</span>
                    )}
                  </span>
                  <span className="ui-td"><CheckCell i={i} /></span>
                  <span className="ui-td rs-state">
                    {i.s.state === "draft" ? <Chip tone="accent">Draft</Chip> : <Chip>Published</Chip>}
                    {i.s.adhoc && <small>Ad hoc</small>}
                  </span>
                  <span className="ui-td is-end">
                    <Btn
                      size="sm"
                      variant={!i.person && !i.past && canEdit ? "primary" : "ghost"}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpen(i.s.id);
                      }}
                    >
                      {!i.person && !i.past && canEdit ? "Find cover" : "Open"}
                    </Btn>
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
