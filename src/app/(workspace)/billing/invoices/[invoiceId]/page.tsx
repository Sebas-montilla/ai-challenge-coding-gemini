import { APP_CONFIG } from "@/common/lib/config/app.config";
import { InvoiceDetailScreen } from "@/modules/billing";

interface InvoiceDetailPageProps {
  params: Promise<{ invoiceId: string }>;
  searchParams: Promise<{ tenantId?: string }>;
}

export default async function InvoiceDetailPage({
  params,
  searchParams,
}: InvoiceDetailPageProps) {
  const [{ invoiceId }, { tenantId }] = await Promise.all([params, searchParams]);
  return (
    <InvoiceDetailScreen
      tenantId={tenantId ?? APP_CONFIG.defaultTenantId}
      invoiceId={invoiceId}
    />
  );
}
