/* "Run demo": the button in the top bar and the live walkthrough's overlay (console,
   cursor and spotlight). The walkthrough itself lives in src/icts/demoRun.ts. */
import "../../styles/icts-demo.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { SCENES, elapsedMs, pauseDemo, resumeDemo, setDemoSpeed, spotTarget, startDemo, stopDemo, useDemo, type CheckId } from "../../icts/demoRun";
import { useIcts } from "../../icts/store";
import { stamp } from "../../icts/model";
import { ActorFace } from "../../components/agent";

const CHECKS: { id: CheckId; label: string; by: string }[] = [
  { id: "clock", label: "Roster against ID card clocks", by: "Attendance agent" },
  { id: "timesheet", label: "ID card against supervisor timesheet", by: "Attendance agent" },
  { id: "planet", label: "Timesheet against Planet pay hours", by: "Payroll agent" },
  { id: "final", label: "Final review and approval", by: "Alan McEvoy" },
];

const mmss = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};

export function DemoButton() {
  const d = useDemo();
  const busy = d.status === "running" || d.status === "paused";
  return (
    <button type="button" className="dm-run" onClick={() => (busy ? undefined : startDemo())} disabled={busy} title="Play the full cycle for one officer, from roster to final approval">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M7 4.8v14.4a1 1 0 0 0 1.5.86l11.6-7.2a1 1 0 0 0 0-1.72L8.5 3.94A1 1 0 0 0 7 4.8Z" />
      </svg>
      <span>{busy ? "Demo running" : "Run demo"}</span>
    </button>
  );
}

function Spotlight({ token }: { token: number }) {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const el = spotTarget();
      const r = ring.current;
      if (r) {
        if (el && el.isConnected) {
          const b = el.getBoundingClientRect();
          const pad = 6;
          r.style.opacity = "1";
          r.style.width = b.width + pad * 2 + "px";
          r.style.height = b.height + pad * 2 + "px";
          r.style.transform = `translate(${b.left - pad}px, ${b.top - pad}px)`;
        } else r.style.opacity = "0";
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [token]);
  return <div ref={ring} className="dm-spot" aria-hidden="true" />;
}

export function DemoOverlay() {
  const d = useDemo();
  const db = useIcts();
  const [, setNow] = useState(0);
  const active = d.status !== "idle";
  useEffect(() => {
    if (d.status !== "running") return;
    const t = window.setInterval(() => setNow((n) => n + 1), 500);
    return () => window.clearInterval(t);
  }, [d.status]);
  if (!active) return null;

  const done = d.status === "done";
  const paused = d.status === "paused";
  const scene = SCENES[Math.max(0, d.scene)];
  const fresh = Math.max(0, db.audit.length - d.auditFrom);
  const feed = db.audit.slice(0, fresh).filter((a) => a.action !== "Switched workspace").slice(0, 3);
  const manual = d.checks.final ? 1 : 0;
  const auto = (["clock", "timesheet", "planet"] as CheckId[]).filter((c) => d.checks[c]).length;

  return createPortal(
    <>
      {!done && !paused && <div className="dm-catch" aria-hidden="true" />}
      {!done && <Spotlight token={d.spot} />}
      {!done && (
        <div
          className={"dm-cursor" + (d.cursor.on ? " is-on" : "")}
          style={{ transform: `translate(${d.cursor.x}px, ${d.cursor.y}px)` } as CSSProperties}
          aria-hidden="true"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4.5 3.2 19 11.1l-6.2 1.6-3 5.8L4.5 3.2Z" fill="var(--ink)" stroke="var(--bg)" strokeWidth="1.4" strokeLinejoin="round" />
          </svg>
          <i key={d.cursor.press} className={d.cursor.press ? "dm-press" : undefined} />
        </div>
      )}

      <section className="dm-console" role="status" aria-live="polite" aria-label="Live walkthrough">
        <header className="dm-head">
          <span className={"dm-live" + (paused ? " is-paused" : done ? " is-done" : "")}>
            <i />
            {done ? "Walkthrough complete" : paused ? "Paused" : "Live walkthrough"}
          </span>
          <span className="dm-clock">{stamp(db.now)}</span>
          <span className="dm-time">{mmss(elapsedMs(d))}</span>
        </header>

        <div className="dm-track" aria-hidden="true">
          {SCENES.map((_, i) => (
            <i key={i} className={i < d.scene || done ? "is-done" : i === d.scene ? "is-on" : undefined} />
          ))}
        </div>

        {done ? (
          <div className="dm-now">
            <h3>Joe Bloggs, roster to approved pay</h3>
            <p className="dm-cap">
              Three manual cross-checks ran on their own. The one review left was the final approval: 11.5 h × €17.00 = €195.50.
            </p>
            <p className="dm-det">{fresh} audit entries written, each with who or which agent did it. All integrations simulated.</p>
          </div>
        ) : (
          <div className="dm-now" key={d.scene + d.caption}>
            <div className="dm-who">
              <ActorFace name={scene.actor} size={22} state={scene.kind === "agent" ? "working" : undefined} />
              <span>
                <b>Step {d.scene + 1} of {SCENES.length}</b> · {scene.title}
              </span>
            </div>
            <p className="dm-cap">{d.caption}</p>
            {d.detail && <p className="dm-det">{d.detail}</p>}
          </div>
        )}

        <div className="dm-checks">
          <div className="dm-checks-head">
            <span>Validation checks</span>
            <span className="dm-score">
              <b>{auto}</b> of 3 automated · <b>{manual}</b> human review
            </span>
          </div>
          {CHECKS.map((c) => (
            <div key={c.id} className={"dm-check" + (d.checks[c.id] ? " is-done" : "") + (c.id === "final" ? " is-human" : "")}>
              <span className="dm-tick" aria-hidden="true">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span className="dm-check-label">{c.label}</span>
              <span className="dm-check-by">{d.checks[c.id] ? (c.id === "final" ? "Approved" : "Automated") : c.id === "final" ? "Waiting" : "Was manual"}</span>
            </div>
          ))}
        </div>

        {feed.length > 0 && (
          <ul className="dm-feed" aria-label="Latest audit entries">
            {feed.map((a) => (
              <li key={a.id}>
                <ActorFace name={a.actor} size={16} />
                <span>
                  <b>{a.actor}</b> {a.action.charAt(0).toLowerCase() + a.action.slice(1)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <footer className="dm-foot">
          {done ? (
            <>
              <button type="button" className="dm-btn" onClick={stopDemo}>Close</button>
              <button type="button" className="dm-btn is-primary" onClick={startDemo}>Run again</button>
            </>
          ) : (
            <>
              <button type="button" className="dm-btn" onClick={stopDemo}>Stop</button>
              <div className="dm-speed" role="group" aria-label="Speed">
                {([1, 2] as const).map((s) => (
                  <button key={s} type="button" className={d.speed === s ? "is-on" : undefined} aria-pressed={d.speed === s} onClick={() => setDemoSpeed(s)}>
                    {s}×
                  </button>
                ))}
              </div>
              <button type="button" className="dm-btn is-primary" onClick={paused ? resumeDemo : pauseDemo}>
                {paused ? "Resume" : "Pause"}
              </button>
            </>
          )}
        </footer>
      </section>
    </>,
    document.body,
  );
}
