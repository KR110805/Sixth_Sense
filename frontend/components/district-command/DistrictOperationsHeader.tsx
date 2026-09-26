"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuthority } from "../auth/AuthorityContext";
import { DemoRoleSwitcher } from "../auth/DemoRoleSwitcher";

interface DistrictOperationsHeaderProps {
  district: {
    districtId: string;
    name: string;
    marathiName: string;
    division: string;
    headquarters: string;
    riskScore: number;
    riskLevel: string;
    activeIncidentsCount: number;
    unverifiedIncidentsCount: number;
    activeAlertsCount: number;
    activeRestrictionsCount: number;
  };
  onOpenCopilot: () => void;
  onOpenResponsePlanning?: () => void;
}

export const DistrictOperationsHeader: React.FC<DistrictOperationsHeaderProps> = ({
  district,
  onOpenCopilot,
  onOpenResponsePlanning,
}) => {
  const { user } = useAuthority();
  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
          timeZone: "Asia/Kolkata",
        }) + " IST"
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const getRiskBadgeColor = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]";
      case "HIGH":
        return "bg-[#FFEDD5] text-[#EA580C] border-[#FED7AA]";
      case "WARNING":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "ADVISORY":
        return "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]";
      case "NORMAL":
      default:
        return "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]";
    }
  };

  return (
    <header className="bg-white border-b border-[#D9DDE3] px-3.5 py-1.5 select-none font-sans text-[#171A1F] sticky top-0 z-40 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Branding & District Hierarchy */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-1 px-2 py-1 rounded bg-[#F5F6F8] hover:bg-[#E5E7EB] border border-[#D9DDE3] text-[#1E40AF] text-[11px] font-mono font-bold transition-colors group shrink-0"
            title="Return to Maharashtra State Operations Center"
          >
            <span className="material-symbols-outlined text-[14px] group-hover:-translate-x-0.5 transition-transform">
              arrow_back
            </span>
            <span className="hidden sm:inline">STATE SEOC</span>
          </Link>

          <div className="h-4 w-px bg-[#D9DDE3] shrink-0" />

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono font-bold tracking-wider text-[#5F6670] uppercase">
                DEOC PUNE
              </span>
              <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]">
                {district.division.toUpperCase()} DIV
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0] font-bold">
                AUTHENTIC
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <h1 className="text-[13px] font-bold text-[#171A1F] tracking-tight uppercase font-mono truncate">
                {district.name} DISTRICT <span className="font-normal text-[#5F6670]">({district.marathiName})</span>
              </h1>
            </div>
          </div>
        </div>

        {/* Center: Live District KPI Strip */}
        <div className="hidden xl:flex items-center gap-2 px-2 py-1 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[10px] font-mono shrink-0">
          <div className="flex items-center gap-1">
            <span className="text-[#5F6670] font-bold">RISK:</span>
            <span className="font-bold text-[#171A1F]">{district.riskScore}/100</span>
            <span className={`px-1 py-0.2 rounded border font-bold text-[9px] ${getRiskBadgeColor(district.riskLevel)}`}>
              {district.riskLevel}
            </span>
          </div>

          <div className="h-3 w-px bg-[#D9DDE3]" />

          <div className="flex items-center gap-1">
            <span className="text-[#5F6670] font-bold">INCIDENTS:</span>
            <span className="font-bold text-[#DC2626]">{district.activeIncidentsCount}</span>
            {district.unverifiedIncidentsCount > 0 && (
              <span className="px-1 py-0.2 rounded bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A] text-[9px] font-bold">
                {district.unverifiedIncidentsCount} UNVERIFIED
              </span>
            )}
          </div>

          <div className="h-3 w-px bg-[#D9DDE3]" />

          <div className="flex items-center gap-1">
            <span className="text-[#5F6670] font-bold">ALERTS:</span>
            <span className="font-bold text-[#EA580C]">{district.activeAlertsCount}</span>
          </div>

          <div className="h-3 w-px bg-[#D9DDE3]" />

          <div className="flex items-center gap-1">
            <span className="text-[#5F6670] font-bold">RESTRICTIONS:</span>
            <span className="font-bold text-[#D97706]">{district.activeRestrictionsCount}</span>
          </div>
        </div>

        {/* Right: Role Switcher, Response Planning, Copilot Button & Clock */}
        <div className="flex items-center gap-2 shrink-0">
          <DemoRoleSwitcher />

          {onOpenResponsePlanning ? (
            <button
              onClick={onOpenResponsePlanning}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#10B981] hover:bg-[#059669] text-white text-[11px] font-mono font-bold transition-all shadow-xs shrink-0"
              title="Open AI Safe Route & Response Simulation for this District"
            >
              <span className="material-symbols-outlined text-[14px]">alt_route</span>
              <span className="hidden sm:inline">PLANNING</span>
            </button>
          ) : (
            <Link
              href={`/scenario-lab/response-simulation?district=${district.districtId}`}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#10B981] hover:bg-[#059669] text-white text-[11px] font-mono font-bold transition-all shadow-xs shrink-0"
              title="Open AI Safe Route & Response Simulation for this District"
            >
              <span className="material-symbols-outlined text-[14px]">alt_route</span>
              <span className="hidden sm:inline">PLANNING</span>
            </Link>
          )}

          <button
            onClick={onOpenCopilot}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-[11px] font-mono font-bold transition-all shadow-xs shrink-0"
            title="Ask SIXTH SENSE AI Operations Copilot for Pune District"
          >
            <span className="material-symbols-outlined text-[14px]">smart_toy</span>
            <span>COPILOT</span>
          </button>

          <div className="hidden lg:flex items-center gap-1.5 pl-2 border-l border-[#D9DDE3] text-[11px] font-mono text-[#5F6670] shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
            <span>{currentTime || "07:45:00 IST"}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
