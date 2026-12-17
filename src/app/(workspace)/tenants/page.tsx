import { APP_CONFIG } from "@/common/lib/config/app.config";
import { TenantsScreen } from "@/modules/tenants";

interface TenantsPageProps {
  searchParams: Promise<{ tenantId?: string }>;
}

export default async function TenantsPage({ searchParams }: TenantsPageProps) {
  const { tenantId } = await searchParams;
  return <TenantsScreen tenantId={tenantId ?? APP_CONFIG.defaultTenantId} />;
}
