/* Routes the ICTS workspaces (Operations rail group, plus Performance and Business case
   under Dashboards). PulseLogic sets v.ictsPage; each page reads the shared store itself. */
import "../../../styles/icts.css";
import Rostering from "./Rostering";
import Attendance from "./Attendance";
import Payroll from "./Payroll";
import SignOff from "./SignOff";
import Sites from "./Sites";
import Personnel from "./Personnel";
import HR from "./HR";
import Training from "./Training";
import Integrations from "./Integrations";
import Performance from "./Performance";
import BusinessCase from "./BusinessCase";

function Body({ page }: { page: string }) {
  switch (page) {
    case "Rostering": return <Rostering />;
    case "Attendance": return <Attendance />;
    case "Payroll": return <Payroll />;
    case "SignOff": return <SignOff />;
    case "Sites": return <Sites />;
    case "Personnel": return <Personnel />;
    case "HR": return <HR />;
    case "Training": return <Training />;
    case "Integrations": return <Integrations />;
    case "Performance": return <Performance />;
    case "BusinessCase": return <BusinessCase />;
    default: return null;
  }
}

export default function IctsPage({ page }: { page: string }) {
  return (
    <div className="icts-page" key={page}>
      <Body page={page} />
    </div>
  );
}
