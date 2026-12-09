/* Personnel: the register of every fictional officer in the demo, with what the signed-in
   role is allowed to see. Pay rates need can.viewPay; HR-confidential detail needs
   can.viewHrConfidential. */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Btn, Card, Chip, Empty, Menu, PageHead, SearchField, Seg } from "../../../components/ui";
import { useIcts, useRole } from "../../../icts/store";
import { siteOf, trainingRows, weekHours } from "../../../icts/derive";
import { eur, type Person } from "../../../icts/model";
import { useFocus } from "../../../icts/nav";
import { Ico } from "../work/Ico";
import { PersonCell } from "./shared";
import { availSummary, QUAL_LABEL, QUAL_TONE } from "./people/common";
import PersonDrawer from "./people/PersonDrawer";
import "../../../styles/icts-people.css";

const PAGE = 60;

export default function Personnel() {
  const db = useIcts();
  const role = useRole();
  const [q, setQ] = useState("");
  const [division, setDivision] = useState("all");
  const [site, setSite] = useState("all");
  const [show, setShow] = useState("all");
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const [focus, clearFocus] = useFocus("Personnel");

  useEffect(() => {
    if (!focus) return;
    if (focus.personId) setOpenId(String(focus.personId));
    if (focus.filter === "quals") setShow("quals");
    clearFocus();
  }, [focus?.t]);

  useEffect(() => setLimit(PAGE), [q, division, site, show]);

  const train = useMemo(() => new Map(trainingRows(db).map((t) => [t.person.id, t])), [db]);
  const hours = useMemo(() => new Map(db.people.map((p) => [p.id, weekHours(db, p.id)])), [db]);

  const relief = db.people.filter((p) => p.relief).length;
  const onLeave = db.people.filter((p) => p.availability.includes("leave")).length;
  const qualIssues = db.people.filter((p) => train.get(p.id)?.worst !== "valid").length;

  const needle = q.trim().toLowerCase();
  const rows = db.people.filter((p) => {
    if (division !== "all" && p.division !== division) return false;
    if (site === "relief" && !p.relief) return false;
    if (site !== "all" && site !== "relief" && p.siteId !== site) return false;
    if (show === "available" && p.availability.some((a) => a !== "available")) return false;
    if (show === "away" && !p.availability.some((a) => a !== "available")) return false;
    if (show === "quals" && train.get(p.id)?.worst === "valid") return false;
    if (needle) {
      const hay = (p.name + " " + p.ref + " " + (siteOf(db, p.siteId)?.code || "relief") + " " + p.role).toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
  rows.sort((a, b) => {
    const rank = (p: Person) => ({ expired: 0, missing: 1, expiring: 2, valid: 3 })[train.get(p.id)?.worst || "valid"];
    return show === "quals" ? rank(a) - rank(b) || a.last.localeCompare(b.last) : a.last.localeCompare(b.last) || a.first.localeCompare(b.first);
  });

  const siteLabel = site === "all" ? "All sites" : site === "relief" ? "Relief pool" : siteOf(db, site)?.code || "Site";
  const cols = role.can.viewPay
    ? "1.7fr 0.8fr 0.7fr 1.1fr 0.6fr 0.65fr 0.95fr 1.05fr 0.6fr"
    : "1.8fr 0.85fr 0.75fr 1.15fr 0.65fr 0.7fr 1fr 1.1fr";

  const meta =
    db.people.length + " officers · " + relief + " in the relief pool · " + onLeave + " with leave this week · " + qualIssues + " with qualification evidence to review";

  return (
    <div className="ui-page">
      <PageHead title="Personnel" sub={meta}>
        <SearchField value={q} onChange={setQ} placeholder="Search name, staff number or site" />
        <Seg
          label="Division"
          size="sm"
          value={division}
          onPick={setDivision}
          items={[
            { id: "all", label: "All" },
            { id: "Corporate", label: "Corporate" },
            { id: "Aviation", label: "Aviation" },
          ]}
        />
        <Menu
          label="Site"
          trigger={(open, toggle) => (
            <Btn size="sm" on={site !== "all" || open} onClick={toggle} icon={<Ico d="pin" size={13} />}>
              {siteLabel}
              <Ico d="chevronDown" size={12} sw={2} />
            </Btn>
          )}
          items={[
            { label: "All sites", onSelect: () => setSite("all") },
            { label: "Relief pool", onSelect: () => setSite("relief") },
            "divider",
            ...db.sites.map((s) => ({ label: s.code + " · " + s.sector, onSelect: () => setSite(s.id) })),
          ]}
        />
        <span className="ui-spacer" />
        <Seg
          label="Show"
          size="sm"
          value={show}
          onPick={setShow}
          items={[
            { id: "all", label: "Everyone" },
            { id: "available", label: "Available all week" },
            { id: "away", label: "Leave or unavailable", count: db.people.filter((p) => p.availability.some((a) => a !== "available")).length },
            { id: "quals", label: "Qualification issues", count: qualIssues },
          ]}
        />
      </PageHead>

      <Card pad={false}>
        <div className="ui-table" style={{ "--cols": cols } as CSSProperties}>
          <div className="ui-tr is-head">
            <span>Officer</span>
            <span>Staff no.</span>
            <span>Home site</span>
            <span>Role</span>
            <span className="ui-td is-end">Contract</span>
            <span className="ui-td is-end">This week</span>
            <span>Qualifications</span>
            <span>Availability</span>
            {role.can.viewPay && <span className="ui-td is-end">Rate</span>}
          </div>
          {rows.slice(0, limit).map((p) => {
            const t = train.get(p.id);
            const worst = t?.worst || "valid";
            const bad = t ? t.quals.filter((x) => x.state !== "valid").length : 0;
            const av = availSummary(p);
            const h = hours.get(p.id) || 0;
            return (
              <div key={p.id} className="ui-tr is-click" onClick={() => setOpenId(p.id)}>
                <PersonCell name={p.name} sub={p.division} />
                <span className="ui-td ip-mono">{p.ref}</span>
                <span className="ui-td">{p.relief ? <span className="ip-dim">Relief pool</span> : siteOf(db, p.siteId)?.code}</span>
                <span className="ui-td">{p.role}</span>
                <span className="ui-td is-num">{p.contractHours} h</span>
                <span className={"ui-td is-num" + (h > db.settings.maxWeeklyHours ? " ip-warn" : "")}>{Math.round(h * 10) / 10} h</span>
                <span className="ui-td">
                  <Chip tone={QUAL_TONE[worst]}>{worst === "valid" ? "All current" : bad + " " + QUAL_LABEL[worst].toLowerCase()}</Chip>
                </span>
                <span className="ui-td">
                  <Chip tone={av.tone}>{av.short}</Chip>
                </span>
                {role.can.viewPay && <span className="ui-td is-num">{eur(p.rate)}</span>}
              </div>
            );
          })}
        </div>
        {rows.length === 0 && <Empty title="No officers match" sub="Clear the search or pick a different filter." action={<Btn size="sm" onClick={() => { setQ(""); setDivision("all"); setSite("all"); setShow("all"); }}>Clear filters</Btn>} />}
        {rows.length > limit && (
          <div className="ip-more">
            <span>Showing {limit} of {rows.length}</span>
            <Btn size="sm" variant="ghost" onClick={() => setLimit(rows.length)}>Show all</Btn>
          </div>
        )}
      </Card>
      {!role.can.viewPay && <p className="ip-foot">Pay rates are hidden for the {role.title} role.</p>}

      <PersonDrawer personId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
