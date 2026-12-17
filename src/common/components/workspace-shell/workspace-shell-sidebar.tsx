"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Building2, CreditCard, ShieldCheck } from "lucide-react";
import { cn } from "@/common/lib/utils/cn.util";

const NAV_ITEMS = [
  {
    href: "/billing",
    label: "Billing & Invoices",
    icon: CreditCard,
  },
  {
    href: "/usage-metering",
    label: "Usage Metering",
    icon: Activity,
  },
  {
    href: "/tenants",
    label: "Tenants & Workspaces",
    icon: Building2,
  },
] as const;

const WorkspaceShellSidebar = () => {
  const pathname = usePathname();

  return (
    <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/80 p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-2.5 pb-6 mb-6 border-b border-slate-800/80">
          <div className="h-8 w-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 font-bold text-sm">
            PL
          </div>
          <div>
            <div className="text-sm font-semibold text-white tracking-tight">
              PulseLedger
            </div>
            <div className="text-[11px] text-slate-400">
              Screaming Architecture
            </div>
          </div>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/30"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="hidden md:block mt-8 rounded-lg border border-slate-800 bg-slate-900/60 p-3">
        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Domain Boundaries Active</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
          Modules communicate solely through explicit barrels and shared primitives.
        </p>
      </div>
    </aside>
  );
};

export default WorkspaceShellSidebar;
