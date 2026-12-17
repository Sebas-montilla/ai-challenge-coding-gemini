import type { ReactNode } from "react";
import WorkspaceShell from "@/common/components/workspace-shell";
import { APP_CONFIG } from "@/common/lib/config/app.config";
import {
  PLAN_CATALOG,
  changePlanAction,
  getTenantBillingOverview,
  registerBillingEventHandlers,
} from "@/modules/billing";
import {
  GracePeriodBanner,
  type GracePeriodUpgradeOption,
} from "@/modules/tenants";
import {
  getTenantGracePeriodSummary,
  registerUsageEventHandlers,
} from "@/modules/usage-metering";

function resolveUpgradeOption(
  currentTier: "STARTER" | "GROWTH" | "ENTERPRISE"
): GracePeriodUpgradeOption | null {
  if (currentTier === "STARTER") {
    const plan = PLAN_CATALOG.GROWTH;
    return {
      targetPlanTier: "GROWTH",
      planName: plan.name,
      monthlyPriceLabel: `$${(plan.monthlyPriceCents / 100).toFixed(0)}`,
    };
  }
  if (currentTier === "GROWTH") {
    const plan = PLAN_CATALOG.ENTERPRISE;
    return {
      targetPlanTier: "ENTERPRISE",
      planName: plan.name,
      monthlyPriceLabel: `$${(plan.monthlyPriceCents / 100).toFixed(0)}`,
    };
  }
  return null;
}

const WorkspaceLayout = async ({ children }: { children: ReactNode }) => {
  registerBillingEventHandlers();
  registerUsageEventHandlers();

  const tenantId = APP_CONFIG.defaultTenantId;
  const serverNowIso = new Date().toISOString();

  const [gracePeriod, billing] = await Promise.all([
    getTenantGracePeriodSummary(tenantId, serverNowIso),
    getTenantBillingOverview(tenantId),
  ]);

  const banner =
    gracePeriod.status !== "NONE" && gracePeriod.expiresAt ? (
      <GracePeriodBanner
        tenantId={tenantId}
        status={gracePeriod.status}
        metricLabel={gracePeriod.metricLabel}
        utilizationPct={gracePeriod.utilizationPct}
        overageUnits={gracePeriod.overageUnits}
        expiresAt={gracePeriod.expiresAt}
        serverNowIso={serverNowIso}
        upgradeOption={resolveUpgradeOption(billing.subscription.planTier)}
        onQuickUpgrade={changePlanAction}
      />
    ) : null;

  return (
    <WorkspaceShell tenantId={tenantId} banner={banner}>
      {children}
    </WorkspaceShell>
  );
};

export default WorkspaceLayout;
