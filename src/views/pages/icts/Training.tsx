/* Training & compliance: the evidence matrix, what expires soon, rostered officers whose
   evidence needs a look, and the Training Oversight Agent's drafted refresher tasks.
   The platform flags for review. It never certifies anyone as compliant. */
import "../../../styles/icts-bi.css";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Btn, Card, Chip, Empty, Menu, PageHead, SearchField, SectionHead, Seg } from "../../../components/ui";
import { completeTask, createTask, runImport, useIcts, useRole } from "../../../icts/store";
import { rosterChecks, shiftLabel, trainingRows, trainingSummary, personOf, type QualState } from "../../../icts/derive";
import { goTo, useFocus } from "../../../icts/nav";
import { DAY, hhmm, isoLabel, isoToMin, roleOf, stamp, type Db, type ImportRun, type Person, type Qual, type Shift, type Task } from "../../../icts/model";
import { AgentLine, PersonCell, SimBadge } from "./shared";
import { Matrix, cellOf, type TrainingRow } from "./training/Matrix";
import { CompletionDrawer } from "./training/CompletionDrawer";

const AGENT = "Training Oversight Agent";
const RANK: Record<QualState, number> = { expired: 0, missing: 1, expiring: 2, valid: 3 };
const PAGE = 30;

type Draft = { key: string; person: Person; qual: Qual; why: string; shift?: Shift; due: number };

/** Rostered shifts still to come where a required qualification is lapsed or missing. */
function rosterFlags(db: Db) {
  const out: { shift: Shift; person: Person; text: string; qualId: string }[] = [];
  db.shifts.forEach((s) => {
    if (!s.personId || s.end <= db.now) return;
    const p = personOf(db, s.personId);
    if (!p) return;
    const site = db.sites.find((x) => x.id === s.siteId);
    rosterChecks(db, p.id, s.id, true)
      .filter((c) => c.kind === "qual" && c.level === "review")
      .forEach((c) => {
        const q = db.quals.find((x) => site?.requires.includes(x.id) && c.text.startsWith(x.name));
        out.push({ shift: s, person: p, text: c.text, qualId: q?.id || "" });
      });
  });
  return out.sort((a, b) => a.shift.start - b.shift.start);
}

const hasOpenTask = (db: Db, personId: string, qualId: string) => db.tasks.some((t) => t.status === "Open" && t.personId === personId && t.qualId === qualId);

