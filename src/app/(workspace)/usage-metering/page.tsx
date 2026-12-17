import { APP_CONFIG } from "@/common/lib/config/app.config";
import { UsageMeteringScreen } from "@/modules/usage-metering";

interface UsageMeteringPageProps {
  searchParams: Promise<{ tenantId?: string }>;
}

export default async function UsageMeteringPage({
  searchParams,
}: UsageMeteringPageProps) {
  const { tenantId } = await searchParams;
  return (
    <UsageMeteringScreen tenantId={tenantId ?? APP_CONFIG.defaultTenantId} />
  );
}
