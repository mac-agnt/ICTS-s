/* HR & cases: the case inbox on the left, the case in hand on the right with its linked
   records, notes and the HR Administration Agent's document assistant.
   The agent drafts; HR edits and approves; nothing is sent from the platform. */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Btn, Card, Chip, Empty, PageHead, Tabs } from "../../../components/ui";
import { useIcts, useRole } from "../../../icts/store";
import { openCases, overdueCases, personOf } from "../../../icts/derive";
import type { Case, CaseStatus } from "../../../icts/model";
import { useFocus } from "../../../icts/nav";
import { Ico } from "../work/Ico";
import { ago, dueText, Restricted } from "./people/common";
import CaseView, { STATUS_TONE } from "./hr/CaseView";
import NewCase from "./hr/NewCase";
import "../../../styles/icts-people.css";

const TABS: CaseStatus[] = ["New", "In progress", "Awaiting approval", "Resolved"];
const PRI = { High: 0, Normal: 1, Low: 2 } as const;

export default function HR() {
  const db = useIcts();
  const role = useRole();
  const [tab, setTab] = useState<CaseStatus>("New");
  const [sel, setSel] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [focus, clearFocus] = useFocus("HR");

  useEffect(() => {
    if (!focus?.caseId) return;
    const c = db.cases.find((x) => x.id === focus.caseId);
    if (c) {
      setTab(c.status);
      setSel(c.id);
    }
    clearFocus();
  }, [focus?.t]);

  const list = useMemo(
    () =>
      db.cases
        .filter((c) => c.status === tab)
        .sort((a, b) => (tab === "Resolved" ? b.opened - a.opened : PRI[a.priority] - PRI[b.priority] || a.due - b.due)),
    [db, tab],
  );
  const current = db.cases.find((c) => c.id === sel) || list[0] || null;

  useEffect(() => {
    if (!sel && current) setSel(current.id);
  }, [sel, current?.id]);

  // When the selected case moves to another tab (it was submitted or resolved), follow it.
  useEffect(() => {
    const c = db.cases.find((x) => x.id === sel);
    if (c && c.status !== tab) setTab(c.status);
  }, [sel && db.cases.find((x) => x.id === sel)?.status]);

  const open = openCases(db);
  const overdue = overdueCases(db);
  const awaiting = db.cases.filter((c) => c.status === "Awaiting approval").length;
  const meta =
    open.length + " open " + (open.length === 1 ? "case" : "cases") + " · " + overdue.length + " overdue · " + awaiting + " awaiting approval · " +
    db.cases.filter((c) => c.status === "Resolved").length + " resolved";

  return (
    <div className="ui-page">
      <PageHead
        title="HR & cases"
        sub={meta}
        actions={
          <Btn
            variant="primary"
            icon={<Ico d="plus" size={14} sw={2} />}
            disabled={!role.can.manageCases}
            title={role.can.manageCases ? "" : "Opening cases is limited to HR administrators"}
            onClick={() => setCreating(true)}
          >
            New case
          </Btn>
        }
      >
        <Tabs
          label="Case status"
          value={tab}
          onPick={(id) => { setTab(id as CaseStatus); setSel(null); }}
          items={TABS.map((t) => ({ id: t, label: t, count: db.cases.filter((c) => c.status === t).length }))}
        />
      </PageHead>

      {!role.can.viewHrConfidential && (
        <p className="ip-note">
          <Ico d="lock" size={13} sw={1.9} />
          You are signed in as {role.title}. You see case references, types, officers and dates; confidential requests and all case notes stay with HR.
        </p>
      )}

      <div className="ih-split">
        <Card pad={false} className="ih-inbox">
          {list.length === 0 ? (
            <Empty title={"No " + tab.toLowerCase() + " cases"} sub="Cases arrive from the HR mailbox and from the agents." />
          ) : (
            <ul>
              {list.map((c, i) => (
                inboxRow(c, i, current?.id === c.id, () => setSel(c.id))
              ))}
            </ul>
          )}
        </Card>
        {current ? <CaseView key={current.id} c={current} /> : <Card><Empty title="Pick a case" sub="Choose a case from the inbox to see the request and its records." /></Card>}
      </div>

      <NewCase
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          setTab("New");
          setSel(id);
        }}
      />
    </div>
  );

  function inboxRow(c: Case, i: number, on: boolean, onPick: () => void) {
    const p = personOf(db, c.personId);
    const hidden = c.confidential && !role.can.viewHrConfidential;
    const late = c.status !== "Resolved" && c.due < db.now;
    return (
      <li key={c.id} style={{ "--i": i } as CSSProperties}>
        <button type="button" className={"ih-row" + (on ? " is-on" : "")} onClick={onPick} aria-current={on || undefined}>
          <div className="ih-row-top">
            <span className="ih-ref">{c.ref}</span>
            <Chip tone={c.type === "Pay query" ? "accent" : "neutral"}>{c.type}</Chip>
            {c.priority === "High" && c.status !== "Resolved" && <Chip tone="warn">High</Chip>}
          </div>
          <b className="ih-row-subj">{hidden ? <Restricted>Confidential case</Restricted> : c.subject}</b>
          <div className="ih-row-meta">
            <span>{p?.name || "Unknown officer"}</span>
            <span>
              {ago(db, c.opened)} old · <span className={late ? "ih-bad" : ""}>{c.status === "Resolved" ? "resolved" : dueText(db, c.due)}</span>
            </span>
          </div>
          {c.status !== tab && <Chip tone={STATUS_TONE[c.status]}>{c.status}</Chip>}
        </button>
      </li>
    );
  }
}
