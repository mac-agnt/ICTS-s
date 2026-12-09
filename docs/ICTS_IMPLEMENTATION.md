# ICTS Ireland Operations Platform: implementation report

Demo build on the Pulse template. Frontend only, fictional data, session state (resets on reload).

## Run

```bash
npm install
npm run dev
```

Typecheck: `npm run typecheck`. Production build: `npm run build`.

## What was built

- **Branding.** ICTS logo (`src/components/IctsLogo.tsx`), navy dark theme `icts` (default) and ICTS light theme (`src/styles/pulse.css`), title, no Kilbride content left.
- **Shared data layer** (`src/icts/`):
  - `model.ts`: types and roles.
  - `seed.ts`: 13 anonymous sites, 224 fictional officers including 18 relief, week commencing 7 Dec 2026.
  - `derive.ts`: reconciliation, payroll, coverage, training and roster checks.
  - `store.ts`: actions, each writing an audit entry; originals are never overwritten.
  - `nav.ts`: navigation between workspaces.
  - `agents.ts`: the six agents.
- **Rail.** Home, Briefing, Intelligence (Overview, four dashboards, Performance, Business case), Workspace (locked Pulse order), then Operations: Rostering, Attendance, Payroll validation, Sign-off, Sites, Personnel, HR & cases, Training & compliance, Integrations.
- **Roles.** The bottom-of-rail card switches between six HQ workspaces, each landing on its own home, with permissions enforced in the UI:
  - Director of Operations
  - Roster Administrator
  - Payroll Administrator
  - HR Administrator
  - Training Administrator
  - Managing Director
- **Agents.** Roster Assistant, Attendance Reconciliation, Payroll Verification, HR Administration, Training Oversight and Executive Intelligence, drawn as native Pulse agents. All propose; a person confirms.
- **Simulated integrations.** Planet, ID card, Microsoft 365, Excel and Articulate 360. Imports update attendance and payroll.

## Scenarios (verified in the browser)

- **A, Joe Bloggs.**
  1. Assign the DC-05 Wed night shift through the Roster Assistant, then publish.
  2. Run the ID card import twice: the export times are 19:30 and then 07:30, so the second run covers the end of his shift.
  3. Upload the Excel timesheets, then import Planet.
  4. Payroll shows 12 h recorded, 11.5 h payable at €17.00, so €195.50, Verified.
  5. Submit, then approve on Sign-off.
- **B to E.** The builder agents checked these against the store, not in the browser:
  - **B:** Tomasz missing clock-out.
  - **C:** DC-02 ad hoc cover, with Fiona ranked first.
  - **D:** Seán's pay query c418.
  - **E:** Conor's AvSec review flag, Gráinne's first aid expiring, Adebayo missing DC induction.

## Checks

- `tsc` passes and `vite build` passes. There is no lint script in the repo.
- All 20 routes load in the dark theme with no console errors. Light theme spot-checked.

## Open items for ICTS

- How Planet integrates is still to be confirmed. The demo reads simulated exports only and writes nothing back.
- Business case figures are editable assumptions, not ICTS results.
