"use client";

import React from "react";
import { useDashboard } from "../dashboard/DashboardContext";

export const CompactAlertsSection: React.FC = () => {
  const { activeAlerts } = useDashboard();
  const hasAlerts = activeAlerts && activeAlerts.length > 0;

  if (!hasAlerts) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg px-4 py-3 flex items-center gap-3">
        <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
        <span className="text-sm text-gray-600">
          No active alerts — continuous monitoring in progress.
        </span>
      </div>
    );
  }

  const severityOrder: Record<string, number> = { CRITICAL: 0, HIGH: 1, MODERATE: 2, LOW: 3 };
  const sorted = [...activeAlerts].sort(
    (a, b) => (severityOrder[a.severity] ?? 4) - (severityOrder[b.severity] ?? 4)
  );

  const severityStyle = (severity: string) => {
    switch (severity) {
      case "CRITICAL": return "border-l-red-600 bg-red-50";
      case "HIGH": return "border-l-orange-500 bg-orange-50";
      case "MODERATE": return "border-l-amber-500 bg-amber-50";
      default: return "border-l-gray-400 bg-gray-50";
    }
  };

  return (
    <div className="space-y-2">
      {sorted.slice(0, 3).map((alert) => {
        const locName = typeof alert.location === "string"
          ? alert.location
          : alert.location?.name ?? "Unknown";

        return (
          <div
            key={alert.alert_id}
            className={`border-l-4 rounded-r-lg px-4 py-2.5 ${severityStyle(alert.severity)}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-900">{alert.severity}</span>
                <span className="text-xs text-gray-500">·</span>
                <span className="text-xs text-gray-700">{locName}</span>
              </div>
              <span className="text-[11px] text-gray-400">
                {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString("en-IN", { hour12: false, hour: "2-digit", minute: "2-digit" }) : ""}
              </span>
            </div>
            <p className="text-xs text-gray-600 mt-0.5">{alert.message}</p>
          </div>
        );
      })}
    </div>
  );
};
