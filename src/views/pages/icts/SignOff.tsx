/* Sign-off: the final approval queue for the Director of Operations and the Managing
   Director. Submitted pay lines grouped by site, the other decisions waiting on them, and
   the trail of who prepared and verified the batch. Approval is recorded, never paid. */
import { useState, type CSSProperties } from "react";
import "../../../styles/icts-pay.css";
import { ROLES, eur, hrs, stamp, type Site } from "../../../icts/model";
import { decisions, payLines, payrollSummary, type PayLine } from "../../../icts/derive";
import { approveLines, useIcts, useRole } from "../../../icts/store";
import { goTo, type Focus } from "../../../icts/nav";
import { ActorFace } from "../../../components/agent";
import { Btn, Card, Chip, Empty, PageHead, SectionHead } from "../../../components/ui";
import { AgentLine, PersonCell, SimBadge } from "./shared";
import { cls, exportApprovedCsv, lineSite } from "./payroll/common";

type Group = { site: Site; lines: PayLine[]; mins: number; gross: number };

function groupBySite(lines: PayLine[]): Group[] {
  const m = new Map<string, Group>();
  lines.forEach((l) => {
    const site = lineSite(l);
    if (!site) return;
    const g = m.get(site.id) || { site, lines: [], mins: 0, gross: 0 };
    g.lines.push(l);
    g.mins += l.verifiedMins;
    g.gross += l.gross;
    m.set(site.id, g);
  });
  return Array.from(m.values()).sort((a, b) => a.site.code.localeCompare(b.site.code));
}

/** "11.5 h × €17.00 = €195.50" */
const sumLine = (l: PayLine) => hrs(l.verifiedMins) + " × " + eur(l.rate) + " = " + eur(l.gross);

