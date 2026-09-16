"use client";

import React from "react";
import { useDashboard, PilotLocationKey, PILOT_LOCATIONS } from "../dashboard/DashboardContext";

const LOCATION_REGIONS: Record<PilotLocationKey, string> = {
  tawang: "Arunachal Ridge",
  shillong: "Meghalaya Plateau",
  guwahati: "Assam Valley",
};

const LOCATION_DESCRIPTIONS: Record<PilotLocationKey, string> = {
  tawang: "Ground displacement + rainfall convergence",
  shillong: "Elevated pore pressure & continuous rain",
  guwahati: "Stable slope drainage",
};

export const LocationsAttentionList: React.FC = () => {
  const { riskSummary, setSelectedLocation, selectedLocation } = useDashboard();

  const locations = (["tawang", "shillong", "guwahati"] as PilotLocationKey[]).map((key) => {
    const risk = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
    return {
      key,
      name: PILOT_LOCATIONS[key].name,
      region: LOCATION_REGIONS[key],
      desc: LOCATION_DESCRIPTIONS[key],
      score: risk?.risk_score ?? null,
      level: risk?.risk_level ?? "UNAVAILABLE",
    };
  });

  // Sort by risk descending (null scores last)
  locations.sort((a, b) => {
    if (a.score === null && b.score === null) return 0;
    if (a.score === null) return 1;
    if (b.score === null) return -1;
    return (b.score ?? 0) - (a.score ?? 0);
  });

  const dotColor = (level: string) => {
    switch (level) {
      case "CRITICAL": return "bg-risk-critical";
      case "HIGH": return "bg-risk-high";
      case "MODERATE": return "bg-risk-moderate";
      default: return "bg-risk-low";
    }
  };

  const textColor = (level: string) => {
    switch (level) {
      case "CRITICAL": return "text-risk-critical";
      case "HIGH": return "text-risk-high";
      case "MODERATE": return "text-risk-moderate";
      default: return "text-risk-low";
    }
  };

  const isCritical = (level: string) => level === "CRITICAL" || level === "HIGH";

  return (
    <div className="bg-surface-card border border-border-subtle rounded p-4 shadow-sm flex flex-col justify-between h-full">
      <div className="flex items-center justify-between pb-2 border-b border-border-subtle mb-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-stitch-text-muted">
          Locations Requiring Attention
        </span>
        <span className="text-[11px] text-stitch-text-muted font-medium">
          {locations.filter((l) => isCritical(l.level)).length} Priority Sectors Active
        </span>
      </div>
      <div className="space-y-2 flex-1">
        {locations.map((loc) => (
          <button
            key={loc.key}
            onClick={() => setSelectedLocation(loc.key)}
            className={`w-full p-2 rounded border transition-colors flex items-center justify-between gap-3 cursor-pointer text-left ${
              selectedLocation === loc.key
                ? "bg-slate-100 border-stitch-border-strong"
                : loc.level === "HIGH" || loc.level === "CRITICAL"
                ? "bg-orange-50/50 border-risk-high-border/60 hover:bg-orange-50"
                : "bg-slate-50 border-border-subtle hover:bg-slate-100"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColor(loc.level)} ${
                  loc.level === "CRITICAL" ? "animate-ping" : ""
                }`}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-stitch-text-primary text-[13px]">
                    {loc.name}
                  </span>
                  <span className="text-[11px] text-stitch-text-muted">{loc.region}</span>
                </div>
                <p className="text-[11px] text-stitch-text-muted truncate">{loc.desc}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className={`text-[12px] font-bold ${textColor(loc.level)}`}>
                {loc.score !== null ? `Risk ${Math.round(loc.score)}` : "Risk —"}
              </div>
              <span className={`text-[10px] font-semibold uppercase ${textColor(loc.level)}`}>
                {loc.level}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
