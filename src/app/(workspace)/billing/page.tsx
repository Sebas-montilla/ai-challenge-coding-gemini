import { APP_CONFIG } from "@/common/lib/config/app.config";
import { BillingScreen } from "@/modules/billing";

interface BillingPageProps {
  searchParams: Promise<{ tenantId?: string }>;
}

export default async function BillingPage({ searchParams }: BillingPageProps) {
  const { tenantId } = await searchParams;
  return <BillingScreen tenantId={tenantId ?? APP_CONFIG.defaultTenantId} />;
}
