/* Small pieces every ICTS workspace shares. Build pages from ui.tsx first; these only add
   what ICTS needs on top: the "Simulated" marker, an agent's proposal line, and a person cell. */
import type { ReactNode } from "react";
import { ActorFace } from "../../../components/agent";
import { Avatar, Chip } from "../../../components/ui";

/** Marks anything that stands in for a real system. Integrations, imports, exports. */
export function SimBadge({ children = "Simulated" }: { children?: ReactNode }) {
  return <Chip tone="neutral" className="icts-sim">{children}</Chip>;
}

/** An agent's proposal: its face, its name, what it found, and the action a person takes. */
export function AgentLine({ agent, children, action, state = "waiting" }: { agent: string; children: ReactNode; action?: ReactNode; state?: string }) {
  return (
    <div className="icts-agentline">
      <ActorFace name={agent} size={28} state={state} />
      <div className="icts-agentline-body">
        <div className="icts-agentline-who">{agent}</div>
        <div className="icts-agentline-text">{children}</div>
      </div>
      {action && <div className="icts-agentline-act">{action}</div>}
    </div>
  );
}

/** A person in a table row: avatar, name and one line under it. */
export function PersonCell({ name, sub, size = 26 }: { name: string; sub?: ReactNode; size?: number }) {
  return (
    <span className="ui-who">
      <Avatar name={name} size={size} />
      <span className="icts-who-txt">
        <b>{name}</b>
        {sub && <small>{sub}</small>}
      </span>
    </span>
  );
}

/** A labelled fact, for evidence panels and drawers. */
export function Fact({ k, children }: { k: ReactNode; children: ReactNode }) {
  return (
    <div className="icts-fact">
      <span>{k}</span>
      <b>{children}</b>
    </div>
  );
}
