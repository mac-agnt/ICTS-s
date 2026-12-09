/* Business case builder. Every figure is an editable assumption. Two outputs, kept apart:
   capacity recovered (hours freed, not money) and potential cash savings (only items that are
   cash: avoided overpayments and reduced overtime or agency cover). Session-only. */
import "../../../styles/icts-bi.css";
import { useEffect, useState, type CSSProperties } from "react";
import { Btn, Card, Chip, PageHead } from "../../../components/ui";
import { usePersist } from "../../../components/usePersist";
import { getDb } from "../../../icts/store";
import { eur0, type Db } from "../../../icts/model";

type AreaId = "roster" | "attendance" | "payroll" | "hr" | "training" | "timesheets";
interface Area { id: AreaId; label: string; hint: string; hours: number; cut: number }
interface Inputs {
  officers: number;
  sites: number;
  adminStaff: number;
  /** HQ admin hours a week today, per area. timesheets is per site. */
  areas: Area[];
  loadedCost: number;
  fteHours: number;
  weeks: number;
  weeklyPay: number;
  errorRate: number;
  catchRate: number;
  coverSpend: number;
  coverCut: number;
  platform: number;
}

function defaults(db: Db): Inputs {
  const avgPay = db.people.reduce((t, p) => t + p.rate * p.contractHours, 0) / Math.max(1, db.people.length);
  return {
    officers: db.people.length,
    sites: db.sites.length,
    adminStaff: 6,
    areas: [
      { id: "roster", label: "Roster administration", hint: "Building rosters, finding cover, checking rest and hours", hours: 34, cut: 25 },
      { id: "attendance", label: "Attendance reconciliation", hint: "Matching ID card clocks to the roster, chasing supervisors", hours: 28, cut: 45 },
      { id: "payroll", label: "Payroll checks", hint: "Line-by-line checks against Planet before approval", hours: 22, cut: 35 },
      { id: "hr", label: "HR administration", hint: "Pay queries, letters, gathering records for a case", hours: 18, cut: 20 },
      { id: "training", label: "Training tracking", hint: "Expiry spreadsheets, reminders, matching certificates", hours: 9, cut: 40 },
      { id: "timesheets", label: "Site timesheet collection", hint: "Hours per site each week to collect and key in workbooks", hours: 1.5, cut: 50 },
    ],
    loadedCost: 34,
    fteHours: 39,
    weeks: 46,
    weeklyPay: Math.round(avgPay / 5) * 5,
    errorRate: 0.3,
    catchRate: 50,
    coverSpend: 1800,
    coverCut: 8,
    platform: 0,
  };
}

const fmt = (x: number, dp = 1) => x.toLocaleString("en-IE", { maximumFractionDigits: dp });
const KEY = "icts:businesscase";

