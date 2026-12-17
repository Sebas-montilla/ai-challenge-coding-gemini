import Card from "@/common/components/ui/card";
import StatusPill from "@/common/components/status-pill";
import type { TenantId } from "@/common/lib/types/shared.types";
import { formatShortDate } from "@/common/lib/utils/format-date.util";
import InvoiceList from "../components/invoice-list";
import PendingOverageList from "../components/pending-overage-list";
import PlanProrationCalculator from "../components/plan-proration-calculator";
import SubscriptionPlanCard from "../components/subscription-plan-card";
import { getTenantBillingOverview } from "../lib/services/billing.service";
import { formatCurrencyCents } from "../lib/utils/format-currency.util";

interface BillingScreenProps {
  tenantId: TenantId;
}

const BillingScreen = async ({ tenantId }: BillingScreenProps) => {
  const overview = await getTenantBillingOverview(tenantId);
  const referenceDateIso = new Date().toISOString();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight">
            Billing &amp; Invoices
          </h2>
          <p className="text-sm text-slate-400">
            Manage subscription plans, mid-cycle proration, and invoice settlement.
          </p>
        </div>
        <StatusPill
          label={`Period: ${formatShortDate(overview.subscription.currentPeriodStart)} – ${formatShortDate(overview.subscription.currentPeriodEnd)}`}
          tone="neutral"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <span className="text-xs text-slate-400">Active Plan</span>
          <p className="mt-1 text-lg font-semibold text-white">
            {overview.activePlan.name}
          </p>
          <p className="text-xs text-slate-400 font-mono">
            {formatCurrencyCents(overview.subscription.unitPriceCents, overview.subscription.currency)} / mo
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-400">Outstanding Balance</span>
          <p className="mt-1 text-lg font-semibold font-mono text-amber-300">
            {formatCurrencyCents(overview.outstandingBalanceCents, overview.subscription.currency)}
          </p>
          <p className="text-xs text-slate-400">Open &amp; past-due invoices</p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-400">Included Monthly Quota</span>
          <p className="mt-1 text-lg font-semibold font-mono text-white">
            {overview.activePlan.includedApiRequests.toLocaleString("en-US")} reqs
          </p>
          <p className="text-xs text-slate-400">
            {overview.activePlan.includedSeats} workspace seats
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {overview.plans.map((plan) => (
          <SubscriptionPlanCard
            key={plan.tier}
            plan={plan}
            isCurrent={plan.tier === overview.subscription.planTier}
          />
        ))}
      </div>

      <PlanProrationCalculator
        subscription={overview.subscription}
        referenceDateIso={referenceDateIso}
      />

      <PendingOverageList
        items={overview.pendingOverageItems}
        currency={overview.subscription.currency}
      />

      <InvoiceList invoices={overview.invoices} />
    </div>
  );
};

export default BillingScreen;
