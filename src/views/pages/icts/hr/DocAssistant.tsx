/* The document assistant: the HR Administration Agent classifies the case, gathers the linked
   records and drafts a neutral administrative reply or letter. HR edits, saves, sends for
   approval; an authorised person approves. Drafts only: nothing is sent from the platform. */
import { useEffect, useRef, useState } from "react";
import { Btn, Chip, Seg } from "../../../../components/ui";
import { AgentSteps } from "../../../../components/agent";
import { addCaseNote, approveDraft, resolveCase, saveDraft, updateCase, useIcts, useRole } from "../../../../icts/store";
import { stamp, type Case } from "../../../../icts/model";
import { AgentLine } from "../shared";
import { Ico } from "../../work/Ico";
import { Restricted } from "../people/common";
import { agentSummary, draftFor, DRAFT_KINDS, gatherSteps, kindLabel, kindOfLabel, templateFor, type DraftKind } from "./templates";

const AGENT = "HR Administration Agent";
const STEP_MS = 700;
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function DocAssistant({ c }: { c: Case }) {
  const db = useIcts();
  const role = useRole();
  const canManage = role.can.manageCases;
  const canApprove = role.can.manageCases || role.can.viewHrConfidential;
  const suggested = templateFor(c);
  const [kind, setKind] = useState<DraftKind>(kindOfLabel(c.draft?.type) || suggested);
  const [title, setTitle] = useState(c.draft?.title || "");
  const [body, setBody] = useState(c.draft?.body || "");
  const [run, setRun] = useState<{ steps: string[]; at: number } | null>(null);
  const [outcome, setOutcome] = useState("");
  const timer = useRef<number | null>(null);

  // Load the stored draft when the case (or its saved draft) changes.
  useEffect(() => {
    setKind(kindOfLabel(c.draft?.type) || templateFor(c));
    setTitle(c.draft?.title || "");
    setBody(c.draft?.body || "");
    setRun(null);
    setOutcome("");
  }, [c.id, c.draft?.at, c.draft?.status]);

  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);

  const finish = (k: DraftKind) => {
    const d = draftFor(db, c, k, role.person);
    setTitle(d.title);
    setBody(d.body);
    addCaseNote(c.id, agentSummary(db, c, k), "agent", AGENT);
  };

  const gather = (k: DraftKind) => {
    if (timer.current) window.clearInterval(timer.current);
    const steps = gatherSteps(db, c, k);
    if (reduced()) {
      setRun({ steps, at: steps.length - 1 });
      finish(k);
      return;
    }
    setRun({ steps, at: 0 });
    let i = 0;
    timer.current = window.setInterval(() => {
      i++;
      if (i >= steps.length) {
        if (timer.current) window.clearInterval(timer.current);
        timer.current = null;
        setRun({ steps, at: steps.length - 1 });
        finish(k);
        return;
      }
      setRun({ steps, at: i });
    }, STEP_MS);
  };

  const working = !!run && !!timer.current;
  const saved = c.draft;
  const dirty = !!body && (!saved || saved.body !== body || saved.title !== title || saved.type !== kindLabel(kind));
  const approved = saved?.status === "Approved" && !dirty;
  const awaiting = c.status === "Awaiting approval" && saved?.status === "Draft" && !dirty;
  const resolved = c.status === "Resolved";
  const store = (submit: boolean) => saveDraft(c.id, { type: kindLabel(kind), title: title || kindLabel(kind), body }, submit);

  const agentText = (
    <>
      Classified as <b>{c.type.toLowerCase()}</b>
      {c.links.shiftIds?.length ? ", linked to " + c.links.shiftIds.length + (c.links.shiftIds.length === 1 ? " shift" : " shifts") : ""}
      {c.links.payroll ? " and the week 50 pay line" : ""}. Suggested template: {kindLabel(suggested).toLowerCase()}.
      {" "}I gather the records and draft; I make no employment or disciplinary decisions.
    </>
  );

  return (
    <section className="ih-assist">
      <div className="ih-assist-head">
        <h3>Document assistant</h3>
        {saved && (
          <Chip tone={approved ? "ok" : awaiting ? "accent" : "neutral"}>
            {approved ? "Approved" : awaiting ? "Awaiting approval" : dirty ? "Unsaved changes" : "Draft saved"}
          </Chip>
        )}
        {!saved && body && <Chip>Unsaved draft</Chip>}
      </div>

      <AgentLine
        agent={AGENT}
        state={working ? "working" : body ? "complete" : "waiting"}
        action={
          canManage && !resolved && !body && !working ? (
            <Btn variant="primary" size="sm" onClick={() => gather(kind)}>Gather and draft</Btn>
          ) : undefined
        }
      >
        {agentText}
      </AgentLine>

      {run && <AgentSteps steps={run.steps} at={run.at} live={working} className="ih-steps" />}

      {canManage && !resolved && !approved && (
        <div className="ih-kind">
          <Seg
            label="Template"
            size="sm"
            value={kind}
            onPick={(id) => setKind(id as DraftKind)}
            items={DRAFT_KINDS.map((k) => ({ id: k.id, label: k.label }))}
          />
          {body && !working && (
            <Btn size="sm" variant="ghost" icon={<Ico d="repeat" size={13} />} onClick={() => gather(kind)}>
              Redraft
            </Btn>
          )}
        </div>
      )}

      {body ? (
        <div className="ih-draft">
          <input className="ip-input ih-title" value={title} onChange={(e) => setTitle(e.target.value)} readOnly={!canManage || approved || resolved} aria-label="Draft title" />
          <textarea className="ih-body" value={body} onChange={(e) => setBody(e.target.value)} readOnly={!canManage || approved || resolved} aria-label="Draft text" rows={14} />
          {saved && (
            <p className="ih-meta">
              {saved.type} · saved by {saved.by}, {stamp(saved.at)}
              {saved.approvedBy && saved.approvedAt != null ? " · approved by " + saved.approvedBy + ", " + stamp(saved.approvedAt) : ""}
            </p>
          )}
        </div>
      ) : (
        !working && <p className="ip-hint">{canManage ? "No draft yet. The agent gathers the linked records and writes a first draft for you to edit." : "No draft on this case yet."}</p>
      )}

      {!resolved && body && (
        <div className="ih-actions">
          {canManage && !approved && !awaiting && (
            <>
              <Btn variant="primary" size="sm" disabled={working} onClick={() => store(true)}>Submit for approval</Btn>
              <Btn size="sm" disabled={working || !dirty} onClick={() => store(false)}>Save draft</Btn>
            </>
          )}
          {awaiting && (canApprove ? (
            <>
              <Btn variant="primary" size="sm" icon={<Ico d="check" size={13} sw={2.2} />} onClick={() => approveDraft(c.id)}>Approve draft</Btn>
              {canManage && <Btn size="sm" variant="ghost" onClick={() => updateCase(c.id, { status: "In progress" }, "Withdrew draft from approval")}>Withdraw</Btn>}
            </>
          ) : (
            <span className="ih-why"><Ico d="lock" size={12} sw={2} />Approval needs an HR administrator or the Managing Director. The {role.title} role can read the draft.</span>
          ))}
          {approved && canManage && (
            <div className="ih-resolve">
              <input
                className="ip-input"
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                placeholder={"Outcome, e.g. " + defaultOutcome(c)}
                aria-label="Outcome"
              />
              <Btn variant="primary" size="sm" onClick={() => resolveCase(c.id, outcome.trim() || defaultOutcome(c))}>Resolve case</Btn>
            </div>
          )}
          {approved && !canManage && <span className="ih-why">Approved. HR resolves the case.</span>}
        </div>
      )}
      {resolved && c.outcome && <p className="ih-outcome"><Ico d="check" size={13} sw={2.2} /> {c.outcome}</p>}

      <p className="ih-rule"><Ico d="shield" size={12} sw={2} />Drafts only. Nothing is sent from the platform.</p>
      {!canManage && !canApprove && body && <p className="ip-hint"><Restricted>Editing and approval are limited to HR</Restricted></p>}
    </section>
  );
}

function defaultOutcome(c: Case) {
  if (templateFor(c) === "pay" && c.links.payroll) return "Reply approved and filed. Corrected hours referred to payroll.";
  return "Reply approved and filed on the case.";
}