export default function Training() {
  const db = useIcts();
  const role = useRole();
  const canEdit = role.can.manageTraining;
  const sum = trainingSummary(db);
  const rows = trainingRows(db);
  const owner = roleOf("training").person;

  /* ── filters (and focus from Performance) ─────────────────────────── */
  const [div, setDiv] = useState("all");
  const [siteId, setSiteId] = useState("all");
  const [show, setShow] = useState("issues");
  const [qualFocus, setQualFocus] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [focus, clearFocus] = useFocus("Training");
  useEffect(() => {
    if (!focus) return;
    if (typeof focus.qualId === "string") setQualFocus(focus.qualId);
    if (typeof focus.state === "string") setShow(focus.state);
    if (typeof focus.siteId === "string") setSiteId(focus.siteId);
    if (typeof focus.personId === "string") {
      const p = personOf(db, focus.personId);
      if (p) setQ(p.name);
      setShow("all");
    }
    setLimit(PAGE);
    clearFocus();
  }, [focus]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows
      .filter((r) => div === "all" || r.person.division === div)
      .filter((r) => siteId === "all" || (siteId === "relief" ? !r.person.siteId : r.person.siteId === siteId))
      .filter((r) => !needle || r.person.name.toLowerCase().includes(needle) || r.person.ref.toLowerCase().includes(needle))
      .filter((r) => {
        if (show === "all") return true;
        const states = qualFocus ? r.quals.filter((x) => x.qual.id === qualFocus).map((x) => x.state) : r.quals.map((x) => x.state);
        if (show === "issues") return states.some((s) => s !== "valid");
        return states.includes(show as QualState);
      })
      .sort((a, b) => {
        const wa = qualFocus ? cellOf(a, db.quals.find((x) => x.id === qualFocus)!).state : a.worst;
        const wb = qualFocus ? cellOf(b, db.quals.find((x) => x.id === qualFocus)!).state : b.worst;
        const ra = wa === "na" ? 4 : RANK[wa];
        const rb = wb === "na" ? 4 : RANK[wb];
        return ra - rb || (b.rostered.length ? 1 : 0) - (a.rostered.length ? 1 : 0) || a.person.last.localeCompare(b.person.last);
      });
  }, [rows, div, siteId, q, show, qualFocus, db.quals]);

  /* ── expiry list, roster flags, agent drafts ──────────────────────── */
  const expiring = useMemo(
    () =>
      rows
        .flatMap((r) => r.quals.filter((x) => x.days != null && x.days >= 0 && x.days <= 60).map((x) => ({ row: r, ...x })))
        .sort((a, b) => (a.days ?? 0) - (b.days ?? 0)),
    [rows],
  );
  const flags = useMemo(() => rosterFlags(db), [db]);
  const drafts = useMemo(() => {
    const seen = new Set<string>();
    const out: Draft[] = [];
    const add = (d: Draft) => {
      if (seen.has(d.key) || hasOpenTask(db, d.person.id, d.qual.id)) return;
      seen.add(d.key);
      out.push(d);
    };
    flags.forEach((f) => {
      const qual = db.quals.find((x) => x.id === f.qualId);
      if (!qual) return;
      add({ key: f.person.id + qual.id, person: f.person, qual, shift: f.shift, why: f.text + ". Rostered " + shiftLabel(db, f.shift) + ".", due: Math.max(db.now + 4 * 60, f.shift.start - 12 * 60) });
    });
    expiring
      .filter((e) => (e.days ?? 99) <= 14)
      .forEach((e) => {
        const next = e.row.rostered[0];
        const exp = isoToMin(e.rec?.expires || "2999-01-01");
        add({ key: e.row.person.id + e.qual.id, person: e.row.person, qual: e.qual, shift: next, why: e.qual.name + " expires " + isoLabel(e.rec?.expires) + (next ? ". Next shift " + shiftLabel(db, next) + "." : "."), due: Math.max(db.now + DAY, exp - 2 * DAY) });
      });
    return out;
  }, [db, flags, expiring]);
  const openTasks = db.tasks.filter((t) => t.status === "Open" && t.source === "Training").sort((a, b) => a.due - b.due);

  const draftTask = (d: Draft) =>
    createTask({
      title: (d.shift && flags.some((f) => f.person.id === d.person.id && f.qualId === d.qual.id) ? "Review evidence before shift: " : "Book refresher: ") + d.qual.name + ", " + d.person.name,
      detail: d.why + " Drafted by the " + AGENT + "; a person decides on the roster.",
      personId: d.person.id,
      qualId: d.qual.id,
      siteId: d.shift?.siteId,
      due: d.due,
      source: "Training",
      owner,
    });

  /* ── import and drawer ─────────────────────────────────────────────── */
  const [imp, setImp] = useState<ImportRun | null>(null);
  const [drawer, setDrawer] = useState<{ key: number; personId?: string; qualId?: string } | null>(null);
  const openDrawer = (personId?: string, qualId?: string) => setDrawer({ key: Date.now(), personId, qualId });

  const sites = db.sites.filter((s) => div === "all" || s.division === div);
  const siteName = siteId === "all" ? "All sites" : siteId === "relief" ? "Relief pool" : db.sites.find((s) => s.id === siteId)?.code || "All sites";
  const quals = db.quals;
  const focusQ = quals.find((x) => x.id === qualFocus) || null;
  const upcomingFlagPeople = new Set(flags.map((f) => f.person.id)).size;

  return (
    <div className="ui-page is-wide">
      <PageHead
        title="Training & compliance"
        sub={
          sum.records.toLocaleString("en-IE") + " evidence records for " + db.people.length + " officers. " +
          sum.expired + " lapsed, " + sum.missing + " missing, " + sum.expiring + " expiring within " + db.settings.expiryWarnDays + " days. " +
          upcomingFlagPeople + " rostered " + (upcomingFlagPeople === 1 ? "officer flags" : "officers flag") + " for review."
        }
        actions={
          <>
            <Btn onClick={() => openDrawer()}>Record completion</Btn>
            <Btn variant="primary" onClick={() => setImp(runImport("articulate"))}>
              Import Articulate 360 completions
            </Btn>
          </>
        }
      />

      {imp && (
        <div className="ib-result" role="status">
          <SimBadge />
          <span>
            Read <b>{imp.records}</b> completions from <b>{imp.file}</b>: {imp.matched} matched to officers on file, {imp.duplicates} already on file and skipped, {imp.unmatched} unmatched.
          </span>
          <button type="button" className="ib-link" onClick={() => goTo("Integrations")}>
            Import history
          </button>
        </div>
      )}

      <div style={{ marginTop: imp ? 14 : 0 }}>
        <AgentLine
          agent={AGENT}
          state={drafts.length ? "waiting" : "complete"}
          action={
            drafts.length ? (
              <Btn variant="primary" size="sm" onClick={() => drafts.forEach(draftTask)}>
                Create {drafts.length} {drafts.length === 1 ? "task" : "tasks"}
              </Btn>
            ) : (
              <Btn size="sm" onClick={() => goTo("Work")}>
                Open tasks
              </Btn>
            )
          }
        >
          {flags.length ? (
            <>
              {flags.length} rostered {flags.length === 1 ? "shift flags" : "shifts flag"} for review before {flags.length === 1 ? "it starts" : "they start"}, starting with {flags[0].person.name} ({flags[0].text.toLowerCase()}) on {shiftLabel(db, flags[0].shift)}.{" "}
            </>
          ) : (
            <>No rostered shift has lapsed or missing evidence. </>
          )}
          {drafts.length ? (
            <>
              I have drafted {drafts.length} refresher {drafts.length === 1 ? "task" : "tasks"} for {owner}: {drafts.slice(0, 3).map((d) => d.person.name + " (" + d.qual.short + ")").join(", ")}
              {drafts.length > 3 ? " and " + (drafts.length - 3) + " more" : ""}. Nothing is created until you say so.
            </>
          ) : (
            <>Every lapsed or soon-to-expire record already has an open task.</>
          )}
        </AgentLine>
      </div>

      <div className="ib-two" style={{ marginTop: 4 }}>
        <div>
          <SectionHead title="Rostered officers to review" meta={flags.length ? flags.length + " shifts this week" : "None this week"} />
          <Card pad={false}>
            {flags.length ? (
              <div className="ui-table" style={{ "--cols": "minmax(0,1.3fr) minmax(0,1.5fr) auto" } as CSSProperties}>
                {flags.map((f, i) => (
                  <div key={f.shift.id + f.text} className="ui-tr" style={{ "--i": i, minHeight: 64 } as CSSProperties}>
                    <span className="ui-td">
                      <PersonCell name={f.person.name} sub={shiftLabel(db, f.shift) + ", " + hhmm(f.shift.start) + " to " + hhmm(f.shift.end)} />
                    </span>
                    <span className="ui-td" style={{ whiteSpace: "normal" }}>
                      <Chip tone="bad" dot>
                        Flagged for review
                      </Chip>
                      <div style={{ marginTop: 4, fontSize: 12.5, color: "var(--dim)" }}>{f.text}</div>
                    </span>
                    <span className="ui-td is-end">
                      <span className="ib-row">
                        <Btn variant="primary" size="sm" onClick={() => goTo("Rostering", { shiftId: f.shift.id })}>
                          Review roster
                        </Btn>
                        <Menu
                          align="end"
                          label={"More for " + f.person.name}
                          trigger={(open, toggle) => (
                            <Btn size="sm" variant="ghost" on={open} onClick={toggle} aria-label="More actions">
                              More
                            </Btn>
                          )}
                          items={[
                            { label: "Record completion", onSelect: () => openDrawer(f.person.id, f.qualId) },
                            { label: "Open in Personnel", onSelect: () => goTo("Personnel", { personId: f.person.id }) },
                          ]}
                        />
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <Empty title="No rostered officer flags for review" sub="Every officer rostered for the rest of the week has current evidence on file for their site." />
            )}
          </Card>
        </div>

        <div>
          <SectionHead title="Expiring in the next 60 days" meta={expiring.length + " records"} />
          <Card pad={false}>
            {expiring.length ? (
              <ExpiryList db={db} items={expiring} canEdit={canEdit} onRecord={openDrawer} onDraft={(e) => {
                const next = e.row.rostered[0];
                const exp = isoToMin(e.rec?.expires || "2999-01-01");
                draftTask({ key: e.row.person.id + e.qual.id, person: e.row.person, qual: e.qual, shift: next, why: e.qual.name + " expires " + isoLabel(e.rec?.expires) + ".", due: Math.max(db.now + DAY, exp - 2 * DAY) });
              }} />
            ) : (
              <Empty title="Nothing expires in the next 60 days" />
            )}
          </Card>
        </div>
      </div>

      <SectionHead
        title="Training matrix"
        meta={filtered.length + " of " + rows.length + " officers" + (focusQ ? ", showing " + focusQ.name : "")}
        actions={
          <div className="ib-legend" aria-hidden="true">
            <span><i data-s="valid" />Valid</span>
            <span><i data-s="expiring" />Expiring</span>
            <span><i data-s="expired" />Lapsed</span>
            <span><i data-s="missing" />Missing</span>
            <span><i data-s="na" />Not required</span>
          </div>
        }
      />
      <div className="ib-row" style={{ marginBottom: 12 }}>
        <Seg
          label="Show"
          size="sm"
          value={show}
          onPick={(id) => { setShow(id); setLimit(PAGE); }}
          items={[
            { id: "issues", label: "Needs review", count: rows.filter((r) => r.worst !== "valid").length },
            { id: "expired", label: "Lapsed", count: sum.expired },
            { id: "missing", label: "Missing", count: sum.missing },
            { id: "expiring", label: "Expiring", count: sum.expiring },
            { id: "all", label: "Everyone" },
          ]}
        />
        <Seg label="Division" size="sm" value={div} onPick={(id) => { setDiv(id); setSiteId("all"); setLimit(PAGE); }} items={[{ id: "all", label: "All" }, { id: "Corporate", label: "Corporate" }, { id: "Aviation", label: "Aviation" }]} />
        <Menu
          label="Site"
          trigger={(open, toggle) => (
            <Btn size="sm" on={open} onClick={toggle}>
              Site: {siteName}
            </Btn>
          )}
          items={[
            { label: "All sites", onSelect: () => setSiteId("all") },
            { label: "Relief pool", onSelect: () => setSiteId("relief") },
            "divider",
            ...sites.map((s) => ({ label: s.code + ", " + s.sector, onSelect: () => { setSiteId(s.id); setLimit(PAGE); } })),
          ]}
        />
        <Menu
          label="Qualification"
          trigger={(open, toggle) => (
            <Btn size="sm" on={open} onClick={toggle}>
              Qualification: {focusQ ? focusQ.short : "All"}
            </Btn>
          )}
          items={[{ label: "All qualifications", onSelect: () => setQualFocus(null) }, "divider", ...quals.map((x) => ({ label: x.name, onSelect: () => setQualFocus(x.id) }))]}
        />
        <div style={{ flex: "1 1 200px", maxWidth: 280 }}>
          <SearchField value={q} onChange={(v) => { setQ(v); setLimit(PAGE); }} placeholder="Search officers" />
        </div>
      </div>
      <Card pad={false}>
        {filtered.length ? (
          <>
            <Matrix
              db={db}
              rows={filtered.slice(0, limit)}
              quals={quals}
              focusQual={qualFocus}
              onCell={(p, x) => openDrawer(p.id, x.id)}
              onPerson={(p) => goTo("Personnel", { personId: p.id })}
            />
            {filtered.length > limit && (
              <div className="ib-more">
                <Btn size="sm" onClick={() => setLimit((l) => l + PAGE * 2)}>
                  Show {Math.min(PAGE * 2, filtered.length - limit)} more of {filtered.length - limit}
                </Btn>
              </div>
            )}
          </>
        ) : (
          <Empty title="No officers match" sub="Try another site, division or search." action={<Btn size="sm" onClick={() => { setShow("all"); setSiteId("all"); setDiv("all"); setQ(""); setQualFocus(null); }}>Clear filters</Btn>} />
        )}
      </Card>

      <SectionHead title="Open training tasks" meta={openTasks.length ? openTasks.length + " open, owned by " + owner : "None open"} />
      <Card pad={false}>
        {openTasks.length ? (
          <div className="ui-table" style={{ "--cols": "minmax(0,2fr) minmax(0,1fr) 140px auto" } as CSSProperties}>
            {openTasks.map((t, i) => (
              <TaskRow key={t.id} t={t} i={i} db={db} canEdit={canEdit} onRecord={openDrawer} />
            ))}
          </div>
        ) : (
          <Empty title="No open training tasks" sub="Tasks the Training Oversight Agent drafts appear here once a person creates them." />
        )}
      </Card>

      {drawer && (
        <CompletionDrawer key={drawer.key} db={db} open onClose={() => setDrawer(null)} personId={drawer.personId} qualId={drawer.qualId} canEdit={canEdit} />
      )}
    </div>
  );
}

function ExpiryList({ db, items, canEdit, onRecord, onDraft }: {
  db: Db;
  items: (TrainingRow["quals"][number] & { row: TrainingRow })[];
  canEdit: boolean;
  onRecord: (personId: string, qualId: string) => void;
  onDraft: (e: TrainingRow["quals"][number] & { row: TrainingRow }) => void;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 7);
  return (
    <>
      <div className="ui-table" style={{ "--cols": "minmax(0,1.4fr) 74px auto" } as CSSProperties}>
        {shown.map((e, i) => {
          const tasked = hasOpenTask(db, e.row.person.id, e.qual.id);
          const next = e.row.rostered[0];
          return (
            <div key={e.row.person.id + e.qual.id} className="ui-tr" style={{ "--i": i, minHeight: 60 } as CSSProperties}>
              <span className="ui-td">
                <PersonCell name={e.row.person.name} sub={e.qual.name + (next ? ", next shift " + shiftLabel(db, next) : "")} />
              </span>
              <span className="ui-td">
                <Chip tone={e.state === "expiring" ? "warn" : "neutral"}>{e.days === 0 ? "Today" : e.days + " days"}</Chip>
              </span>
              <span className="ui-td is-end">
                {tasked ? (
                  <Chip tone="accent">Task open</Chip>
                ) : (
                  <span className="ib-row">
                    <Btn size="sm" variant="primary" onClick={() => onDraft(e)}>
                      Draft reminder
                    </Btn>
                    <Menu
                      align="end"
                      label="More"
                      trigger={(open, toggle) => (
                        <Btn size="sm" variant="ghost" on={open} onClick={toggle} aria-label="More actions">
                          More
                        </Btn>
                      )}
                      items={[
                        { label: canEdit ? "Record completion" : "Record completion (Training role)", onSelect: () => onRecord(e.row.person.id, e.qual.id) },
                        { label: "Open in Personnel", onSelect: () => goTo("Personnel", { personId: e.row.person.id }) },
                      ]}
                    />
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </div>
      {items.length > 7 && (
        <div className="ib-more">
          <Btn size="sm" variant="ghost" onClick={() => setAll((a) => !a)}>
            {all ? "Show fewer" : "Show all " + items.length}
          </Btn>
        </div>
      )}
    </>
  );
}

function TaskRow({ t, i, db, canEdit, onRecord }: { t: Task; i: number; db: Db; canEdit: boolean; onRecord: (personId: string, qualId: string) => void }) {
  const p = personOf(db, t.personId);
  return (
    <div className="ui-tr" style={{ "--i": i, minHeight: 60 } as CSSProperties}>
      <span className="ui-td" style={{ whiteSpace: "normal" }}>
        <b style={{ fontWeight: 500, color: "var(--ink)" }}>{t.title}</b>
        <div style={{ fontSize: 12, color: "var(--faint)", marginTop: 2 }}>{t.detail}</div>
      </span>
      <span className="ui-td">{p ? <PersonCell name={p.name} sub={p.ref} size={22} /> : <span className="ib-muted">No officer</span>}</span>
      <span className="ui-td">
        <Chip tone={t.due < db.now ? "bad" : "neutral"}>Due {stamp(t.due)}</Chip>
      </span>
      <span className="ui-td is-end">
        <span className="ib-row">
          {p && t.qualId && canEdit ? (
            <Btn size="sm" variant="primary" onClick={() => onRecord(p.id, t.qualId!)}>
              Record completion
            </Btn>
          ) : (
            <Btn size="sm" onClick={() => completeTask(t.id)}>
              Mark done
            </Btn>
          )}
          {p && t.qualId && canEdit && (
            <Menu
              align="end"
              label="More"
              trigger={(open, toggle) => (
                <Btn size="sm" variant="ghost" on={open} onClick={toggle} aria-label="More actions">
                  More
                </Btn>
              )}
              items={[{ label: "Mark done without a record", onSelect: () => completeTask(t.id) }]}
            />
          )}
        </span>
      </span>
    </div>
  );
}
