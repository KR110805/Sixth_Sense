"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDashboard } from "../dashboard/DashboardContext";
import Image from "next/image";

interface NavItem {
  name: string;
  href: string;
  icon: string; // Material Symbols icon name
  badge?: string;
  badgeVariant?: "default" | "warning" | "danger";
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<{ onCloseMobile?: () => void }> = ({ onCloseMobile }) => {
  const pathname = usePathname();
  const { activeAlerts } = useDashboard();

  const alertCount = activeAlerts?.length ?? 0;

  const navigation: NavSection[] = [
    {
      title: "",
      items: [
        { name: "Overview", href: "/", icon: "space_dashboard" },
      ],
    },
    {
      title: "MONITOR",
      items: [
        { name: "Risk Map", href: "/risk-map", icon: "map" },
        { name: "Locations", href: "/locations", icon: "location_on" },
        { name: "Sensors", href: "/sensors", icon: "sensors" },
      ],
    },
    {
      title: "RESPOND",
      items: [
        {
          name: "Alerts",
          href: "/alerts",
          icon: "notifications_active",
          badge: alertCount > 0 ? `${alertCount} ACT` : undefined,
          badgeVariant: alertCount > 0 ? "danger" : undefined,
        },
        { name: "Citizen Reports", href: "/reports", icon: "assignment_turned_in" },
      ],
    },
    {
      title: "ANALYZE",
      items: [
        { name: "Risk Analysis", href: "/analysis", icon: "analytics" },
        { name: "Historical Replay", href: "/analysis/replay", icon: "history" },
        { name: "Scenarios", href: "/analysis/scenarios", icon: "schema" },
        { name: "Demo Protocol", href: "/analysis/demo-protocol", icon: "model_training" },
      ],
    },
    {
      title: "DATA",
      items: [
        { name: "Environmental Data", href: "/data", icon: "database" },
        { name: "Provenance", href: "/data/provenance", icon: "verified_user" },
      ],
    },
    {
      title: "SYSTEM",
      items: [
        { name: "System Status", href: "/architecture", icon: "tune" },
      ],
    },
  ];

  return (
    <aside className="w-[240px] bg-surface-card border-r border-border-subtle flex flex-col justify-between h-screen sticky top-0 z-40 select-none shrink-0">
      <div className="flex flex-col h-full overflow-hidden">
        {/* Brand Header */}
        <div className="p-4 border-b border-border-subtle flex items-start gap-3">
          <div className="w-9 h-9 rounded-md overflow-hidden bg-slate-900 shrink-0 flex items-center justify-center p-0.5 shadow-sm border border-slate-700">
            <Image
              src="/sixth-sense-insignia.svg"
              alt="Sixth Sense"
              width={36}
              height={36}
              className="w-full h-full"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[14px] tracking-tight text-primary uppercase">
                SIXTH SENSE
              </span>
              <span className="text-[10px] font-semibold uppercase px-1 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                NER
              </span>
            </div>
            <p className="text-[11px] leading-tight text-stitch-text-muted mt-0.5 truncate">
              Early Warning &amp; Disaster Mgmt
            </p>
          </div>
        </div>

        {/* Navigation Tree */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-4 text-[13px] stitch-nav-scroll">
          {navigation.map((section, sIdx) => (
            <div key={section.title || `section-${sIdx}`}>
              {section.title && (
                <div className="px-2.5 text-[11px] font-semibold text-stitch-text-muted uppercase tracking-wider mb-1">
                  {section.title}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onCloseMobile}
                      className={`flex items-center justify-between px-2.5 py-2 rounded-md text-[13px] transition-colors ${
                        isActive
                          ? "bg-primary text-on-primary font-medium shadow-sm"
                          : "text-stitch-text-primary hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <span
                          className={`material-symbols-outlined text-[18px] ${
                            isActive ? "text-on-primary" : "text-slate-500"
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span className="truncate">{item.name}</span>
                      </div>
                      {item.badge && (
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            item.badgeVariant === "danger"
                              ? "bg-risk-critical-surface text-risk-critical border border-risk-critical-border"
                              : item.badgeVariant === "warning"
                              ? "bg-risk-moderate-surface text-risk-moderate border border-risk-moderate-border"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Operational Status */}
        <div className="p-3 border-t border-border-subtle bg-slate-50/80">
          <div className="flex items-center gap-2 text-[11px] text-stitch-text-primary font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span>System Operational</span>
          </div>
          <div className="text-[11px] text-stitch-text-muted mt-0.5">
            NER Core Active • Last Sync: {new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })} IST
          </div>
        </div>
      </div>
    </aside>
  );
};
