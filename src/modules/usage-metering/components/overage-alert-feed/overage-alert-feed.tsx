import Card from "@/common/components/ui/card";
import type { OverageAlert } from "../../lib/types/usage-metering.types";
import OverageAlertFeedEmpty from "./overage-alert-feed-empty";
import OverageAlertFeedItem from "./overage-alert-feed-item";

interface OverageAlertFeedProps {
  alerts: OverageAlert[];
}

const OverageAlertFeed = ({ alerts }: OverageAlertFeedProps) => {
  if (alerts.length === 0) {
    return <OverageAlertFeedEmpty />;
  }

  return (
    <Card className="overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Overage &amp; Quota Alerts</h3>
        <span className="text-xs text-slate-400">{alerts.length} alerts</span>
      </div>
      <div>
        {alerts.map((alert) => (
          <OverageAlertFeedItem key={alert.id} alert={alert} />
        ))}
      </div>
    </Card>
  );
};

export default OverageAlertFeed;
