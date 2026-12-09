/* Rostering: the week 50 roster for all 13 sites. Weekly grid or one day at a time,
   the Roster Assistant's cover suggestions, a drawer per shift, ad hoc posts, and
   publishing drafts as a new roster version. Agents suggest; a person confirms. */
import "../../../styles/icts-roster.css";
import { useEffect, useMemo, useState } from "react";
import { WEEK_LABEL, dayOf, stamp, type Division } from "../../../icts/model";
import { coverage, shiftOf } from "../../../icts/derive";
import { getDb, publishRoster, useIcts, useRole } from "../../../icts/store";
import { useFocus } from "../../../icts/nav";
import { usePersist } from "../../../components/usePersist";
import { Btn, Card, PageHead, SearchField, Seg, Stat } from "../../../components/ui";
import { SimBadge } from "./shared";
import { matchInfo, shiftInfos, siteMatches, dayShort } from "./rostering/rosterModel";
import { RosterGrid, RosterLegend, type GridGroup } from "./rostering/RosterGrid";
import { RosterDay } from "./rostering/RosterDay";
import { ShiftDrawer } from "./rostering/ShiftDrawer";
import { AssistantPanel } from "./rostering/AssistantPanel";
import { AdhocDrawer } from "./rostering/AdhocDrawer";
import { AwayCard, VersionsCard } from "./rostering/SidePanels";

const DIVISIONS: Division[] = ["Corporate", "Aviation"];

