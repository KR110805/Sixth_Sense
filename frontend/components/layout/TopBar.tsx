"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useDashboard } from "../dashboard/DashboardContext";

const PAGE_TITLES: Record<string, string> = {
  "/": "Command Center Overview",
  "/risk-map": "Risk Map",
  "/locations": "Locations",
  "/sensors": "Sensor Network",
  "/alerts": "Alert Center",
  "/reports": "Citizen Reports",
  "/analysis": "Risk Analysis",
  "/analysis/replay": "Historical Replay",
  "/analysis/scenarios": "Scenario Analysis",
  "/analysis/demo-protocol": "Demo Protocol",
  "/analysis/validation": "Validation",
  "/data": "Environmental Data",
  "/data/provenance": "Data Provenance",
  "/data/audit": "Evidence Audit",
  "/architecture": "System Status",
};

const PAGE_SUBTITLES: Record<string, string> = {
  "/": "Consolidated Regional Threat & Geospatial Telemetry",
  "/risk-map": "GIS Risk Overlay & Contour Visualization",
  "/locations": "Monitored Pilot Locations — NER Corridor",
  "/sensors": "In-Situ Sensor Network Telemetry",
  "/alerts": "Active & Historical Alert Management",
  "/analysis": "Statistical Risk Intelligence & Trend Analysis",
  "/analysis/replay": "Historical Event Reconstruction & Validation",
  "/analysis/scenarios": "What-If Scenario Modeling",
  "/analysis/demo-protocol": "Interactive Alert Escalation Workflow Simulation",
  "/data": "Environmental Feature Pipeline Monitoring",
  "/data/provenance": "Data Source Lineage & Authenticity Tracking",
  "/architecture": "System Health, Infrastructure & Telemetry",
};

export const TopBar: React.FC<{ onToggleMobile?: () => void }> = ({ onToggleMobile }) => {
  const pathname = usePathname();
  const {
    isWsConnected,
    isTelemetryStale,
    refreshAll,
  } = useDashboard();

  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [agoStr, setAgoStr] = useState("just now");

  useEffect(() => {
    const update = () => {
      const diff = Math.floor((Date.now() - lastRefreshed.getTime()) / 1000);
      if (diff < 60) setAgoStr("just now");
      else if (diff < 120) setAgoStr("1m ago");
      else setAgoStr(`${Math.floor(diff / 60)}m ago`);
    };
    update();
    const t = setInterval(update, 10000);
    return () => clearInterval(t);
  }, [lastRefreshed]);

  const handleRefresh = async () => {
    await refreshAll();
    setLastRefreshed(new Date());
  };

  // Get page title — handle dynamic routes
  let pageTitle = PAGE_TITLES[pathname] || "SIXTH SENSE";
  if (pathname.startsWith("/locations/") && pathname !== "/locations") {
    const loc = pathname.split("/").pop();
    pageTitle = loc ? loc.charAt(0).toUpperCase() + loc.slice(1) + " Sector" : "Location";
  }

  const subtitle = PAGE_SUBTITLES[pathname] || "";

  return (
    <header className="h-16 px-6 bg-surface-card border-b border-border-subtle flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0 select-none">
      {/* Left: Title & Context */}
      <div className="min-w-0 flex items-center gap-3">
        {onToggleMobile && (
          <button
            onClick={onToggleMobile}
            className="md:hidden p-1 text-stitch-text-muted hover:text-stitch-text-primary rounded"
            aria-label="Toggle navigation"
          >
            <span className="material-symbols-outlined text-[20px]">menu</span>
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-[15px] font-bold tracking-tight text-primary leading-tight">
            SIXTH SENSE{" "}
            <span className="text-stitch-text-muted font-normal">— {pageTitle}</span>
          </h1>
          {subtitle && (
            <p className="text-[12px] text-stitch-text-muted leading-tight truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Center: Focus Sector Badge */}
      <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-md bg-slate-100 border border-border-subtle text-[12px] shrink-0">
        <span className="material-symbols-outlined text-slate-500 text-[16px]">travel_explore</span>
        <span className="text-stitch-text-primary font-medium">Sector: North-East Region (NER)</span>
        <span className="text-stitch-text-muted">• Focus: Brahmaputra &amp; Shillong Massif</span>
      </div>

      {/* Right: Calm Indicators & System link */}
      <div className="flex items-center gap-3 shrink-0 text-[12px]">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-slate-50 border border-border-subtle text-stitch-text-muted">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isWsConnected && !isTelemetryStale
                ? "bg-emerald-500"
                : isTelemetryStale
                ? "bg-amber-400"
                : "bg-gray-400"
            }`}
          />
          <span className="font-medium text-stitch-text-primary">
            {isWsConnected ? (isTelemetryStale ? "DELAYED" : "LIVE") : "OFFLINE"}
          </span>
          <span>•</span>
          <span>Updated {agoStr}</span>
          <span>•</span>
          <span className="font-semibold text-slate-600">DEMO MODE</span>
        </div>
        <Link
          href="/architecture"
          className="text-primary hover:underline font-medium text-[12px] flex items-center gap-1 shrink-0"
        >
          <span>System Status</span>
          <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
        </Link>
      </div>
    </header>
  );
};
