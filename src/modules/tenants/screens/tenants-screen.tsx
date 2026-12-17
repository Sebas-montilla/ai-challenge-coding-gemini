import Card from "@/common/components/ui/card";
import type { TenantId } from "@/common/lib/types/shared.types";
import { formatShortDate } from "@/common/lib/utils/format-date.util";
import ApiKeyList from "../components/api-key-list";
import MemberRoleBadge from "../components/member-role-badge";
import { MEMBER_ROLE_PERMISSIONS } from "../lib/constants/tenant.constants";
import { getTenantWorkspace } from "../lib/services/tenants.service";

interface TenantsScreenProps {
  tenantId: TenantId;
}

const TenantsScreen = async ({ tenantId }: TenantsScreenProps) => {
  const workspace = await getTenantWorkspace(tenantId);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white tracking-tight">
          Tenants &amp; Workspaces
        </h2>
        <p className="text-sm text-slate-400">
          Organization profile, member RBAC roles, and ingestion API keys.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <span className="text-xs text-slate-400">Organization</span>
          <p className="mt-1 text-base font-semibold text-white">
            {workspace.organization.name}
          </p>
          <p className="text-xs font-mono text-slate-400">
            /{workspace.organization.slug}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-400">Billing Contact</span>
          <p className="mt-1 text-sm font-medium text-white">
            {workspace.organization.billingEmail}
          </p>
          <p className="text-xs text-slate-400">
            Region: {workspace.organization.region}
          </p>
        </Card>
        <Card className="p-4">
          <span className="text-xs text-slate-400">Workspace Provisioned</span>
          <p className="mt-1 text-sm font-medium text-white">
            {formatShortDate(workspace.organization.createdAt)}
          </p>
          <p className="text-xs text-slate-400">
            {workspace.members.length} active members
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Workspace Members</h3>
          <span className="text-xs text-slate-400">
            Owner / Admin / Viewer RBAC
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-950/40">
                <th className="px-4 py-2.5 font-medium">Member</th>
                <th className="px-4 py-2.5 font-medium">Email</th>
                <th className="px-4 py-2.5 font-medium">Role</th>
                <th className="px-4 py-2.5 font-medium">Permissions</th>
              </tr>
            </thead>
            <tbody>
              {workspace.members.map((member) => (
                <tr
                  key={member.id}
                  className="border-b border-slate-800/70 last:border-b-0 text-xs"
                >
                  <td className="px-4 py-3 font-medium text-white">
                    {member.name}
                  </td>
                  <td className="px-4 py-3 text-slate-300">{member.email}</td>
                  <td className="px-4 py-3">
                    <MemberRoleBadge role={member.role} />
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-400">
                    {MEMBER_ROLE_PERMISSIONS[member.role].join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ApiKeyList apiKeys={workspace.apiKeys} />
    </div>
  );
};

export default TenantsScreen;
