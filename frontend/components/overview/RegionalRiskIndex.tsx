"use client";

import React from "react";
import { useDashboard, PilotLocationKey } from "../dashboard/DashboardContext";

export const RegionalRiskIndex: React.FC = () => {
  const { riskSummary } = useDashboard();

  const locations = (["guwahati", "shillong", "tawang"] as PilotLocationKey[]).map((key) => {
    const risk = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
    return {
      key,
      score: risk?.risk_score ?? null,
      level: risk?.risk_level ?? null,
    };
  });

  // Use the highest risk score as the regional index
  const validScores = locations.filter((l) => l.score !== null);
  const maxRisk = validScores.length > 0
    ? validScores.reduce((prev, curr) => ((curr.score ?? 0) > (prev.score ?? 0) ? curr : prev))
    : null;

  const isAvailable = maxRisk !== null && maxRisk.score !== null;
  const score = isAvailable ? maxRisk.score : null;
  const level = isAvailable ? (maxRisk.level || "LOW") : "UNAVAILABLE";

  const levelColor = (l: string) => {
    switch (l) {
      case "CRITICAL": return { badge: "bg-risk-critical-surface text-risk-critical border-risk-critical-border", trend: "text-risk-critical" };
      case "HIGH": return { badge: "bg-risk-high-surface text-risk-high border-risk-high-border", trend: "text-risk-high" };
      case "MODERATE": return { badge: "bg-risk-moderate-surface text-risk-moderate border-risk-moderate-border", trend: "text-risk-moderate" };
      case "LOW": return { badge: "bg-risk-low-surface text-risk-low border-risk-low-border", trend: "text-risk-low" };
      default: return { badge: "bg-slate-100 text-slate-500 border-slate-300", trend: "text-slate-400" };
    }
  };

  const colors = levelColor(level);

  return (
    <div className="bg-surface-card border border-border-subtle rounded p-4 flex flex-col justify-between shadow-sm h-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-stitch-text-muted">
          Regional Risk Index
        </span>
        <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${colors.badge}`}>
          {level}
        </span>
      </div>
      <div className="my-2">
        <div className="flex items-baseline gap-2">
          <span className="text-[36px] font-bold text-stitch-text-primary leading-none">
            {score !== null ? Math.round(score) : "—"}
          </span>
          <span className="text-[16px] text-stitch-text-muted font-medium">/ 100</span>
          <span className={`ml-auto text-[12px] font-semibold ${colors.trend} flex items-center`}>
            {isAvailable ? (
              <>
                <span className="material-symbols-outlined text-[16px]">trending_flat</span>
                Active Evaluation
              </>
            ) : (
              "Awaiting Sensor Data"
            )}
          </span>
        </div>
        {/* Risk Bar */}
        <div className="mt-3">
          <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden flex">
            <div className="h-full bg-emerald-500 w-[20%]" title="Low (0-20)" />
            <div className="h-full bg-amber-400 w-[30%]" title="Moderate (21-50)" />
            <div className="h-full bg-orange-500 w-[25%]" title="High (51-75)" />
            <div className="h-full bg-red-600 w-[25%]" title="Critical (76-100)" />
          </div>
          <div className="flex justify-between text-[10px] text-stitch-text-muted mt-1 uppercase font-medium">
            <span>0</span>
            <span>20</span>
            <span>50</span>
            <span className={`font-bold ${colors.trend}`}>
              75 {score !== null ? `(Now ${Math.round(score)})` : ""}
            </span>
            <span>100</span>
          </div>
        </div>
      </div>
      <p className="text-[10.5px] text-stitch-text-muted pt-2 border-t border-border-subtle mt-2">
        Operational index synthesized from IMD radar, piezometric arrays &amp; slope kinematics. Not raw event probability.
      </p>
    </div>
  );
};
