import type { ReactNode } from "react";
import StatusPill from "@/common/components/status-pill";
import type { TenantId } from "@/common/lib/types/shared.types";

interface WorkspaceShellHeaderProps {
  tenantId: TenantId;
  banner?: ReactNode;
}

const WorkspaceShellHeader = ({ tenantId, banner }: WorkspaceShellHeaderProps) => (
  <header className="border-b border-slate-800 bg-slate-950/60 px-6 py-4 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-xs uppercase tracking-wider text-slate-400">
          Multi-Tenant Control Plane
        </p>
        <h1 className="text-base font-semibold text-slate-100">
          Subscription Billing &amp; Usage Metering
        </h1>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-400">Tenant Scope</span>
        <StatusPill label={tenantId} tone="info" />
      </div>
    </div>
    {banner ? <div className="pt-1">{banner}</div> : null}
  </header>
);

export default WorkspaceShellHeader;
