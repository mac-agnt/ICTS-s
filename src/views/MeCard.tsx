import { useEffect, useRef, useState } from "react";
import { Seg } from "../components/ui";
import { ROLES, setRole, useRole } from "../icts/store";
import { goTo } from "../icts/nav";
import type { RoleId } from "../icts/model";
import { usePersist } from "../components/usePersist";
import type { Ev } from "./pages/work/calendar/model";
import * as M from "./topbar/model";
import "../styles/me.css";

/* The signed-in card at the foot of the rail: who you are and how reachable you
   are. Available lets everything through; Focus holds anything that isn't urgent
   until the next meeting (or an hour); Away hands approvals to your delegate.
   The top-bar island and Team today read the same status. */

const MODES = [
  { id: "available", label: "Available" },
  { id: "focus", label: "Focus" },
  { id: "away", label: "Away" },
];

function useStatus() {
  const [status, setStatus] = usePersist<M.Status>("me:status", { mode: "available" });
  const [calEvents] = usePersist<Ev[]>("cal:events", []);
  const [filled] = usePersist<string[]>("cal:filled", []);
  const pick = (id: string) => {
    const now = Date.now();
    if (id === "focus") setStatus({ mode: "focus", until: M.focusUntil(M.myMeetings(M.eventsToday(calEvents, filled), now), now) });
    else setStatus({ mode: id as M.Mode });
  };
  return { status, pick };
}

const WORD: Record<M.Mode, string> = { available: "Available", focus: "Focus", away: "Away" };

/** Avatar, name and role. The dot on the avatar is your status. Pressing it opens the
    workspace switcher: the six ICTS HQ roles, each landing on its own home. */
export function MeRow() {
  const { status } = useStatus();
  const role = useRole();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", key);
    };
  }, [open]);
  const pick = (id: RoleId) => {
    setOpen(false);
    if (id === role.id) return;
    setRole(id);
    const r = ROLES.find((x) => x.id === id);
    if (r) goTo(r.home);
  };
  return (
    <div className="me-switch" ref={box}>
      <button type="button" className="me-row is-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} title="Switch workspace">
        <div className={"me-avatar is-" + status.mode} title={WORD[status.mode]}>
          {role.initials}
        </div>
        <div className="me-who">
          <div className="me-name">{role.person}</div>
          <div className="me-role">ICTS Ireland · {role.title}</div>
        </div>
        <svg className="me-caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 14.5 12 9.5l5 5" />
        </svg>
      </button>
      {open && (
        <div className="me-roles" role="menu" aria-label="Switch workspace">
          <div className="me-roles-head">View the platform as</div>
          {ROLES.map((r, i) => (
            <button key={r.id} type="button" role="menuitemradio" aria-checked={r.id === role.id} className={"me-role-item" + (r.id === role.id ? " is-on" : "")} style={{ ["--i" as string]: i }} onClick={() => pick(r.id)}>
              <span className="me-role-av">{r.initials}</span>
              <span className="me-role-txt">
                <span className="me-role-t">{r.title}</span>
                <span className="me-role-s">{r.person} · {r.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Available, Focus or Away, and one line on what that does right now. */
export function MeStatus() {
  const { status, pick } = useStatus();
  const note =
    status.mode === "focus"
      ? "Holding updates until " + M.clock(status.until || Date.now()) + ". Urgent still gets through."
      : status.mode === "away"
        ? M.ME.delegate + " has your approvals. Urgent still gets through."
        : "Everything reaches you as it lands.";
  return (
    <div className="me-status">
      <Seg size="sm" label="Your status" value={status.mode} onPick={pick} items={MODES} />
      <p className="me-status-note" key={status.mode}>
        {note}
      </p>
    </div>
  );
}

/** The collapsed rail's avatar, with the same status dot. */
export function MeMini() {
  const { status } = useStatus();
  const role = useRole();
  return (
    <div className={"me-avatar is-mini is-" + status.mode} title={role.person + ", " + WORD[status.mode]}>
      {role.initials}
    </div>
  );
}