export default function BusinessCase() {
  const [v, setV] = usePersist<Inputs>(KEY, () => defaults(getDb()));
  const set = (patch: Partial<Inputs>) => setV((p) => ({ ...p, ...patch }));
  const setArea = (id: AreaId, patch: Partial<Area>) => set({ areas: v.areas.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
  const reset = () => setV(defaults(getDb()));
  const isDefault = JSON.stringify(v) === JSON.stringify(defaults(getDb()));

  /* ── capacity: hours freed, not cash ──────────────────────────────── */
  const hoursOf = (a: Area) => (a.id === "timesheets" ? a.hours * v.sites : a.hours);
  const lines = v.areas.map((a) => ({ a, now: hoursOf(a), saved: (hoursOf(a) * a.cut) / 100 }));
  const weekNow = lines.reduce((t, l) => t + l.now, 0);
  const weekSaved = lines.reduce((t, l) => t + l.saved, 0);
  const yearSaved = weekSaved * v.weeks;
  const fte = v.fteHours ? weekSaved / v.fteHours : 0;
  const capacity = v.adminStaff * v.fteHours;
  const share = capacity ? (100 * weekNow) / capacity : 0;

  /* ── cash: only items that are money ──────────────────────────────── */
  const gross = v.officers * v.weeklyPay * 52;
  const overpay = (gross * v.errorRate) / 100;
  const avoided = (overpay * v.catchRate) / 100;
  const cover = v.coverSpend * 52 * (v.coverCut / 100);
  const cash = avoided + cover;
  const net = cash - v.platform;

  return (
    <div className="ui-page is-wide">
      <PageHead
        title="Business case"
        sub={"Built from " + v.officers + " officers, " + v.sites + " sites and " + v.adminStaff + " HQ administrators. Change any number; the results update as you type."}
        actions={
          <Btn onClick={reset} disabled={isDefault}>
            Reset to defaults
          </Btn>
        }
      />

      <div className="ib-caveat" role="note">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3.5 21.5 20h-19L12 3.5Z M12 10v4.5 M12 17.2v.01" />
        </svg>
        <div>
          <b>Illustrative. Every figure is an editable assumption, not an ICTS result.</b>
          <p>The defaults are modest placeholders to start a conversation. Replace them with ICTS's own numbers before using any of this in a decision.</p>
        </div>
      </div>

      <div className="ib-bc">
        <div className="ib-stack">
          <Card title="Your organisation" style={{ "--i": 0 } as CSSProperties}>
            <div className="ib-area-grid">
              <Num label="Security officers" value={v.officers} min={0} max={1000} step={1} onChange={(x) => set({ officers: x })} />
              <Num label="Client sites" value={v.sites} min={0} max={80} step={1} onChange={(x) => set({ sites: x })} />
              <Num label="HQ admin staff" hint="People doing the work below" value={v.adminStaff} min={0} max={40} step={1} onChange={(x) => set({ adminStaff: x })} />
              <Num label="Loaded admin cost" hint="Per hour, with employer costs" value={v.loadedCost} min={0} max={120} step={0.5} prefix="€" onChange={(x) => set({ loadedCost: x })} />
              <Num label="Hours in a full-time week" value={v.fteHours} min={1} max={60} step={0.5} suffix="h" onChange={(x) => set({ fteHours: x })} />
              <Num label="Working weeks a year" value={v.weeks} min={1} max={52} step={1} onChange={(x) => set({ weeks: x })} />
            </div>
          </Card>

          <Card
            title="Admin time today, and how much of it the platform could take"
            meta={fmt(weekNow) + " h a week across six areas, about " + Math.round(share) + "% of " + v.adminStaff + " administrators' time."}
            style={{ "--i": 1 } as CSSProperties}
          >
            {lines.map(({ a, now, saved }) => (
              <div key={a.id} className="ib-area">
                <div className="ib-area-head">
                  <b>{a.label}</b>
                  <span>frees {fmt(saved)} h a week</span>
                </div>
                <div className="ib-area-grid">
                  <Num
                    label={a.id === "timesheets" ? "Hours per site each week" : "Hours a week today"}
                    hint={a.id === "timesheets" ? a.hint + ". " + fmt(now) + " h in total" : a.hint}
                    value={a.hours}
                    min={0}
                    max={a.id === "timesheets" ? 8 : 80}
                    step={a.id === "timesheets" ? 0.1 : 0.5}
                    suffix="h"
                    onChange={(x) => setArea(a.id, { hours: x })}
                  />
                  <Num label="Time reduction assumed" value={a.cut} min={0} max={90} step={1} suffix="%" onChange={(x) => setArea(a.id, { cut: x })} />
                </div>
              </div>
            ))}
          </Card>

          <Card title="Cash assumptions" meta="Only these feed the cash figure." style={{ "--i": 2 } as CSSProperties}>
            <div className="ib-area-grid">
              <Num label="Average weekly pay per officer" hint="Default from the configured demo rates" value={v.weeklyPay} min={0} max={2000} step={5} prefix="€" onChange={(x) => set({ weeklyPay: x })} />
              <Num label="Overpayment rate today" hint="Share of gross pay paid in error" value={v.errorRate} min={0} max={3} step={0.05} suffix="%" onChange={(x) => set({ errorRate: x })} />
              <Num label="Errors caught before payment" hint="With line-by-line verification" value={v.catchRate} min={0} max={100} step={1} suffix="%" onChange={(x) => set({ catchRate: x })} />
              <Num label="Overtime and agency cover premium" hint="Extra spend each week above standard rates" value={v.coverSpend} min={0} max={20000} step={50} prefix="€" onChange={(x) => set({ coverSpend: x })} />
              <Num label="Cover premium avoided" hint="Through earlier gaps and better relief matching" value={v.coverCut} min={0} max={50} step={1} suffix="%" onChange={(x) => set({ coverCut: x })} />
              <Num label="Platform cost a year" hint="Placeholder. Enter once quoted." value={v.platform} min={0} max={200000} step={500} prefix="€" onChange={(x) => set({ platform: x })} />
            </div>
          </Card>
        </div>

        <div className="ib-bc-out">
          <Card style={{ "--i": 1 } as CSSProperties}>
            <span className="ib-out-kind">
              <Chip tone="accent">Capacity recovered, not cash</Chip>
            </span>
            <div className="ib-big" style={{ marginTop: 12 }}>
              <b>{fmt(weekSaved)} h</b>
              <span>a week freed for other work</span>
            </div>
            <div className="ib-big" style={{ marginTop: 4 }}>
              <b style={{ fontSize: 22 }}>{fmt(fte, 2)} FTE</b>
              <span>equivalent, {fmt(yearSaved, 0)} h over {v.weeks} weeks</span>
            </div>
            <ul className="ib-formulas">
              {lines.map(({ a, now, saved }) => (
                <li key={a.id}>
                  <span>{a.label}</span>
                  <b>{fmt(saved)} h</b>
                  <code>
                    {a.id === "timesheets" ? fmt(a.hours) + " h × " + v.sites + " sites = " + fmt(now) + " h" : fmt(now) + " h"} × {a.cut}%
                  </code>
                </li>
              ))}
              <li className="is-total">
                <span>Full-time equivalent</span>
                <b>{fmt(fte, 2)}</b>
                <code>
                  {fmt(weekSaved)} h ÷ {fmt(v.fteHours)} h a week
                </code>
              </li>
            </ul>
            <p style={{ margin: "12px 0 0", fontSize: 12.5, lineHeight: 1.5, color: "var(--dim)" }}>
              At {eur0(v.loadedCost)} an hour this time is worth {eur0(yearSaved * v.loadedCost)} a year. That is capacity to spend on other work, not money saved, unless roles change.
            </p>
          </Card>

          <Card style={{ "--i": 2 } as CSSProperties}>
            <span className="ib-out-kind">
              <Chip tone="ok">Potential cash savings</Chip>
            </span>
            <div className="ib-big" style={{ marginTop: 12 }}>
              <b>{eur0(cash)}</b>
              <span>a year, before platform cost</span>
            </div>
            <ul className="ib-formulas">
              <li>
                <span>Overpayments avoided</span>
                <b>{eur0(avoided)}</b>
                <code>
                  {v.officers} officers × {eur0(v.weeklyPay)} × 52 weeks = {eur0(gross)} gross × {fmt(v.errorRate, 2)}% × {v.catchRate}% caught
                </code>
              </li>
              <li>
                <span>Cover premium avoided</span>
                <b>{eur0(cover)}</b>
                <code>
                  {eur0(v.coverSpend)} a week × 52 × {v.coverCut}%
                </code>
              </li>
              <li className="is-total">
                <span>{v.platform ? "Net of platform cost" : "Net of platform cost (not yet entered)"}</span>
                <b style={{ color: net < 0 ? "var(--bad)" : undefined }}>{v.platform ? eur0(net) : "Not set"}</b>
                <code>{v.platform ? eur0(cash) + " minus " + eur0(v.platform) : "Enter the platform cost once quoted to see the net figure."}</code>
              </li>
            </ul>
            <p style={{ margin: "12px 0 0", fontSize: 12.5, lineHeight: 1.5, color: "var(--dim)" }}>
              Capacity recovered is not counted here. These are estimates from the assumptions on the left, not results achieved at ICTS.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Num({ label, hint, value, min, max, step, prefix, suffix, onChange }: {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  prefix?: string;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  const clamp = (x: number) => Math.max(min, Math.min(max, x));
  const tidy = (x: number) => String(Math.round(x * 100) / 100);
  const [text, setText] = useState(tidy(value));
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setText(tidy(value));
  }, [value, editing]);
  return (
    <label className="ib-num">
      <span className="ib-num-label">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <span className="ib-num-box">
        {prefix && <em>{prefix}</em>}
        <input
          type="number"
          inputMode="decimal"
          value={text}
          min={min}
          max={max}
          step={step}
          aria-label={label}
          onFocus={() => setEditing(true)}
          onBlur={() => {
            setEditing(false);
            setText(tidy(value));
          }}
          onChange={(e) => {
            setText(e.target.value);
            const x = parseFloat(e.target.value);
            if (Number.isFinite(x)) onChange(clamp(x));
          }}
        />
        {suffix && <em>{suffix}</em>}
      </span>
      <input
        className="ib-range"
        type="range"
        min={min}
        max={Math.max(max, value)}
        step={step}
        value={value}
        onChange={(e) => onChange(Math.round(clamp(parseFloat(e.target.value)) * 100) / 100)}
        aria-label={label + " slider"}
      />
    </label>
  );
}
