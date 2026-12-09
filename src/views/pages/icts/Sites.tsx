/* Sites: the 13 fictional, anonymised sites ICTS covers in the demo week.
   Anonymous identifiers only (DC-01, PH-02...). No facility detail, no security configuration. */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Btn, Card, Chip, PageHead, Seg } from "../../../components/ui";
import { useIcts } from "../../../icts/store";
import { coverage, exceptions, supervisorName, trainingRows } from "../../../icts/derive";
import { WEEK_LABEL, type Db, type Site } from "../../../icts/model";
import { goTo, useFocus } from "../../../icts/nav";
import { Ico } from "../work/Ico";
import SiteDrawer from "./people/SiteDrawer";
import "../../../styles/icts-people.css";

export interface SiteRow {
  site: Site;
  required: number;
  filled: number;
  pct: number;
  open: number;
  exceptions: number;
  supervisor: string;
  quals: string[];
  evidenceIssues: number;
  officers: number;
}

export function siteRows(db: Db): SiteRow[] {
  const cov = coverage(db);
  const exc = exceptions(db);
  const train = trainingRows(db);
  return db.sites.map((site) => {
    const c = cov.perSite.find((x) => x.site.id === site.id)!;
    return {
      site,
      required: c.required,
      filled: c.filled,
      pct: c.required ? Math.round((c.filled / c.required) * 1000) / 10 : 100,
      open: c.open,
      exceptions: exc.filter((r) => r.site.id === site.id).length,
      supervisor: supervisorName(db, site.id),
      quals: site.requires.map((q) => db.quals.find((x) => x.id === q)?.short || q),
      evidenceIssues: train.filter((t) => t.person.siteId === site.id && t.worst !== "valid").length,
      officers: db.people.filter((p) => p.siteId === site.id).length,
    };
  });
}

