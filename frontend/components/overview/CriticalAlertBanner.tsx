"use client";

import React from "react";
import Link from "next/link";
import { useDashboard } from "../dashboard/DashboardContext";

export const CriticalAlertBanner: React.FC = () => {
  const { activeAlerts } = useDashboard();

  // Pick highest severity active alert
  const alert = activeAlerts && activeAlerts.length > 0 ? activeAlerts[0] : null;

  if (!alert) {
    return (
      <div className="bg-risk-low-surface border border-risk-low-border rounded p-4 shadow-sm flex flex-col justify-between h-full">
        <div>
          <div className="flex items-center gap-1.5 text-risk-low font-bold text-[12px] tracking-wide mb-1">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span>NO ACTIVE ALERTS</span>
          </div>
          <p className="text-[12px] text-stitch-text-primary leading-relaxed mt-2">
            All monitored sectors operating within normal parameters. Continuous monitoring active.
          </p>
        </div>
        <div className="mt-4 pt-3 border-t border-risk-low-border/50">
          <Link
            href="/alerts"
            className="text-primary hover:underline text-[12px] font-medium flex items-center gap-1"
          >
            View Alert History
            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
          </Link>
        </div>
      </div>
    );
  }

  const isCritical = alert.severity === "CRITICAL" || alert.severity === "HIGH";
  const locationName = typeof alert.location === "string" ? alert.location : alert.location?.name || "Unknown";

  return (
    <div className={`${isCritical ? "bg-risk-critical-surface border-risk-critical-border" : "bg-risk-high-surface border-risk-high-border"} border rounded p-4 shadow-sm flex flex-col justify-between h-full`}>
      <div>
        <div className={`flex items-center gap-1.5 ${isCritical ? "text-risk-critical" : "text-risk-high"} font-bold text-[12px] tracking-wide mb-1`}>
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{isCritical ? "CRITICAL EMERGENCY" : "HIGH WARNING"}: {locationName} Sector</span>
        </div>
        <div className="text-[11px] font-semibold text-stitch-text-muted uppercase tracking-wider mb-2">
          {alert.title || "Landslide Hazard Alert"} • ID: {alert.alert_id}
        </div>
        <p className="text-[12px] text-stitch-text-primary leading-relaxed">
          {alert.message || "Hazard threshold exceeded across monitored physical precursors."}
        </p>
      </div>
      <div className={`mt-4 pt-3 border-t ${isCritical ? "border-risk-critical-border/50" : "border-risk-high-border/50"} flex items-center gap-2`}>
        <Link
          href="/alerts"
          className={`${isCritical ? "bg-risk-critical hover:bg-red-700" : "bg-risk-high hover:bg-orange-700"} text-on-primary text-[12px] font-medium px-3 py-1.5 rounded transition-colors shadow-sm`}
        >
          Review Alert Dossier
        </Link>
        <button className="bg-surface-card hover:bg-slate-100 text-stitch-text-primary border border-stitch-border-strong text-[12px] font-medium px-3 py-1.5 rounded transition-colors">
          Dispatch Advisory
        </button>
      </div>
    </div>
  );
};
