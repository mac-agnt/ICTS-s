/* The training matrix: officers down the side, qualifications across the top.
   Each cell is one evidence record: valid, expiring, expired (lapsed), missing, or not required. */
import type { CSSProperties } from "react";
import { trainingRows, type QualState } from "../../../../icts/derive";
import { isoLabel, type Db, type Person, type Qual } from "../../../../icts/model";
import { PersonCell } from "../shared";

export type TrainingRow = ReturnType<typeof trainingRows>[number];
export type CellState = QualState | "na";

export const STATE_LABEL: Record<CellState, string> = {
  valid: "Valid",
  expiring: "Expiring",
  expired: "Lapsed",
  missing: "Missing",
  na: "Not required",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortExpiry = (iso?: string) => {
  if (!iso) return "Held";
  const [y, m] = iso.split("-").map(Number);
  return MONTHS[m - 1] + " " + String(y).slice(2);
};

export function cellOf(row: TrainingRow, q: Qual) {
  const hit = row.quals.find((x) => x.qual.id === q.id);
  if (!hit) return { state: "na" as CellState, days: null as number | null, rec: row.person.quals[q.id] };
  return { state: hit.state as CellState, days: hit.days, rec: hit.rec };
}

export function Matrix({ db, rows, quals, focusQual, onCell, onPerson }: {
  db: Db;
  rows: TrainingRow[];
  quals: Qual[];
  focusQual: string | null;
  onCell: (p: Person, q: Qual) => void;
  onPerson: (p: Person) => void;
}) {
  const cols = "minmax(190px,1.7fr) repeat(" + quals.length + ", minmax(0,1fr))";
  return (
    <div className="ui-table ib-matrix" style={{ "--cols": cols } as CSSProperties} role="table" aria-label="Training matrix">
      <div className="ui-tr is-head" role="row">
        <span className="ui-td" role="columnheader">Officer</span>
        {quals.map((q) => (
          <span key={q.id} className={"ui-td" + (focusQual === q.id ? " is-focus" : "")} role="columnheader" title={q.name + (q.validityMonths ? ", renewed every " + q.validityMonths + " months" : ", does not expire")}>
            {q.short}
          </span>
        ))}
      </div>
      {rows.map((r, i) => {
        const site = db.sites.find((s) => s.id === r.person.siteId);
        return (
          <div key={r.person.id} className="ui-tr" role="row" style={{ "--i": Math.min(i, 14) } as CSSProperties}>
            <span className="ui-td" role="cell">
              <button type="button" className="ib-person" onClick={() => onPerson(r.person)} title={"Open " + r.person.name + " in Personnel"}>
                <PersonCell name={r.person.name} sub={(site ? site.code : "Relief pool") + " · " + r.person.role} size={24} />
              </button>
            </span>
            {quals.map((q) => {
              const c = cellOf(r, q);
              const focus = focusQual === q.id;
              if (c.state === "na")
                return (
                  <span key={q.id} className="ui-td" role="cell">
                    <span className="ib-cell" data-s="na" aria-label={q.name + ": not required"}>
                      <i className="ib-cell-na" />
                    </span>
                  </span>
                );
              const text =
                c.state === "valid" ? shortExpiry(c.rec?.expires) : c.state === "expiring" ? c.days + (c.days === 1 ? " day" : " days") : c.state === "expired" ? "Lapsed" : "Missing";
              const title =
                q.name + ": " + STATE_LABEL[c.state] +
                (c.rec?.completed ? ". Completed " + isoLabel(c.rec.completed) : "") +
                (c.rec?.expires ? ", expires " + isoLabel(c.rec.expires) : "") +
                (c.rec?.evidence ? ". Evidence: " + c.rec.evidence : "");
              return (
                <span key={q.id} className="ui-td" role="cell">
                  <button type="button" className={"ib-cell" + (focus ? " is-focus" : "")} data-s={c.state} title={title} onClick={() => onCell(r.person, q)}>
                    {text}
                  </button>
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
