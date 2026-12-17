import Card from "@/common/components/ui/card";

const InvoiceListEmpty = () => (
  <Card className="p-8 text-center">
    <p className="text-sm font-medium text-slate-300">No invoices generated yet</p>
    <p className="mt-1 text-xs text-slate-400">
      Invoices appear here automatically at cycle close or upon mid-cycle plan proration.
    </p>
  </Card>
);

export default InvoiceListEmpty;
