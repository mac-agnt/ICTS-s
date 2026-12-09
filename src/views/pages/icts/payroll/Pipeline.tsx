/* The six validation stages a pay line passes, with how many lines are through each
   and how many stopped there. Pressing a stage filters the table to the lines stopped at it. */
import { STAGES } from "../../../../icts/model";
import type { PayLine } from "../../../../icts/derive";
import { cls } from "./common";

export function Pipeline({ lines, active, onPick }: { lines: PayLine[]; active: number | null; onPick: (i: number | null) => void }) {
  const total = lines.length;
  return (
    <div className="ip-pipe" role="group" aria-label="Validation stages">
      {STAGES.map((name, i) => {
        const passed = lines.filter((l) => l.stage > i).length;
        const here = lines.filter((l) => l.stage === i).length;
        return (
          <button key={name} type="button" className={cls("ip-stage", active === i && "is-on", here > 0 && "has-here")} aria-pressed={active === i} onClick={() => onPick(active === i ? null : i)}>
            <span className="ip-stage-name">{name}</span>
            <span className="ip-stage-n">
              <b>{passed}</b>
              <small>of {total}</small>
            </span>
            <i className="ip-stage-bar" aria-hidden="true">
              <b style={{ transform: `scaleX(${total ? passed / total : 0})` }} />
            </i>
            <small className="ip-stage-here">{here ? here + " stopped here" : "None stopped here"}</small>
          </button>
        );
      })}
    </div>
  );
}
