import type { ReactNode } from "react";
import { APP_CONFIG } from "@/common/lib/config/app.config";
import type { TenantId } from "@/common/lib/types/shared.types";
import WorkspaceShellHeader from "./workspace-shell-header";
import WorkspaceShellSidebar from "./workspace-shell-sidebar";

interface WorkspaceShellProps {
  children: ReactNode;
  tenantId?: TenantId;
  banner?: ReactNode;
}

const WorkspaceShell = ({
  children,
  tenantId = APP_CONFIG.defaultTenantId,
  banner,
}: WorkspaceShellProps) => (
  <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
    <WorkspaceShellSidebar />
    <div className="flex-1 flex flex-col min-w-0">
      <WorkspaceShellHeader tenantId={tenantId} banner={banner} />
      <main className="flex-1 p-6 max-w-6xl w-full mx-auto">{children}</main>
    </div>
  </div>
);

export default WorkspaceShell;
