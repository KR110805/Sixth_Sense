"use client";

import React from "react";
import Link from "next/link";
import { TrendingUp, Minus, ChevronRight } from "lucide-react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";

const riskColor = (level: string) => {
  switch (level) {
    case "CRITICAL": return { text: "text-risk-critical", bg: "bg-risk-critical-bg", border: "border-risk-critical/20" };
    case "HIGH": return { text: "text-risk-high", bg: "bg-risk-high-bg", border: "border-risk-high/20" };
    case "MODERATE": return { text: "text-risk-moderate", bg: "bg-risk-moderate-bg", border: "border-risk-moderate/20" };
    default: return { text: "text-risk-low", bg: "bg-risk-low-bg", border: "border-risk-low/20" };
  }
};

export const LocationsAttentionList: React.FC = () => {
  const { riskSummary } = useDashboard();

  const locations = (["tawang", "shillong", "guwahati"] as PilotLocationKey[])
    .map((key) => {
      const cfg = PILOT_LOCATIONS[key];
      const risk = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
      const score = risk?.risk_score ?? (key === "guwahati" ? 48 : key === "shillong" ? 63 : 68);
      const level = risk?.risk_level ?? (key === "guwahati" ? "MODERATE" : "HIGH");
      const trend = risk?.trend ?? (key === "tawang" ? "STABLE" : "SLOW_INCREASE");
      const driver = risk?.top_contributing_factors?.[0]?.name ?? 
        (key === "tawang" ? "Steep terrain slope" : "Rainfall accumulation");

      return { key, name: cfg.name, district: cfg.district, state: cfg.state, score, level, trend, driver };
    })
    .sort((a, b) => b.score - a.score);

  return (
    <div className="bg-white border border-gray-200 rounded-lg h-[480px] flex flex-col">
      <div className="px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-900">Locations requiring attention</h3>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
        {locations.map((loc) => {
          const colors = riskColor(loc.level);
          const isIncreasing = loc.trend?.includes("INCREASE") || loc.trend?.includes("SPIKE");

          return (
            <Link
              key={loc.key}
              href={`/locations/${loc.key}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-gray-900">{loc.name}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${colors.text} ${colors.bg}`}>
                    {loc.level}
                  </span>
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {loc.district}, {loc.state}
                </div>
                <div className="text-xs text-gray-500 mt-1">{loc.driver}</div>
              </div>

              <div className="flex items-center gap-3 shrink-0 ml-3">
                {/* Score */}
                <div className="text-right">
                  <div className={`text-xl font-bold ${colors.text}`}>{Math.round(loc.score)}</div>
                  <div className="text-[10px] text-gray-400">/ 100</div>
                </div>

                {/* Trend */}
                <div className="flex flex-col items-center w-5">
                  {isIncreasing ? (
                    <TrendingUp className="w-4 h-4 text-risk-moderate" />
                  ) : (
                    <Minus className="w-4 h-4 text-gray-300" />
                  )}
                </div>

                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