export default function Sites() {
  const db = useIcts();
  const [division, setDivision] = useState("all");
  const [view, setView] = useState("grid");
  const [openId, setOpenId] = useState<string | null>(null);
  const [focus, clearFocus] = useFocus("Sites");

  useEffect(() => {
    if (focus?.siteId) {
      setOpenId(String(focus.siteId));
      clearFocus();
    }
  }, [focus?.t]);

  const rows = useMemo(() => siteRows(db), [db]);
  const shown = rows.filter((r) => division === "all" || r.site.division === division);
  const posts = db.sites.reduce((t, s) => t + s.posts.day + s.posts.night, 0);
  const openTotal = rows.reduce((t, r) => t + r.open, 0);
  const excTotal = rows.reduce((t, r) => t + r.exceptions, 0);
  const cov = coverage(db);

  const meta =
    db.sites.length + " sites · " + posts + " posts a day · " + cov.pct + "% of " + WEEK_LABEL.split(" · ")[0].toLowerCase() + " shifts filled · " +
    openTotal + " open " + (openTotal === 1 ? "shift" : "shifts") + " · " + excTotal + " attendance " + (excTotal === 1 ? "exception" : "exceptions");

  const open = rows.find((r) => r.site.id === openId) || null;

  return (
    <div className="ui-page">
      <PageHead title="Sites" sub={meta} actions={<Btn variant="primary" onClick={() => goTo("Rostering")}>Open rostering</Btn>}>
        <Seg
          label="Division"
          value={division}
          onPick={setDivision}
          items={[
            { id: "all", label: "All sites", count: rows.length },
            { id: "Corporate", label: "Corporate", count: rows.filter((r) => r.site.division === "Corporate").length },
            { id: "Aviation", label: "Aviation", count: rows.filter((r) => r.site.division === "Aviation").length },
          ]}
        />
        <span className="ui-spacer" />
        <Seg
          label="View"
          size="sm"
          value={view}
          onPick={setView}
          items={[
            { id: "grid", label: "Cards" },
            { id: "list", label: "Table" },
          ]}
        />
      </PageHead>

      <p className="ip-note">
        <Ico d="shield" size={13} sw={1.9} />
        Sites are fictional and anonymised for this demo: identifiers, sector and region only, with no client names, facility details or security arrangements.
      </p>

      {view === "grid" ? (
        <div className="ip-sites">
          {shown.map((r, i) => (
            <SiteCard key={r.site.id} r={r} i={i} onOpen={() => setOpenId(r.site.id)} />
          ))}
        </div>
      ) : (
        <Card pad={false}>
          <div className="ui-table" style={{ "--cols": "1.5fr 0.7fr 1fr 0.6fr 0.7fr 1.2fr 1.6fr" } as CSSProperties}>
            <div className="ui-tr is-head">
              <span>Site</span>
              <span>Posts</span>
              <span>Coverage this week</span>
              <span className="ui-td is-end">Open</span>
              <span className="ui-td is-end">Exceptions</span>
              <span>Supervisor</span>
              <span>Required evidence</span>
            </div>
            {shown.map((r) => (
              <div key={r.site.id} className="ui-tr is-click" onClick={() => setOpenId(r.site.id)}>
                <span className="ui-who">
                  <span className="ip-code">{r.site.code}</span>
                  <span>
                    <b>{r.site.sector}</b>
                    <small>{r.site.region} · {r.site.division}</small>
                  </span>
                </span>
                <span className="ui-td">{r.site.posts.day} day · {r.site.posts.night} night</span>
                <span className="ui-td"><Coverage r={r} /></span>
                <span className="ui-td is-num">{r.open || "None"}</span>
                <span className="ui-td is-num">{r.exceptions || "None"}</span>
                <span className="ui-td">{r.supervisor}</span>
                <span className="ui-td ip-quals">{r.quals.join(", ")}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <SiteDrawer row={open} onClose={() => setOpenId(null)} />
    </div>
  );
}

function Coverage({ r }: { r: SiteRow }) {
  return (
    <span className="ui-bar">
      <i>
        <b style={{ width: r.pct + "%", background: r.pct < 100 ? "var(--warn)" : "var(--ok)" }} />
      </i>
      <span className="ip-num">{r.filled} of {r.required}</span>
    </span>
  );
}

function SiteCard({ r, i, onOpen }: { r: SiteRow; i: number; onOpen: () => void }) {
  return (
    <Card className="ip-site is-hover" style={{ "--i": i } as CSSProperties}>
      <button type="button" className="ip-site-hit" onClick={onOpen} aria-label={"Open " + r.site.code} />
      <div className="ip-site-top">
        <span className="ip-code is-lg">{r.site.code}</span>
        <div className="ip-site-id">
          <b>{r.site.sector}</b>
          <small>{r.site.region} · {r.site.division}</small>
        </div>
        {r.open > 0 ? <Chip tone="warn">{r.open} open</Chip> : <Chip tone="ok">Covered</Chip>}
      </div>
      <div className="ip-site-cov">
        <div className="ip-site-covtxt">
          <span>Coverage this week</span>
          <b>{r.pct}%</b>
        </div>
        <div className="ip-track">
          <i style={{ transform: `scaleX(${r.pct / 100})`, background: r.pct < 100 ? "var(--warn)" : "var(--ok)" }} />
        </div>
        <small>{r.filled} of {r.required} shifts filled</small>
      </div>
      <dl className="ip-site-facts">
        <div><dt>Posts</dt><dd>{r.site.posts.day} day · {r.site.posts.night} night</dd></div>
        <div><dt>Exceptions</dt><dd className={r.exceptions ? "is-warn" : ""}>{r.exceptions || "None"}</dd></div>
        <div><dt>Supervisor</dt><dd>{r.supervisor}</dd></div>
        <div><dt>Officers</dt><dd>{r.officers} based here</dd></div>
      </dl>
      <div className="ip-site-quals">
        {r.quals.map((q) => (
          <span key={q} className="ip-tag">{q}</span>
        ))}
      </div>
    </Card>
  );
}
