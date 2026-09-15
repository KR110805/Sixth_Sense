"use client";

import React, { useState, useEffect } from "react";
import { RefreshCw, Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useDashboard } from "../dashboard/DashboardContext";

const PAGE_TITLES: Record<string, string> = {
  "/": "Risk Overview",
  "/risk-map": "Risk Map",
  "/locations": "Locations",
  "/sensors": "Sensor Network",
  "/alerts": "Alerts",
  "/analysis": "Risk Analysis",
  "/analysis/replay": "Historical Events",
  "/analysis/scenarios": "Scenario Analysis",
  "/analysis/validation": "Validation",
  "/data": "Environmental Data",
  "/data/provenance": "Sources & Provenance",
  "/data/audit": "Evidence Audit",
  "/architecture": "System Architecture",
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
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const update = () => {
      const diff = Math.floor((Date.now() - lastRefreshed.getTime()) / 1000);
      if (diff < 60) setAgoStr("just now");
      else if (diff < 120) setAgoStr("1 min ago");
      else setAgoStr(`${Math.floor(diff / 60)} min ago`);
    };
    update();
    const t = setInterval(update, 10000);
    return () => clearInterval(t);
  }, [lastRefreshed]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshAll();
    setLastRefreshed(new Date());
    setTimeout(() => setIsRefreshing(false), 400);
  };

  // Get page title — handle dynamic routes
  let pageTitle = PAGE_TITLES[pathname] || "SIH26001";
  if (pathname.startsWith("/locations/") && pathname !== "/locations") {
    const loc = pathname.split("/").pop();
    pageTitle = loc ? loc.charAt(0).toUpperCase() + loc.slice(1) : "Location";
  }

  return (
    <header className="h-14 bg-white border-b border-gray-200 px-4 sm:px-6 flex items-center justify-between shrink-0 select-none">
      {/* Left: page title */}
      <div className="flex items-center gap-3">
        {onToggleMobile && (
          <button
            onClick={onToggleMobile}
            className="md:hidden p-1 text-gray-500 hover:text-gray-700 rounded"
            aria-label="Toggle navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div>
          <h1 className="text-base font-semibold text-gray-900">{pageTitle}</h1>
          <p className="text-xs text-gray-500 hidden sm:block">
            Northeast India · 3 monitored locations
          </p>
        </div>
      </div>

      {/* Right: status + refresh */}
      <div className="flex items-center gap-4 text-xs">
        {/* Live status */}
        <div className="flex items-center gap-2 text-gray-500">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isWsConnected && !isTelemetryStale
                ? "bg-green-500"
                : isTelemetryStale
                ? "bg-amber-400"
                : "bg-gray-400"
            }`}
          />
          <span className="font-medium text-gray-700">
            {isWsConnected ? (isTelemetryStale ? "Delayed" : "Live") : "Offline"}
          </span>
          <span className="text-gray-400 hidden sm:inline">·</span>
          <span className="text-gray-400 hidden sm:inline">Updated {agoStr}</span>
        </div>

        {/* Refresh */}
        <button
          onClick={handleRefresh}
          className={`p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors ${
            isRefreshing ? "animate-spin" : ""
          }`}
          title="Refresh data"
          aria-label="Refresh data"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
