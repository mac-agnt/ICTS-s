/* Payroll validation: one line per officer for the week's batch, checked across the roster,
   ID card clocks, supervisor timesheets and Planet. Verified lines go to Sign-off for final
   approval. Nothing here runs payroll; the export is a simulated file. */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import "../../../styles/icts-pay.css";
import { STAGES, eur, eur0, hrs, stamp } from "../../../icts/model";
import { payLines, payrollSummary, resolvedRows, statusTone, type LineStatus, type PayLine } from "../../../icts/derive";
import { holdLine, submitLines, useIcts, useRole } from "../../../icts/store";
import { goTo, useFocus } from "../../../icts/nav";
import { Btn, Card, Check, Chip, Empty, IconBtn, Menu, PageHead, SearchField, SectionHead, Seg, Stat } from "../../../components/ui";
import { AgentLine, PersonCell, SimBadge } from "./shared";
import { cls, exportApprovedCsv, lineSites } from "./payroll/common";
import { Pipeline } from "./payroll/Pipeline";
import { LineDrawer } from "./payroll/LineDrawer";

const STATUSES: LineStatus[] = ["Exception", "Awaiting data", "Verified", "Submitted", "Approved", "Held"];
const PAGE = 60;

/** Sum one source across a line's shifts; says how many shifts it covers when some are missing. */
function srcSum(l: PayLine, pick: (r: PayLine["rows"][number]) => number | null) {
  const vals = l.rows.map(pick);
  const have = vals.filter((v): v is number => v != null);
  if (!have.length) return <span className="ip-dim">Pending</span>;
  const total = have.reduce((t, v) => t + v, 0);
  return (
    <>
      {hrs(total)}
      {have.length < vals.length && <small className="ip-dim"> ({have.length}/{vals.length})</small>}
    </>
  );
}

