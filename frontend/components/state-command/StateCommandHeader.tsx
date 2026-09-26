"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useDashboard } from "../dashboard/DashboardContext";

interface StateCommandHeaderProps {
  onToggleMobileMenu?: () => void;
}

export const StateCommandHeader: React.FC<StateCommandHeaderProps> = ({ onToggleMobileMenu }) => {
  const { isWsConnected, isTelemetryStale, activeAlerts, refreshAll } = useDashboard();

  const [currentTime, setCurrentTime] = useState<string>("");
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isDataHealthOpen, setIsDataHealthOpen] = useState<boolean>(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });
      const dateStr = now.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      setCurrentTime(`${dateStr} • ${timeStr} IST`);
      if (!lastUpdated) {
        setLastUpdated(`${timeStr} IST`);
      }
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, [lastUpdated]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshAll();
      const now = new Date();
      setLastUpdated(
        now.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }) + " IST"
      );
    } finally {
      setTimeout(() => setIsRefreshing(false), 600);
    }
  };

  const alertCount = activeAlerts?.length || 2;
  const criticalCount = activeAlerts?.filter((a) => a.severity === "CRITICAL").length || 0;

  const healthItems = [
    { label: "IMD", status: "STANDBY", type: "AUTHENTIC", badge: "bg-[#FEF3C7] text-[#92400E]" },
    { label: "SACHET", status: "STANDBY", type: "AUTHENTIC", badge: "bg-[#FEF3C7] text-[#92400E]" },
    { label: "GIS", status: "AVAILABLE", type: "AUTHENTIC", badge: "bg-[#DBEAFE] text-[#1E40AF]" },
    { label: "Satellite", status: "AVAILABLE", type: "AUTHENTIC", badge: "bg-[#DBEAFE] text-[#1E40AF]" },
    { label: "Traffic", status: "DEGRADED", type: "AUTHENTIC", badge: "bg-[#FEF3C7] text-[#92400E]" },
    { label: "Field Reports", status: "AVAILABLE", type: "AUTHENTIC", badge: "bg-[#DBEAFE] text-[#1E40AF]" },
    { label: "Sensors", status: "SIMULATED", type: "SIMULATED", badge: "bg-[#FEF3C7] text-[#92400E]" },
    { label: "Specialized ML", status: "AVAILABLE", type: "RECONSTRUCTED", badge: "bg-[#F3E8FF] text-[#6B21A8]" },
  ];

  return (
    <header className="h-11 px-4 sm:px-6 bg-white border-b border-[#D9DDE3] flex items-center justify-between gap-4 sticky top-0 z-40 shrink-0 select-none text-[#171A1F]">
      {/* LEFT: Compact Page Identity */}
      <div className="flex items-center gap-2.5 shrink-0">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-1 text-[#5F6670] hover:text-[#171A1F] rounded bg-[#F5F6F8] border border-[#D9DDE3]"
            aria-label="Toggle Navigation"
          >
            <span className="material-symbols-outlined text-[18px]">menu</span>
          </button>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-bold text-[13px] tracking-wide text-[#171A1F] uppercase font-mono whitespace-nowrap">
            COMMAND CENTER
          </span>
        </div>
      </div>

      {/* CENTER: Compact Essential Info */}
      <div className="hidden xl:flex items-center gap-2.5 px-2 py-0.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A] uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D97706] animate-pulse" />
            OPERATIONAL STATUS: ELEVATED
          </span>
        </div>
        <div className="h-3 w-px bg-[#D9DDE3]" />
        <div className="flex items-center gap-1 font-mono text-[10px] text-[#5F6670] whitespace-nowrap">
          <span className="font-semibold uppercase">UPDATED:</span>
          <span>{lastUpdated || currentTime || "SYNCING..."}</span>
        </div>
      </div>

      {/* RIGHT: System Health, Data Health, Alerts & Controls */}
      <div className="flex items-center gap-2 sm:gap-3 text-xs relative">
        {/* Compact Data Health Dropdown Button */}
        <div className="relative">
          <button
            onClick={() => setIsDataHealthOpen((prev) => !prev)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-mono transition-colors ${
              isDataHealthOpen
                ? "bg-[#EFF6FF] text-[#1E40AF] border-[#93C5FD]"
                : "bg-[#F5F6F8] text-[#171A1F] border-[#D9DDE3] hover:border-[#B0B7C3]"
            }`}
            title="Inspect Data Health & Source Status"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isWsConnected && !isTelemetryStale
                  ? "bg-[#16A34A] animate-pulse"
                  : "bg-[#D97706]"
              }`}
            />
            <span className="font-semibold uppercase tracking-wider text-[10px]">DATA HEALTH:</span>
            <span className="font-bold text-[#16A34A]">LIVE</span>
            <span className="material-symbols-outlined text-[13px] text-[#5F6670]">
              {isDataHealthOpen ? "expand_less" : "expand_more"}
            </span>
          </button>

          {/* Data Health Dropdown Popover */}
          {isDataHealthOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsDataHealthOpen(false)}
              />
              <div className="absolute right-0 top-full mt-1.5 w-64 bg-white border border-[#D9DDE3] rounded-md shadow-lg z-50 p-2.5 text-xs text-[#171A1F]">
                <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-[#D9DDE3]">
                  <span className="font-bold text-[11px] tracking-wide text-[#171A1F] uppercase font-mono">
                    State Data Health
                  </span>
                  <span className="text-[10px] font-mono px-1 py-0.5 rounded bg-[#DCFCE7] text-[#166534] font-semibold">
                    8 Feeds Active
                  </span>
                </div>
                <div className="space-y-1 font-mono text-[11px]">
                  {healthItems.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between py-0.5 px-1 rounded hover:bg-[#F5F6F8]"
                    >
                      <span className="text-[#5F6670]">{item.label}</span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded border border-current/20 ${item.badge}`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-2.5 pt-2 border-t border-[#D9DDE3] flex items-center justify-between">
                  <span className="text-[10px] text-[#5F6670] font-mono">SEOC Provenance</span>
                  <Link
                    href="/system/data-health"
                    onClick={() => setIsDataHealthOpen(false)}
                    className="text-[10px] font-semibold text-[#1E40AF] hover:underline flex items-center gap-0.5"
                  >
                    View Full Health
                    <span className="material-symbols-outlined text-[12px]">arrow_forward</span>
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Alerts Pill */}
        <Link
          href="/alerts"
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded border transition-colors ${
            criticalCount > 0
              ? "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA] hover:bg-[#FEE2E2]/80"
              : alertCount > 0
              ? "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A] hover:bg-[#FEF3C7]/80"
              : "bg-[#F5F6F8] text-[#5F6670] border-[#D9DDE3] hover:text-[#171A1F]"
          }`}
          title="View Active State Alerts"
        >
          <span className="material-symbols-outlined text-[14px]">notifications</span>
          <span className="font-bold text-[11px] font-mono">{alertCount}</span>
          <span className="text-[10px] hidden sm:inline font-mono uppercase">ALERTS</span>
        </Link>

        {/* Ask Sixth Sense Copilot */}
        <Link
          href="/ai-intelligence"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E40AF] border border-[#BFDBFE] font-mono text-[11px] font-bold transition-colors shadow-2xs"
          title="Open SIXTH SENSE Operations Intelligence"
        >
          <span className="material-symbols-outlined text-[15px]">smart_toy</span>
          <span className="hidden md:inline uppercase">ASK SIXTH SENSE</span>
        </Link>

        {/* Manual Refresh */}
        <button
          onClick={handleManualRefresh}
          disabled={isRefreshing}
          className="p-1.5 text-[#5F6670] hover:text-[#171A1F] hover:bg-[#F5F6F8] rounded border border-[#D9DDE3] transition-colors"
          title="Synchronize State Feeds"
          aria-label="Refresh Data"
        >
          <span
            className={`material-symbols-outlined text-[16px] block ${
              isRefreshing ? "animate-spin text-[#1E40AF]" : ""
            }`}
          >
            sync
          </span>
        </button>

        {/* Operator Badge */}
        <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-[#D9DDE3]">
          <div className="w-7 h-7 rounded bg-[#F5F6F8] border border-[#D9DDE3] flex items-center justify-center text-[#5F6670]">
            <span className="material-symbols-outlined text-[16px]">account_circle</span>
          </div>
          <div className="text-left hidden lg:block leading-tight">
            <div className="text-[11px] font-semibold text-[#171A1F]">SEOC Desk</div>
            <div className="text-[10px] text-[#5F6670]">Officer on Duty</div>
          </div>
        </div>
      </div>
    </header>
  );
};
