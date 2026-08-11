"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Activity,
  Settings2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { workspaceNav } from "@/config/site";
import { Brand } from "@/components/common/brand";
import { UserMenu } from "@/components/app-shell/user-menu";
import { useAuth } from "@/providers/auth-provider";

const iconMap: Record<string, LucideIcon> = {
  overview: LayoutGrid,
  activity: Activity,
  settings: Settings2,
};

export function SidebarContent({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-5 pb-4">
        <Brand variant="full" markClassName="size-8" />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
        {workspaceNav.map((section) => (
          <div key={section.label} className="space-y-1">
            <p className="px-2.5 pb-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/40">
              {section.label}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = iconMap[item.icon] ?? LayoutGrid;
                const active = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[0.85rem] font-medium transition-colors",
                        active
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                      )}
                    >
                      <Icon className="size-4" />
                      {item.title}
                      {active && (
                        <span className="ml-auto size-1.5 rounded-full bg-sidebar-primary" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {user && (
        <div className="border-t border-sidebar-border p-3">
          <UserMenu />
        </div>
      )}
    </div>
  );
}