function SiteGroup({ g, pay, canApprove, i }: { g: Group; pay: boolean; canApprove: boolean; i: number }) {
  const [open, setOpen] = useState(g.lines.length <= 3);
  return (
    <Card pad={false} style={{ "--i": Math.min(i, 8) } as CSSProperties}>
      <button type="button" className="ip-grp-head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg className={cls("ip-chev", open && "is-open")} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9.5 6l6 6-6 6" />
        </svg>
        <span className="ip-grp-title">
          <b>{g.site.code}</b>
          <small>{g.site.sector} · {g.site.division}</small>
        </span>
        <span className="ip-grp-n">{g.lines.length} line{g.lines.length === 1 ? "" : "s"}</span>
        <span className="ip-num">{hrs(g.mins)}</span>
        {pay && <span className="ip-num ip-grp-gross">{eur(Math.round(g.gross * 100) / 100)}</span>}
      </button>
      {open && (
        <div className="ip-grp-body">
          {g.lines.map((l) => (
            <div key={l.person.id} className="ip-grp-row">
              <PersonCell name={l.person.name} sub={l.rows.length + " shift" + (l.rows.length === 1 ? "" : "s") + " · prepared by " + (l.pay?.by || "") + (l.pay ? ", " + stamp(l.pay.at) : "")} size={24} />
              <span className="ip-num ip-grp-calc">{pay ? sumLine(l) : hrs(l.verifiedMins)}</span>
              <Btn size="sm" variant="ghost" onClick={() => goTo("Payroll", { personId: l.person.id })}>
                Evidence
              </Btn>
            </div>
          ))}
          {canApprove && (
            <div className="ip-row is-end ip-grp-foot">
              <Btn size="sm" onClick={() => approveLines(g.lines.map((l) => l.person.id))}>
                Approve {g.site.code} only
              </Btn>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default function SignOff() {
  const db = useIcts();
  const role = useRole();
  const lines = payLines(db);
  const sum = payrollSummary(db);
  const submitted = lines.filter((l) => l.status === "Submitted");
  const approved = lines.filter((l) => l.status === "Approved");
  const groups = groupBySite(submitted);
  const others = decisions(db).filter((d) => d.kind !== "payroll");
  const canApprove = role.can.approvePay;
  const pay = role.can.viewPay;
  const subMins = submitted.reduce((t, l) => t + l.verifiedMins, 0);
  const subGross = Math.round(submitted.reduce((t, l) => t + l.gross, 0) * 100) / 100;
  const appGross = Math.round(approved.reduce((t, l) => t + l.gross, 0) * 100) / 100;
  const approvers = ROLES.filter((r) => r.can.approvePay).map((r) => r.person + " (" + r.title + ")");
  const trail = db.audit.filter((a) => a.module === "Payroll" || a.module === "Sign-off" || (a.module === "Attendance" && /Resolved|Matched|confirmed/i.test(a.action))).slice(0, 14);
  const [showApproved, setShowApproved] = useState(false);

  const meta = [
    submitted.length + " line" + (submitted.length === 1 ? "" : "s") + " awaiting approval",
    hrs(subMins) + " verified",
    sum.exception + " held back with exceptions",
    others.length + " other decision" + (others.length === 1 ? "" : "s"),
  ].join(" · ");

  return (
    <div className="ui-page">
      <PageHead
        title="Sign-off"
        sub={meta}
        actions={
          <Btn
            variant="primary"
            disabled={!canApprove || !submitted.length}
            title={!canApprove ? "Only " + approvers.join(" or ") + " can approve" : !submitted.length ? "Nothing submitted yet" : undefined}
            onClick={() => approveLines(submitted.map((l) => l.person.id))}
          >
            Approve {submitted.length || ""} line{submitted.length === 1 ? "" : "s"}
          </Btn>
        }
      />

      {!canApprove && (
        <div className="ip-gap">
          <Card>
            <p className="ip-src-note">
              Final approval sits with {approvers.join(" or ")}. You are signed in as {role.person}, {role.title}, so you can review the queue but not approve it.
            </p>
          </Card>
        </div>
      )}

      <div className="ip-gap">
        <AgentLine agent="Payroll Verification Agent" state={submitted.length ? "waiting" : "complete"}>
          {submitted.length
            ? submitted.length + " line" + (submitted.length === 1 ? " is" : "s are") + " verified across roster, clocks, timesheet and Planet and waiting for your decision" + (pay ? ", " + eur(subGross) + " illustrative gross" : "") + ". " + (sum.exception ? sum.exception + " lines with open exceptions stay out of this batch until someone resolves them." : "No lines are held back.")
            : "Nothing is waiting for final approval. Submitted lines from Payroll validation arrive here."}
        </AgentLine>
      </div>

      <SectionHead title="Awaiting final approval" meta={db.batch.label + " · pay date " + db.batch.payDate} />
      {groups.length ? (
        <div className="ip-groups">
          {groups.map((g, i) => (
            <SiteGroup key={g.site.id} g={g} i={i} pay={pay} canApprove={canApprove} />
          ))}
        </div>
      ) : (
        <Card>
          <Empty
            title="Nothing waiting for sign-off"
            sub="Verified lines appear here once the payroll administrator submits them."
            action={<Btn size="sm" onClick={() => goTo("Payroll", { status: "Verified" })}>Open Payroll validation</Btn>}
          />
        </Card>
      )}

      <SectionHead title="Batch status" meta={db.batch.id} actions={<Chip tone={db.batch.status === "Approved" || db.batch.status === "Exported" ? "ok" : db.batch.status === "Awaiting final approval" ? "accent" : "neutral"}>{db.batch.status}</Chip>} />
      <Card>
        <div className="ip-batch">
          <div>
            <b className="ip-big">{approved.length}</b>
            <small className="ip-dim">lines approved{pay && approved.length ? ", " + eur(appGross) + " illustrative gross" : ""}</small>
          </div>
          <div className="ip-batch-facts">
            {db.batch.submittedBy && <span>Submitted by {db.batch.submittedBy}{db.batch.submittedAt != null ? ", " + stamp(db.batch.submittedAt) : ""}</span>}
            {db.batch.approvedBy && <span>Approved by {db.batch.approvedBy}{db.batch.approvedAt != null ? ", " + stamp(db.batch.approvedAt) : ""}</span>}
            {db.batch.exportedAt != null && <span>Exported {stamp(db.batch.exportedAt)} (simulated)</span>}
            {!db.batch.submittedBy && <span>Nothing submitted yet.</span>}
          </div>
          {approved.length > 0 && (
            <div className="ip-row is-end">
              <SimBadge />
              <Btn disabled={!pay} onClick={exportApprovedCsv}>Export batch (CSV, simulated)</Btn>
            </div>
          )}
        </div>
        {approved.length > 0 && (
          <>
            <button type="button" className="ip-link" onClick={() => setShowApproved((v) => !v)}>
              {showApproved ? "Hide approved lines" : "Show approved lines"}
            </button>
            {showApproved && (
              <div className="ip-grp-body is-flat">
                {approved.map((l) => (
                  <div key={l.person.id} className="ip-grp-row">
                    <PersonCell name={l.person.name} sub={(lineSite(l)?.code || "") + " · approved by " + (l.pay?.by || "") + (l.pay ? ", " + stamp(l.pay.at) : "")} size={24} />
                    <span className="ip-num ip-grp-calc">{pay ? sumLine(l) : hrs(l.verifiedMins)}</span>
                    <Chip tone="ok">Approved</Chip>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        <p className="ip-src-note">Approval is recorded here and in the audit trail. Payroll is still run in Planet by the payroll team; nothing is paid from this platform.</p>
      </Card>

      <div className="ui-grid is-2 ip-gap-top">
        <Card title="Other decisions" meta={others.length ? others.length + " waiting on an authorised person" : "None waiting"}>
          {others.length ? (
            <ul className="ip-dec">
              {others.map((d) => (
                <li key={d.id}>
                  <span>
                    <b>{d.title}</b>
                    <small>{d.meta}</small>
                  </span>
                  <Btn size="sm" onClick={() => goTo(d.page, (d.extra || {}) as Focus)}>Open</Btn>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ip-src-note">Roster changes, overtime and HR documents that need approval show here.</p>
          )}
        </Card>
        <Card title="Who prepared and verified" meta="Latest payroll, sign-off and reconciliation entries">
          <ul className="ip-trail">
            {trail.map((a) => (
              <li key={a.id}>
                <ActorFace name={a.actor} size={20} />
                <span>
                  <b>{a.actor}</b> {a.action.charAt(0).toLowerCase() + a.action.slice(1)}: {a.target}.{a.detail && (pay || !a.detail.includes("€")) ? " " + a.detail : ""}
                  <small>{stamp(a.at)}</small>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
