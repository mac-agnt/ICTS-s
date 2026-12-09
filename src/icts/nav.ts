/* Rail entries and navigation for the ICTS workspaces.
   PulseLogic builds the "Operations" rail group from OPS_PAGES (after the locked Workspace
   group) and adds Performance and Business case to the Dashboards group. Pages jump to each
   other with goTo(page, focus): focus lands in a session key the target page reads once. */
import { getPersist, setPersist, usePersist } from "../components/usePersist";

export const OPS_ICONS: Record<string, string> = {
  rostering: "M6.4 4.5h11.2A1.9 1.9 0 0 1 19.5 6.4v11.2a1.9 1.9 0 0 1-1.9 1.9H6.4a1.9 1.9 0 0 1-1.9-1.9V6.4a1.9 1.9 0 0 1 1.9-1.9Z M4.5 9.2h15 M9.5 4.5v15 M14.5 4.5v15 M4.5 14.3h15",
  attendance: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17Z M12 7.4V12l3 2",
  payroll: "M4.5 6.5h15v11h-15v-11Z M4.5 10h15 M8 14.2h3 M15 14.2h1",
  sites: "M4.5 20V8.4L12 4l7.5 4.4V20 M3 20h18 M9.5 20v-5h5v5 M8.5 11h.01 M15.5 11h.01",
  personnel: "M9 11.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6Z M3.2 19.6c.8-3 3.1-4.7 5.8-4.7s5 1.7 5.8 4.7 M15.5 5.2a3.1 3.1 0 0 1 0 6 M17.4 14.9c1.9.5 3 2 3.4 4.7",
  hr: "M5.5 4.5h9l4 4v11h-13v-15Z M14.5 4.5v4h4 M8.5 12.5h7 M8.5 16h5",
  training: "M3 9.2 12 5l9 4.2-9 4.2L3 9.2Z M6.5 11v4.2c1.6 1.6 3.4 2.3 5.5 2.3s3.9-.7 5.5-2.3V11 M21 9.2v5",
  integrations: "M8 7.5V4.5 M16 7.5V4.5 M6.5 7.5h11v3.5a5.5 5.5 0 0 1-11 0V7.5Z M12 16.5v3",
  signoff: "M4.5 19.5h15 M6.5 15.5l9.6-9.6a1.6 1.6 0 0 1 2.3 2.3l-9.6 9.6-3.2.9.9-3.2Z",
  performance: "M4.5 19.5h15 M7 16V11 M11 16V7.5 M15 16v-5.5 M19 16V8",
  businesscase: "M8 6.5V5a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 16 5v1.5 M4.5 6.5h15v12h-15v-12Z M4.5 11.5h15 M11 11.5v1.6h2v-1.6",
};

/** Operations rail group, in order. key = the page name PulseLogic routes on. */
export const OPS_PAGES: { page: string; label: string; icon: string }[] = [
  { page: "Rostering", label: "Rostering", icon: "rostering" },
  { page: "Attendance", label: "Attendance", icon: "attendance" },
  { page: "Payroll", label: "Payroll validation", icon: "payroll" },
  { page: "SignOff", label: "Sign-off", icon: "signoff" },
  { page: "Sites", label: "Sites", icon: "sites" },
  { page: "Personnel", label: "Personnel", icon: "personnel" },
  { page: "HR", label: "HR & cases", icon: "hr" },
  { page: "Training", label: "Training & compliance", icon: "training" },
  { page: "Integrations", label: "Integrations", icon: "integrations" },
];
/** Extra rows at the end of the Dashboards (Intelligence) group. */
export const BI_PAGES: { page: string; label: string; icon: string }[] = [
  { page: "Performance", label: "Performance", icon: "performance" },
  { page: "BusinessCase", label: "Business case", icon: "businesscase" },
];
export const ICTS_PAGES = OPS_PAGES.concat(BI_PAGES);
export const isIctsPage = (p: string) => ICTS_PAGES.some((x) => x.page === p);
export const ictsLabel = (p: string) => ICTS_PAGES.find((x) => x.page === p)?.label || p;

/* ── navigation bridge ────────────────────────────────────────────────── */
type GoFn = (page: string, extra?: Record<string, unknown>) => void;
let goFn: GoFn | null = null;
/** AppShell registers PulseLogic's go() here on every render. */
export const setNavigator = (fn: GoFn) => {
  goFn = fn;
};
export type Focus = Record<string, string | number | boolean | undefined> & { t?: number };
/** Open a workspace, optionally focused on one record (shiftId, personId, siteId, caseId, filter...). */
export function goTo(page: string, focus?: Focus, extra?: Record<string, unknown>) {
  if (focus) setPersist<Focus | null>("icts:focus:" + page, { ...focus, t: Date.now() });
  goFn?.(page, extra);
}
/** The focus a page was opened with. Read it in an effect and clear it once applied. */
export function useFocus(page: string): [Focus | null, () => void] {
  const [f, set] = usePersist<Focus | null>("icts:focus:" + page, null);
  return [f, () => set(null)];
}
export const peekFocus = (page: string) => getPersist<Focus | null>("icts:focus:" + page, null);