export default function Payroll() {
  const db = useIcts();
  const role = useRole();
  const [focus, clearFocus] = useFocus("Payroll");
  const lines = payLines(db);
  const sum = payrollSummary(db);
  const [status, setStatus] = useState<"all" | LineStatus>("all");
  const [stage, setStage] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [holding, setHolding] = useState(false);
  const [reason, setReason] = useState("");
  const pay = role.can.viewPay;

  useEffect(() => {
    if (!focus) return;
    if (typeof focus.personId === "string") setOpen(focus.personId);
    if (typeof focus.status === "string" && (STATUSES as string[]).includes(focus.status)) setStatus(focus.status as LineStatus);
    clearFocus();
  }, [focus?.t]);

  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return lines.filter(
      (l) =>
        (status === "all" || l.status === status) &&
        (stage == null || l.stage === stage) &&
        (!n || (l.person.name + " " + l.person.ref + " " + lineSites(l).join(" ")).toLowerCase().includes(n)),
    );
  }, [lines, status, stage, q]);

  // Drop selections that no longer apply.
  const selected = lines.filter((l) => sel.has(l.person.id));
  const selVerified = selected.filter((l) => l.status === "Verified");
  const allVerified = lines.filter((l) => l.status === "Verified");
  const toSubmit = selected.length ? selVerified : allVerified;
  const needPerson = sum.exception + sum.held;
  const openLine = open ? lines.find((l) => l.person.id === open) || null : null;
  const resolvedCount = resolvedRows(db).length;
  const approvedLines = lines.filter((l) => l.status === "Approved");

  const toggle = (id: string, on: boolean) =>
    setSel((s) => {
      const n = new Set(s);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });
  const visibleIds = shown.slice(0, limit).map((l) => l.person.id);
  const allOn = visibleIds.length > 0 && visibleIds.every((id) => sel.has(id));
  const someOn = visibleIds.some((id) => sel.has(id));

  const submit = () => {
    if (!toSubmit.length) return;
    submitLines(toSubmit.map((l) => l.person.id));
    setSel(new Set());
  };
  const holdSelected = () => {
    selected.forEach((l) => holdLine(l.person.id, reason.trim()));
    setHolding(false);
    setReason("");
    setSel(new Set());
  };

  const cols = pay
    ? "28px minmax(180px,1.6fr) 74px 50px repeat(5,minmax(62px,.7fr)) 64px 86px 118px 32px"
    : "28px minmax(180px,1.6fr) 74px 50px repeat(5,minmax(62px,.7fr)) 118px 32px";

  const meta = [db.batch.id, "pay date " + db.batch.payDate, sum.lines + " lines", sum.readiness + "% ready"].join(" · ");

  return (
    <div className="ui-page is-wide">
      <PageHead
        title="Payroll validation"
        sub={meta}
        actions={
          <Btn
            variant="primary"
            disabled={!role.can.preparePay || !toSubmit.length}
            title={!role.can.preparePay ? role.title + " can't prepare pay lines" : !toSubmit.length ? "No verified lines to submit" : undefined}
            onClick={submit}
          >
            Submit {toSubmit.length ? toSubmit.length + " " : ""}verified line{toSubmit.length === 1 ? "" : "s"} for approval
          </Btn>
        }
      />

      <Pipeline lines={lines} active={stage} onPick={setStage} />

      <div className="ip-gap">
        <AgentLine
          agent="Payroll Verification Agent"
          state={needPerson ? "waiting" : "complete"}
          action={
            sum.exception ? (
              <Btn size="sm" onClick={() => { setStatus("Exception"); setStage(null); }}>
                Show exceptions
              </Btn>
            ) : undefined
          }
        >
          {sum.autoMatched} line{sum.autoMatched === 1 ? "" : "s"} auto-matched across four sources, {needPerson} need{needPerson === 1 ? "s" : ""} a person.{" "}
          {sum.awaiting ? sum.awaiting + " are waiting for timesheets or Planet records, which is normal mid-week. " : ""}
          Verified lines go to the Director of Operations or the Managing Director for final approval. Payroll itself still runs in Planet.
        </AgentLine>
      </div>

      <div className="ip-bar">
        <Seg
          size="sm"
          label="Line status"
          value={status}
          onPick={(id) => setStatus(id as "all" | LineStatus)}
          items={[{ id: "all", label: "All", count: lines.length }].concat(
            STATUSES.map((s) => ({ id: s, label: s, count: lines.filter((l) => l.status === s).length })),
          )}
        />
        {stage != null && (
          <Btn size="sm" variant="ghost" onClick={() => setStage(null)}>
            Stopped at: {STAGES[stage]}. Clear
          </Btn>
        )}
        <span className="ui-spacer" />
        {selected.length > 0 && !holding && (
          <div className="ui-bulk" role="group" aria-label={selected.length + " lines selected"}>
            <span>{selected.length} selected</span>
            <Btn size="sm" disabled={!role.can.preparePay || !selVerified.length} onClick={submit}>
              Submit {selVerified.length || ""}
            </Btn>
            <Btn size="sm" disabled={!role.can.preparePay} onClick={() => setHolding(true)}>
              Hold
            </Btn>
            <Btn size="sm" onClick={() => setSel(new Set())}>
              Clear
            </Btn>
          </div>
        )}
        {holding && (
          <div className="ip-holdbar">
            <input className="ip-input" autoFocus value={reason} placeholder={"Why hold " + selected.length + " line" + (selected.length === 1 ? "" : "s")} onChange={(e) => setReason(e.target.value)} />
            <Btn size="sm" variant="ghost" onClick={() => setHolding(false)}>Cancel</Btn>
            <Btn size="sm" variant="primary" disabled={reason.trim().length < 3} onClick={holdSelected}>Hold</Btn>
          </div>
        )}
        <SearchField value={q} onChange={setQ} placeholder="Search officer or site" />
      </div>

      <Card pad={false}>
        <div className="ui-table ip-table" style={{ "--cols": cols } as CSSProperties}>
          <div className="ui-tr is-head">
            <Check checked={allOn} mixed={!allOn && someOn} onChange={(on) => setSel((s) => { const n = new Set(s); visibleIds.forEach((id) => (on ? n.add(id) : n.delete(id))); return n; })} label="Select all shown" />
            <span>Officer</span>
            <span>Site</span>
            <span className="is-end">Shifts</span>
            <span className="is-end" title="Includes the 30 min unpaid break">Rostered</span>
            <span className="is-end" title="ID card clock-in to clock-out">Recorded</span>
            <span className="is-end" title="Supervisor timesheet, before the break">Timesheet</span>
            <span className="is-end" title="Planet pay hours, after the break">Planet</span>
            <span className="is-end">Payable</span>
            {pay && <span className="is-end">Rate</span>}
            {pay && <span className="is-end">Gross</span>}
            <span>Status</span>
            <span />
          </div>
          {shown.slice(0, limit).map((l, i) => {
            const id = l.person.id;
            const site = lineSites(l);
            return (
              <div key={id} className={cls("ui-tr is-click", sel.has(id) && "is-selected")} style={{ "--i": Math.min(i, 14) } as CSSProperties} onClick={() => setOpen(id)}>
                <Check checked={sel.has(id)} onChange={(on) => toggle(id, on)} label={"Select " + l.person.name} />
                <span className="ui-td">
                  <PersonCell name={l.person.name} sub={l.person.ref + (l.person.relief ? " · relief" : "")} size={24} />
                </span>
                <span className="ui-td">{site.slice(0, 2).join(", ") + (site.length > 2 ? " +" + (site.length - 2) : "")}</span>
                <span className="ui-td is-num">{l.rows.length}</span>
                <span className="ui-td is-num">{hrs(l.scheduledMins)}</span>
                <span className="ui-td is-num">{srcSum(l, (r) => r.recordedMins)}</span>
                <span className="ui-td is-num">{srcSum(l, (r) => (r.timesheet ? r.timesheet.minutes : null))}</span>
                <span className="ui-td is-num">{srcSum(l, (r) => (r.planet ? Math.round(r.planet.hours * 60) : null))}</span>
                <span className="ui-td is-num">
                  <b>{hrs(l.verifiedMins)}</b>
                  {l.pendingMins > 0 && <small className="ip-dim"> +{hrs(l.pendingMins)}</small>}
                </span>
                {pay && <span className="ui-td is-num">{eur(l.rate)}</span>}
                {pay && <span className="ui-td is-num">{l.gross > 0 ? eur(l.gross) : <span style={{ color: "var(--faint)" }}>Pending</span>}</span>}
                <span className="ui-td ip-status">
                  <Chip tone={statusTone(l.status)}>{l.status}</Chip>
                  {l.changed && <Chip tone="warn">Changed</Chip>}
                </span>
                <span className="ui-td is-end" onClick={(e) => e.stopPropagation()}>
                  <Menu
                    align="end"
                    label={"Actions for " + l.person.name}
                    trigger={(_, toggleMenu) => (
                      <IconBtn label="More" onClick={toggleMenu}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" /></svg>
                      </IconBtn>
                    )}
                    items={[
                      { label: "Open line", onSelect: () => setOpen(id) },
                      ...(l.openIssues.length ? [{ label: "Open exception in Attendance", onSelect: () => goTo("Attendance", { shiftId: l.openIssues[0].shiftId }) }] : []),
                      ...(role.can.preparePay && l.status === "Verified" ? [{ label: "Submit for approval", onSelect: () => submitLines([id]) }] : []),
                      ...(role.can.preparePay && l.status !== "Held" && l.status !== "Approved" ? [{ label: "Hold for review", onSelect: () => setOpen(id) }] : []),
                    ]}
                  />
                </span>
              </div>
            );
          })}
          {!shown.length && <Empty title="No lines match" sub="Change the status or stage filter." />}
          {shown.length > limit && (
            <div className="ip-more">
              <Btn size="sm" variant="ghost" onClick={() => setLimit((n) => n + PAGE * 3)}>
                Show more ({shown.length - limit} left)
              </Btn>
            </div>
          )}
        </div>
      </Card>

      <SectionHead title="Batch report" meta={db.batch.label + " · " + db.batch.status} actions={<SimBadge>Illustrative figures</SimBadge>} />
      <div className="ui-grid is-4">
        <Card style={{ "--i": 0 } as CSSProperties}>
          <Stat label="Verified hours" value={hrs(sum.verifiedMins, 1)} note={sum.lines + " officers in the batch"} />
        </Card>
        <Card style={{ "--i": 1 } as CSSProperties}>
          {pay ? <Stat label="Illustrative gross" value={eur0(sum.gross)} note="Configured rates. Not a payroll run." /> : <Stat label="Lines ready" value={sum.ready} note={"of " + sum.lines} />}
        </Card>
        <Card style={{ "--i": 2 } as CSSProperties}>
          <Stat label="Exceptions resolved" value={resolvedCount} note={sum.exceptionShifts + " still open"} tone={sum.exceptionShifts ? "warn" : "ok"} />
        </Card>
        <Card style={{ "--i": 3 } as CSSProperties}>
          <Stat label="Approved lines" value={sum.approved} note={sum.submitted + " awaiting sign-off"} tone={sum.approved ? "ok" : undefined} />
        </Card>
      </div>
      <div className="ip-gap">
        <Card>
          <div className="ip-row">
            <div className="ip-export-txt">
              <b>Export batch (CSV, simulated)</b>
              <p className="ip-src-note">
                Saves the approved lines as a CSV file on this computer, in the shape a Planet import could take. Nothing is sent to Planet and no payroll is run.
                {db.batch.exportedAt != null ? " Last exported " + stamp(db.batch.exportedAt) + "." : ""}
              </p>
            </div>
            <SimBadge />
            <Btn
              disabled={!approvedLines.length || !role.can.viewPay}
              title={!approvedLines.length ? "Approve lines in Sign-off first" : !role.can.viewPay ? role.title + " can't see pay figures" : undefined}
              onClick={exportApprovedCsv}
            >
              Export {approvedLines.length} approved line{approvedLines.length === 1 ? "" : "s"}
            </Btn>
          </div>
        </Card>
      </div>

      <LineDrawer db={db} line={openLine} onClose={() => setOpen(null)} />
    </div>
  );
}