export default function Rostering() {
  const db = useIcts();
  const role = useRole();
  const canEdit = role.can.editRoster;
  const today = Math.min(6, Math.max(0, dayOf(db.now)));

  const [view, setView] = usePersist<"week" | "day">("icts:roster:view", "week");
  const [day, setDay] = usePersist<number>("icts:roster:day", today);
  const [division, setDivision] = usePersist<string>("icts:roster:division", "all");
  const [attention, setAttention] = usePersist<boolean>("icts:roster:attention", false);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [adhoc, setAdhoc] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const q = query.trim().toLowerCase();

  const [focus, clearFocus] = useFocus("Rostering");
  useEffect(() => {
    if (!focus) return;
    if (typeof focus.shiftId === "string") {
      const s = shiftOf(db, focus.shiftId);
      if (s) {
        setDay(s.day);
        setOpenId(s.id);
      }
    }
    if (focus.filter === "attention") setAttention(true);
    if (focus.view === "day" || focus.view === "week") setView(focus.view);
    clearFocus();
    // Apply a focus once, when it arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  const cov = coverage(db);
  const infos = useMemo(() => [...shiftInfos(db).values()], [db]);
  const upcoming = infos.filter((i) => !i.past);
  const conflicts = infos.filter((i) => i.tone === "conflict").length;
  const reviews = upcoming.filter((i) => i.tone === "review").length;
  const warnings = upcoming.filter((i) => i.tone === "warning").length;
  const adhocOpen = infos.filter((i) => i.s.adhoc && !i.person).length;
  const attentionCount = infos.filter((i) => i.attention).length;
  const live = db.rosterVersions[db.rosterVersions.length - 1];

  const groups: GridGroup[] = DIVISIONS.filter((d) => division === "all" || division === d)
    .map((d) => ({
      division: d,
      sites: db.sites
        .filter((s) => s.division === d)
        .filter((site) => {
          const mine = infos.filter((i) => i.site.id === site.id && (view === "week" || i.s.day === day));
          if (q && !siteMatches(site, q) && !mine.some((i) => matchInfo(i, q))) return false;
          if (attention && !mine.some((i) => i.attention)) return false;
          return true;
        }),
    }))
    .filter((g) => g.sites.length);

  const dayItems = Array.from({ length: 7 }, (_, d) => {
    const n = infos.filter((i) => i.s.day === d && i.attention).length;
    return { id: String(d), label: dayShort(d) + " " + (7 + d), count: n || undefined };
  });

  const publish = () => {
    const n = cov.drafts;
    publishRoster();
    setNotice("Version " + (db.rosterVersions.length + 1) + " published with " + n + " change" + (n === 1 ? "" : "s") + ". Officers on changed shifts were notified by text.");
  };

  const meta =
    WEEK_LABEL + " · " + cov.required + " shifts across " + db.sites.length + " sites · " +
    (cov.open.length ? cov.open.length + " open" : "no open posts") + " · " +
    (conflicts + reviews ? conflicts + reviews + " to review" : "no conflicts") +
    (cov.drafts ? " · " + cov.drafts + " draft" : "");

  return (
    <div className="ui-page is-wide rs">
      <PageHead
        title="Rostering"
        sub={meta}
        actions={
          <>
            <Btn onClick={() => setAdhoc(true)} disabled={!canEdit}>Add ad hoc shift</Btn>
            <Btn variant="primary" onClick={publish} disabled={!canEdit || !cov.drafts}>Publish roster</Btn>
          </>
        }
      >
        <Seg label="Roster view" value={view} onPick={(v) => setView(v as "week" | "day")} items={[{ id: "week", label: "Week" }, { id: "day", label: "Day" }]} />
        <div className="rs-search"><SearchField value={query} onChange={setQuery} placeholder="Search officer or site" /></div>
        <Seg label="Division" size="sm" value={division} onPick={setDivision} items={[{ id: "all", label: "All sites" }, { id: "Corporate", label: "Corporate" }, { id: "Aviation", label: "Aviation" }]} />
        <Btn size="sm" on={attention} onClick={() => setAttention(!attention)} aria-pressed={attention}>
          Needs attention <span className="rs-count">{attentionCount}</span>
        </Btn>
      </PageHead>

      <Card className="rs-summary">
        <div className="rs-stats">
          <Stat label="Coverage" value={cov.pct + "%"} note={cov.filled + " of " + cov.required + " shifts filled"} />
          <Stat label="Open posts" value={cov.open.length} tone={cov.open.length ? "bad" : "ok"} note="From now to Sunday" />
          <Stat label="Ad hoc shifts" value={cov.adhoc} note={adhocOpen ? adhocOpen + " still to staff" : "All staffed"} />
          <Stat label="To review" value={conflicts + reviews} tone={conflicts + reviews ? "bad" : undefined} note={conflicts + " conflict" + (conflicts === 1 ? "" : "s") + ", " + reviews + " evidence review" + (reviews === 1 ? "" : "s")} />
          <Stat label="Expiry warnings" value={warnings} tone={warnings ? "warn" : undefined} note="On shifts still to come" />
          <Stat label="Draft changes" value={cov.drafts} tone={cov.drafts ? "accent" : undefined} note={"Since " + live.label.toLowerCase()} />
        </div>
        <div className="rs-draftline">
          {cov.drafts ? (
            <span>
              <b>{cov.drafts} draft change{cov.drafts === 1 ? "" : "s"} not yet published.</b> Officers still see {live.label.toLowerCase()}, issued {stamp(live.publishedAt)} by {live.by}.
            </span>
          ) : (
            <span>No draft changes. {live.label}, issued {stamp(live.publishedAt)} by {live.by}, is what officers see.</span>
          )}
          {!canEdit && <span className="rs-ro">Read only for the {role.title}: publishing and changes need the Roster Administrator or the Director of Operations.</span>}
          {notice && (
            <span className="rs-notice" role="status">
              {notice} <SimBadge />
            </span>
          )}
        </div>
      </Card>

      <AssistantPanel db={db} role={role} onOpen={setOpenId} />

      {view === "week" ? (
        <Card pad={false} className="rs-board" title={"Week roster by site"} meta={groups.reduce((t, g) => t + g.sites.length, 0) + " of " + db.sites.length + " sites shown. Click any post to open it."}>
          {groups.length ? (
            <RosterGrid db={db} groups={groups} q={q} attention={attention} onOpen={setOpenId} />
          ) : (
            <p className="rs-empty">No site matches "{query.trim()}" with these filters.</p>
          )}
          <RosterLegend />
        </Card>
      ) : (
        <Card
          pad={false}
          className="rs-board"
          title={"Day roster"}
          meta="Every post for one day, with the officer and their checks."
          actions={<Seg label="Day" size="sm" value={String(day)} onPick={(v) => setDay(Number(v))} items={dayItems} />}
        >
          <RosterDay db={db} day={day} groups={groups.length ? groups : []} q={q} attention={attention} canEdit={canEdit} onOpen={setOpenId} />
        </Card>
      )}

      <div className="rs-lower">
        <VersionsCard db={db} />
        <AwayCard db={db} onOpen={setOpenId} />
      </div>

      <ShiftDrawer db={db} shiftId={openId} role={role} onClose={() => setOpenId(null)} />
      <AdhocDrawer
        db={db}
        role={role}
        open={adhoc}
        onClose={() => setAdhoc(false)}
        onCreated={(id) => {
          setAdhoc(false);
          const s = shiftOf(getDb(), id);
          if (s) setDay(s.day);
          window.setTimeout(() => setOpenId(id), 230);
        }}
      />
    </div>
  );
}
