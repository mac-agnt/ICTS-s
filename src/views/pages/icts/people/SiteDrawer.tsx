/* One site's week: shifts by day, who is working there, and what is still open. */
import { Btn, Chip, Drawer } from "../../../../components/ui";
import { useIcts } from "../../../../icts/store";
import { coverage, exceptions, explain, personOf, shiftLabel } from "../../../../icts/derive";
import { DAY_SHORT, dayLabel, hhmm } from "../../../../icts/model";
import { goTo } from "../../../../icts/nav";
import { Fact, PersonCell } from "../shared";
import { Block } from "./common";
import type { SiteRow } from "../Sites";

export default function SiteDrawer({ row, onClose }: { row: SiteRow | null; onClose: () => void }) {
  const db = useIcts();
  if (!row) return null;
  const site = row.site;
  const shifts = db.shifts.filter((s) => s.siteId === site.id);
  const days = DAY_SHORT.map((label, d) => {
    const day = shifts.filter((s) => s.day === d && s.kind === "day");
    const night = shifts.filter((s) => s.day === d && s.kind === "night");
    return { label, d, day, night, gaps: day.concat(night).filter((s) => !s.personId).length };
  });
  const openShifts = coverage(db).open.filter((s) => s.siteId === site.id);
  const exc = exceptions(db).filter((r) => r.site.id === site.id);
  const tasks = db.tasks.filter((t) => t.siteId === site.id && t.status === "Open");
  const officerMap = new Map<string, number>();
  shifts.forEach((s) => s.personId && officerMap.set(s.personId, (officerMap.get(s.personId) || 0) + 1));
  const officers = [...officerMap.entries()]
    .map(([id, n]) => ({ p: personOf(db, id)!, n }))
    .filter((x) => x.p)
    .sort((a, b) => Number(a.p.relief) - Number(b.p.relief) || a.p.last.localeCompare(b.p.last));
  const adhoc = shifts.filter((s) => s.adhoc).length;
  const openItems = openShifts.length + exc.length + tasks.length;

  return (
    <Drawer
      open
      onClose={onClose}
      width={600}
      title={site.code + " · " + site.sector}
      sub={site.region + " · " + site.division + " division · Supervisor " + row.supervisor}
      actions={
        <Btn variant="primary" size="sm" onClick={() => goTo("Rostering", { siteId: site.id })}>
          Open in rostering
        </Btn>
      }
    >
      <Block title="This week's shifts" meta={row.filled + " of " + row.required + " filled" + (adhoc ? " · " + adhoc + " ad hoc" : "")}>
        <div className="ip-week">
          {days.map((x) => (
            <div key={x.d} className={"ip-day" + (x.gaps ? " is-gap" : "")}>
              <span>{x.label}</span>
              <b>{x.day.filter((s) => s.personId).length}/{x.day.length}</b>
              <small>day</small>
              <b>{x.night.filter((s) => s.personId).length}/{x.night.length}</b>
              <small>night</small>
            </div>
          ))}
        </div>
        <div className="ip-facts2">
          <Fact k="Posts per shift">{site.posts.day} day, {site.posts.night} night</Fact>
          <Fact k="Shift times">Day 07:00 to 19:00, night 19:00 to 07:00</Fact>
          <Fact k="Required evidence">{row.quals.join(", ")}</Fact>
          <Fact k="Home-site officers with evidence to review">{row.evidenceIssues || "None"}</Fact>
        </div>
      </Block>

      <Block
        title="Open items"
        meta={openItems || "None"}
        action={
          <Btn size="sm" variant="ghost" onClick={() => goTo("Attendance", { siteId: site.id })}>
            Attendance
          </Btn>
        }
      >
        {openItems === 0 && <p className="ip-empty">Nothing open at {site.code} this week.</p>}
        <ul className="ip-list">
          {openShifts.map((s) => (
            <li key={s.id}>
              <Chip tone="warn">{s.adhoc ? "Ad hoc" : "Open shift"}</Chip>
              <div className="ip-list-main">
                <b>{dayLabel(s.day)}, {s.kind} {hhmm(s.start)} to {hhmm(s.end)}</b>
                <small>{s.openReason || "Not yet staffed"}</small>
              </div>
              <Btn size="sm" onClick={() => goTo("Rostering", { siteId: site.id, shiftId: s.id })}>Find cover</Btn>
            </li>
          ))}
          {exc.map((r) => (
            <li key={r.shift.id}>
              <Chip tone="bad">Exception</Chip>
              <div className="ip-list-main">
                <b>{shiftLabel(db, r.shift)} · {r.person?.name || "Unassigned"}</b>
                <small>{explain(db, r)}</small>
              </div>
              <Btn size="sm" onClick={() => goTo("Attendance", { shiftId: r.shift.id })}>Review</Btn>
            </li>
          ))}
          {tasks.map((t) => (
            <li key={t.id}>
              <Chip>Task</Chip>
              <div className="ip-list-main">
                <b>{t.title}</b>
                <small>{t.detail} Owner: {t.owner}.</small>
              </div>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Officers assigned this week" meta={officers.length}>
        <ul className="ip-people">
          {officers.map(({ p, n }) => (
            <li key={p.id}>
              <button type="button" onClick={() => goTo("Personnel", { personId: p.id })}>
                <PersonCell name={p.name} sub={(p.relief ? "Relief pool" : p.role) + " · " + n + (n === 1 ? " shift" : " shifts")} size={24} />
              </button>
            </li>
          ))}
        </ul>
      </Block>
    </Drawer>
  );
}
