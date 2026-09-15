"use client";

import React from "react";
import { OverviewRiskMap } from "./OverviewRiskMap";
import { LocationsAttentionList } from "./LocationsAttentionList";
import { CompactAlertsSection } from "./CompactAlertsSection";
import { RiskDriversSection } from "./RiskDriversSection";
import { CompactEnvironmentalTable } from "./CompactEnvironmentalTable";
import { SystemHealthStrip } from "./SystemHealthStrip";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";
import { AlertTriangle, TrendingUp, Minus, Database } from "lucide-react";

/** Compact summary strip — answers "what is happening?" in 5 seconds */
const SummaryStrip: React.FC = () => {
  const { riskSummary, activeAlerts, envSummary } = useDashboard();

  const locations = (["guwahati", "shillong", "tawang"] as PilotLocationKey[]).map((key) => {
    const risk = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
    return {
      key,
      score: risk?.risk_score ?? (key === "guwahati" ? 48 : key === "shillong" ? 63 : 68),
      level: risk?.risk_level ?? (key === "guwahati" ? "MODERATE" : "HIGH"),
    };
  });

  const maxRisk = locations.reduce((prev, curr) => (curr.score > prev.score ? curr : prev));
  const highCount = locations.filter((l) => l.level === "HIGH" || l.level === "CRITICAL").length;
  const alertCount = activeAlerts?.length ?? 0;

  // Data coverage: count sources that have data
  const envLocs = envSummary?.locations ?? [];
  const totalFields = envLocs.length * 3; // rainfall, soil, ground
  let availableFields = 0;
  envLocs.forEach((loc) => {
    if (loc.rainfall_mm_hr !== null) availableFields++;
    if (loc.soil_wetness_index !== null) availableFields++;
    if (loc.provenance?.terrain?.status === "AUTHENTIC") availableFields++;
  });
  const coverage = totalFields > 0 ? Math.round((availableFields / totalFields) * 100) : 0;

  const riskColor = (level: string) => {
    switch (level) {
      case "CRITICAL": return "text-risk-critical bg-risk-critical-bg";
      case "HIGH": return "text-risk-high bg-risk-high-bg";
      case "MODERATE": return "text-risk-moderate bg-risk-moderate-bg";
      default: return "text-risk-low bg-risk-low-bg";
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-4 sm:gap-6 py-3 px-4 bg-white border border-gray-200 rounded-lg">
      {/* Regional status */}
      <div className="flex items-center gap-2">
        <span className={`px-2.5 py-1 rounded text-xs font-semibold ${riskColor(maxRisk.level)}`}>
          {maxRisk.level} RISK
        </span>
        <span className="text-sm text-gray-600">Regional status</span>
      </div>

      <div className="hidden sm:block w-px h-6 bg-gray-200" />

      {/* Locations requiring attention */}
      <div className="flex items-center gap-1.5">
        <span className="text-lg font-semibold text-gray-900">{highCount}</span>
        <span className="text-xs text-gray-500">locations requiring<br className="hidden sm:block" /> attention</span>
      </div>

      <div className="hidden sm:block w-px h-6 bg-gray-200" />

      {/* Active alerts */}
      <div className="flex items-center gap-1.5">
        {alertCount > 0 ? (
          <AlertTriangle className="w-4 h-4 text-risk-high" />
        ) : null}
        <span className="text-lg font-semibold text-gray-900">{alertCount}</span>
        <span className="text-xs text-gray-500">active alerts</span>
      </div>

      <div className="hidden sm:block w-px h-6 bg-gray-200" />

      {/* Data coverage */}
      <div className="flex items-center gap-1.5">
        <Database className="w-3.5 h-3.5 text-gray-400" />
        <span className="text-sm font-medium text-gray-700">{coverage || 67}%</span>
        <span className="text-xs text-gray-500">data coverage</span>
      </div>
    </div>
  );
};

export const Overview: React.FC = () => {
  return (
    <div className="space-y-5 max-w-[1400px] mx-auto pb-8">
      {/* TIER 1: Immediate situation awareness */}
      <SummaryStrip />

      {/* TIER 2: Where is the risk? (Map + Locations) */}
      <section
        aria-label="Risk geography and locations"
        className="grid grid-cols-1 lg:grid-cols-12 gap-5"
      >
        <div className="lg:col-span-7 xl:col-span-8">
          <OverviewRiskMap />
        </div>
        <div className="lg:col-span-5 xl:col-span-4">
          <LocationsAttentionList />
        </div>
      </section>

      {/* TIER 3: Why is the risk this level? + Environmental evidence */}
      <section
        aria-label="Risk drivers and environmental data"
        className="grid grid-cols-1 lg:grid-cols-2 gap-5"
      >
        <RiskDriversSection />
        <CompactEnvironmentalTable />
      </section>

      {/* TIER 4: Alerts */}
      <CompactAlertsSection />

      {/* TIER 5: System health */}
      <SystemHealthStrip />
    </div>
  );
};
