/* Below the roster: published versions and recent changes, and who is away this week. */
import { dayLabel, stamp, type Db } from "../../../../icts/model";
import { coverage, rosterChecks, shiftLabel, shiftsOf } from "../../../../icts/derive";
import { ActorFace } from "../../../../components/agent";
import { Avatar, Card, Chip } from "../../../../components/ui";

export function VersionsCard({ db }: { db: Db }) {
  const drafts = coverage(db).drafts;
  const versions = db.rosterVersions.slice().reverse();
  const recent = db.audit.filter((a) => a.module === "Rostering").slice(0, 6);
  return (
    <Card title="Versions and changes" meta={"Version " + db.rosterVersions.length + " is live" + (drafts ? ", " + drafts + " draft change" + (drafts === 1 ? "" : "s") + " waiting" : "")}>
      <ol className="rs-versions">
        {drafts > 0 && (
          <li className="is-draft">
            <b>Draft</b>
            <span>{drafts} change{drafts === 1 ? "" : "s"} not yet published</span>
            <Chip tone="accent">Draft</Chip>
          </li>
        )}
        {versions.map((v, i) => (
          <li key={v.id}>
            <b>{v.label}</b>
            <span>
              {stamp(v.publishedAt)} by {v.by}
              {v.changes ? ", " + v.changes + " change" + (v.changes === 1 ? "" : "s") : ", first issue"}
            </span>
            {i === 0 ? <Chip tone="ok">Live</Chip> : <Chip>Replaced</Chip>}
          </li>
        ))}
      </ol>
      <div className="rs-dw-sub">Recent roster activity</div>
      <ul className="rs-activity">
        {recent.map((a) => (
          <li key={a.id}>
            {a.actorKind === "agent" ? <ActorFace name={a.actor} size={22} /> : <Avatar name={a.actor} size={22} />}
            <span>
              <b>{a.actor}</b> {a.action.charAt(0).toLowerCase() + a.action.slice(1)}, {a.target}
              {a.detail && <small>{a.detail}</small>}
            </span>
            <time>{stamp(a.at)}</time>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function AwayCard({ db, onOpen }: { db: Db; onOpen: (id: string) => void }) {
  const away = db.people
    .filter((p) => p.availability.some((a) => a !== "available"))
    .map((p) => {
      const days = p.availability.map((a, d) => (a === "available" ? -1 : d)).filter((d) => d >= 0);
      const clashes = shiftsOf(db, p.id).filter((s) => rosterChecks(db, p.id, s.id, true).some((c) => c.kind === "availability"));
      return { p, days, clashes };
    })
    .sort((a, b) => b.clashes.length - a.clashes.length || a.days[0] - b.days[0]);
  const clashCount = away.reduce((t, a) => t + a.clashes.length, 0);
  const shown = away.slice(0, 9);
  return (
    <Card title="Leave and availability" meta={away.length + " officers away or unavailable this week · " + (clashCount ? clashCount + " rostered shift" + (clashCount === 1 ? "" : "s") + " clash" : "no rostered shift clashes")}>
      <ul className="rs-away">
        {shown.map(({ p, days, clashes }) => {
          const leave = p.leave && days.some((d) => p.availability[d] === "leave");
          const span = days.length === 1 ? dayLabel(days[0]) : dayLabel(days[0]) + " to " + dayLabel(days[days.length - 1]);
          return (
            <li key={p.id}>
              <Avatar name={p.name} size={24} />
              <span>
                <b>{p.name}</b>
                <small>
                  {leave ? p.leave!.type : "Unavailable"}, {span}
                  {p.relief ? ", relief pool" : ""}
                </small>
              </span>
              {clashes.length ? (
                <button type="button" className="rs-linkchip" onClick={() => onOpen(clashes[0].id)}>
                  <Chip tone="bad">Rostered {shiftLabel(db, clashes[0])}</Chip>
                </button>
              ) : (
                <Chip tone="ok">No clash</Chip>
              )}
            </li>
          );
        })}
      </ul>
      {away.length > shown.length && <p className="rs-dw-note">And {away.length - shown.length} more. Leave is approved in HR; the roster checks it on every assignment.</p>}
    </Card>
  );
}
