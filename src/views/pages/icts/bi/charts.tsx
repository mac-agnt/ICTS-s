/* Small clickable charts for the ICTS Performance dashboard. Every bar, segment and column
   is a real button that drills into the workspace that owns the number. Theme tokens only. */
import type { CSSProperties, ReactNode } from "react";
import { smooth } from "../../metrics/charts";

export type Tone = "ok" | "warn" | "bad" | "accent" | "neutral";

export type BarRow = { id: string; label: ReactNode; sub?: ReactNode; value: number; max: number; display: ReactNode; tone?: Tone; onClick?: () => void; title?: string };

/** Horizontal bars: label, track, value. */
export function BarList({ rows, label }: { rows: BarRow[]; label: string }) {
  return (
    <ul className="ib-bars" aria-label={label}>
      {rows.map((r, i) => {
        const inner = (
          <>
            <span className="ib-bar-label">
              <b>{r.label}</b>
              {r.sub && <small>{r.sub}</small>}
            </span>
            <span className="ib-bar-track">
              <i data-ibt={r.tone || "accent"} style={{ width: Math.max(0.6, Math.min(100, (100 * r.value) / (r.max || 1))) + "%" }} />
            </span>
            <span className="ib-bar-val">{r.display}</span>
          </>
        );
        return (
          <li key={r.id}>
            {r.onClick ? (
              <button type="button" className="ib-bar-row" onClick={r.onClick} title={r.title} style={{ "--i": i } as CSSProperties}>
                {inner}
              </button>
            ) : (
              <div className="ib-bar-row is-static" title={r.title} style={{ "--i": i } as CSSProperties}>
                {inner}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export type Segment = { key: string; value: number; tone: Tone; title: string; onClick?: () => void };

/** One stacked bar per row; each segment drills in on its own. */
export function StackList({ rows, label }: { rows: { id: string; label: ReactNode; sub?: ReactNode; segs: Segment[]; display: ReactNode }[]; label: string }) {
  return (
    <div aria-label={label} role="group">
      {rows.map((r, i) => {
        const total = r.segs.reduce((t, s) => t + s.value, 0) || 1;
        return (
          <div key={r.id} className="ib-stack-row" style={{ "--i": i } as CSSProperties}>
            <span className="ib-bar-label">
              <b>{r.label}</b>
              {r.sub && <small>{r.sub}</small>}
            </span>
            <span className="ib-stack-track">
              {r.segs
                .filter((s) => s.value > 0)
                .map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    className="ib-seg"
                    data-ibt={s.tone}
                    style={{ flex: s.value / total }}
                    title={s.title}
                    aria-label={s.title}
                    onClick={s.onClick}
                  />
                ))}
            </span>
            <span className="ib-bar-val">{r.display}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Vertical columns, for a pipeline of stages. */
export function Columns({ cols, max, label }: { cols: { id: string; label: ReactNode; value: number; display: ReactNode; tone?: Tone; title?: string; onClick?: () => void }[]; max: number; label: string }) {
  return (
    <div className="ib-cols" style={{ "--n": cols.length } as CSSProperties} role="group" aria-label={label}>
      {cols.map((c, i) => (
        <button key={c.id} type="button" className="ib-col" onClick={c.onClick} title={c.title} style={{ "--i": i } as CSSProperties}>
          <span className="ib-col-val">{c.display}</span>
          <span className="ib-col-bar">
            <i data-ibt={c.tone || "accent"} style={{ height: Math.max(2, (100 * c.value) / (max || 1)) + "%" }} />
          </span>
          <span className="ib-col-label">{c.label}</span>
        </button>
      ))}
    </div>
  );
}

/** A plain sparkline with a soft area under it. */
export function Line({ values, w = 240, h = 52 }: { values: number[]; w?: number; h?: number }) {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pts = values.map((v, i) => [3 + (i * (w - 6)) / Math.max(1, values.length - 1), 4 + (h - 8) * (1 - (v - lo) / (hi - lo || 1))] as [number, number]);
  const d = smooth(pts);
  return (
    <svg className="ib-line" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <path className="is-area" d={`${d} L${w - 3},${h} L3,${h} Z`} />
      <path className="is-line" d={d} pathLength={1} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
