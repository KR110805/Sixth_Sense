"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useDashboard } from "../dashboard/DashboardContext";
import { STATE_COMMAND_NAVIGATION } from "../../lib/stateNavigation";
import { StateCommandHeader } from "./StateCommandHeader";
import { TechnicalDataDrawer } from "../dashboard/TechnicalDataDrawer";

export const StateCommandShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const { activeAlerts } = useDashboard();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    COMMAND: true,
    INTELLIGENCE: false,
    OPERATIONS: true,
    PLANNING: false,
    "SPECIALIZED RISK PREDICTION": false,
    SYSTEM: false,
  });

  const toggleSection = (title: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  const alertCount = activeAlerts?.length || 2;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F5F6F8] text-[#171A1F] antialiased font-sans">
      {/* 1. DESKTOP STATE COMMAND SIDEBAR (Collapsible per Section 22) */}
      <aside
        className={`hidden md:flex flex-col ${
          collapsed ? "w-14" : "w-[230px]"
        } bg-white border-r border-[#D9DDE3] shrink-0 h-screen select-none z-40 transition-all duration-200`}
      >
        {/* Brand Bar */}
        <div className="p-3 border-b border-[#D9DDE3] flex items-center justify-between bg-[#F5F6F8]">
          <Link href="/" className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded bg-white border border-[#D9DDE3] flex items-center justify-center p-1 shadow-xs shrink-0">
              <Image
                src="/sixth-sense-insignia.svg"
                alt="Sixth Sense Logo"
                width={22}
                height={22}
                className="w-full h-full object-contain"
              />
            </div>
            {!collapsed && (
              <div className="min-w-0 truncate">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[12px] tracking-wide text-[#171A1F] uppercase font-mono truncate">
                    SIXTH SENSE
                  </span>
                </div>
                <p className="text-[10px] text-[#5F6670] truncate font-mono">
                  MAHARASHTRA SEOC
                </p>
              </div>
            )}
          </Link>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 overflow-y-auto p-1.5 space-y-2 text-xs font-sans">
          {STATE_COMMAND_NAVIGATION.map((section, sIdx) => {
            const isSectionOpen = openSections[section.title] ?? true;

            return (
              <div key={section.title || `s-${sIdx}`} className="space-y-0.5">
                {/* Section Header Accordion */}
                {!collapsed ? (
                  <button
                    onClick={() => toggleSection(section.title)}
                    className="w-full px-2 py-1 flex items-center justify-between text-[10px] font-bold text-[#5F6670] hover:text-[#171A1F] uppercase tracking-wider font-mono transition-colors"
                  >
                    <span>{section.title}</span>
                    <span className="material-symbols-outlined text-[13px]">
                      {isSectionOpen ? "expand_less" : "expand_more"}
                    </span>
                  </button>
                ) : (
                  <div className="h-2" />
                )}

                {/* Section Items */}
                {(collapsed || isSectionOpen) && (
                  <div className="space-y-0.5">
                    {section.items.map((item) => {
                      const isActive =
                        item.href === "/"
                          ? pathname === "/"
                          : pathname === item.href || pathname.startsWith(`${item.href}/`);

                      const isAlertItem = item.href === "/alerts";
                      const badgeText = isAlertItem && alertCount > 0 ? `${alertCount}` : item.badge;

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          title={collapsed ? item.name : undefined}
                          className={`flex items-center ${
                            collapsed ? "justify-center px-1.5" : "justify-between px-2.5"
                          } py-1.5 rounded text-[12px] transition-all group ${
                            isActive
                              ? "bg-[#EFF6FF] text-[#1E40AF] font-semibold border-l-2 border-[#1E40AF]"
                              : "text-[#5F6670] hover:bg-[#F5F6F8] hover:text-[#171A1F]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <span
                              className={`material-symbols-outlined text-[18px] shrink-0 ${
                                isActive ? "text-[#1E40AF]" : "text-[#9096A2] group-hover:text-[#5F6670]"
                              }`}
                            >
                              {item.icon}
                            </span>
                            {!collapsed && <span className="truncate">{item.name}</span>}
                          </div>

                          {!collapsed && badgeText && (
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.2 rounded font-mono ${
                                isAlertItem && alertCount > 0
                                  ? "bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]"
                                  : "bg-[#F5F6F8] text-[#5F6670] border border-[#D9DDE3]"
                              }`}
                            >
                              {badgeText}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Footer with Collapse Rail Toggle */}
        <div className="p-2 border-t border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between text-[10px] text-[#5F6670]">
          {!collapsed && (
            <div className="font-mono">
              <span className="text-[#171A1F] font-bold">MH-SEOC</span> • 36 Dists
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 rounded hover:bg-white text-[#5F6670] hover:text-[#171A1F] transition-colors mx-auto"
            title={collapsed ? "Expand Sidebar" : "Collapse Sidebar to Rail"}
          >
            <span className="material-symbols-outlined text-[16px]">
              {collapsed ? "chevron_right" : "chevron_left"}
            </span>
          </button>
        </div>
      </aside>

      {/* 2. MOBILE DRAWER NAVIGATION */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[280px] bg-white h-full flex flex-col shadow-2xl border-r border-[#D9DDE3]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-[#D9DDE3] flex items-center justify-between bg-[#F5F6F8]">
              <div className="flex items-center gap-2">
                <Image
                  src="/sixth-sense-insignia.svg"
                  alt="Logo"
                  width={22}
                  height={22}
                />
                <span className="font-bold text-xs uppercase tracking-wider font-mono text-[#171A1F]">
                  MAHARASHTRA SEOC
                </span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-[#5F6670] hover:text-[#171A1F]"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-4 text-xs font-sans">
              {STATE_COMMAND_NAVIGATION.map((section) => (
                <div key={section.title} className="space-y-1">
                  <div className="px-2 text-[10px] font-bold text-[#5F6670] uppercase font-mono">
                    {section.title}
                  </div>
                  <div className="space-y-0.5">
                    {section.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded text-xs text-[#171A1F] hover:bg-[#F5F6F8]"
                      >
                        <span className="material-symbols-outlined text-[17px] text-[#5F6670]">
                          {item.icon}
                        </span>
                        <span>{item.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* 3. MAIN APPLICATION WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-[#F5F6F8]">
        {/* State Command Header */}
        <StateCommandHeader
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        />

        {/* Page Content Viewport */}
        <main className="flex-1 overflow-y-auto min-h-0 relative bg-[#F5F6F8]">
          {children}
        </main>
      </div>

      {/* Technical Data Drawer Modal */}
      <TechnicalDataDrawer />
    </div>
  );
};
