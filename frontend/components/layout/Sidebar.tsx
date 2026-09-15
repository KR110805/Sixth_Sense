"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Map,
  MapPin,
  Radio,
  AlertTriangle,
  BarChart2,
  Sliders,
  History,
  CloudRain,
  FileCheck2,
  Settings,
  Workflow,
  ShieldCheck,
} from "lucide-react";
import { useDashboard } from "../dashboard/DashboardContext";

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
  badgeVariant?: "default" | "warning" | "danger";
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<{ onCloseMobile?: () => void }> = ({ onCloseMobile }) => {
  const pathname = usePathname();
  const { alarmStatus, activeAlerts } = useDashboard();

  const alertCount = activeAlerts?.length ?? 0;

  const navigation: NavSection[] = [
    {
      title: "OVERVIEW",
      items: [
        { name: "Overview", href: "/", icon: LayoutDashboard },
      ],
    },
    {
      title: "MONITORING",
      items: [
        { name: "Risk Map", href: "/risk-map", icon: Map },
        { name: "Locations", href: "/locations", icon: MapPin },
        { name: "Sensors", href: "/sensors", icon: Radio },
      ],
    },
    {
      title: "RESPONSE",
      items: [
        {
          name: "Alerts",
          href: "/alerts",
          icon: AlertTriangle,
          badge: alertCount > 0 ? `${alertCount}` : undefined,
          badgeVariant: alertCount > 0 ? "danger" : undefined,
        },
      ],
    },
    {
      title: "ANALYSIS",
      items: [
        { name: "Risk Analysis", href: "/analysis", icon: BarChart2 },
        { name: "Historical Events", href: "/analysis/replay", icon: History },
        { name: "Scenarios", href: "/analysis/scenarios", icon: Sliders },
      ],
    },
    {
      title: "DATA",
      items: [
        { name: "Environmental Data", href: "/data", icon: CloudRain },
        { name: "Sources & Provenance", href: "/data/provenance", icon: FileCheck2 },
      ],
    },
    {
      title: "SYSTEM",
      items: [
        { name: "Architecture", href: "/architecture", icon: Workflow },
        { name: "Evidence Audit", href: "/data/audit", icon: ShieldCheck },
        { name: "Validation", href: "/analysis/validation", icon: Settings },
      ],
    },
  ];

  return (
    <aside className="w-56 bg-white border-r border-gray-200 flex flex-col h-full select-none shrink-0">
      {/* Brand */}
      <div className="px-5 py-4 border-b border-gray-200">
        <div className="text-sm font-semibold text-gray-900 tracking-tight">SIH26001</div>
        <div className="text-xs text-gray-500 mt-0.5 leading-snug">
          Landslide Risk<br />Monitoring
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4 text-[13px]">
        {navigation.map((section) => (
          <div key={section.title}>
            <div className="px-2 pb-1 text-[11px] font-medium text-gray-400 tracking-wider">
              {section.title}
            </div>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    className={`flex items-center justify-between px-2 py-1.5 rounded-md text-[13px] transition-colors ${
                      isActive
                        ? "bg-gray-100 text-gray-900 font-medium border-l-2 border-accent ml-0 pl-[6px]"
                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? "text-accent" : "text-gray-400"
                        }`}
                      />
                      <span className="truncate">{item.name}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`text-[10px] min-w-[18px] text-center px-1.5 py-0.5 rounded-full font-medium ${
                          item.badgeVariant === "danger"
                            ? "bg-red-100 text-red-700"
                            : item.badgeVariant === "warning"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-gray-100 text-gray-600"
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

      {/* System Status Footer */}
      <div className="px-4 py-3 border-t border-gray-200">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
          <span>System Operational</span>
        </div>
      </div>
    </aside>
  );
};
