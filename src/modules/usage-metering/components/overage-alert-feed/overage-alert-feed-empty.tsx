import Card from "@/common/components/ui/card";

const OverageAlertFeedEmpty = () => (
  <Card className="p-6 text-center">
    <p className="text-sm font-medium text-slate-300">No quota alerts triggered</p>
    <p className="mt-1 text-xs text-slate-400">
      Alerts emit automatically when tenant consumption crosses 80%, 100%, or 120% of quota.
    </p>
  </Card>
);

export default OverageAlertFeedEmpty;
