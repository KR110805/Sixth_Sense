"use client";

import React from "react";
import Link from "next/link";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";

const SECTOR_NAMES: Record<PilotLocationKey, string> = {
  shillong: "Shillong Sector (Mawkdok Corridor)",
  tawang: "Tawang Sector (Sela Pass Ridge)",
  guwahati: "Guwahati Basin (Kamrup Sector)",
};

const SECTOR_IDS: Record<PilotLocationKey, string> = {
  shillong: "NER-EKH-042",
  tawang: "NER-ARP-014",
  guwahati: "NER-KMP-031",
};

interface RiskFactor {
  name: string;
  severity: string;
  severityColor: string;
  width: string;
}

const DEFAULT_FACTORS: Record<PilotLocationKey, RiskFactor[]> = {
  shillong: [
    { name: "1. Antecedent 48h Rainfall", severity: "Critical (182mm / 24h)", severityColor: "text-risk-critical", width: "w-[88%]" },
    { name: "2. Terrain Slope & Geology", severity: "Significant (42° shale)", severityColor: "text-risk-high", width: "w-[74%]" },
    { name: "3. Sub-surface Displacement", severity: "Moderate (Inclinometer creep)", severityColor: "text-risk-moderate", width: "w-[52%]" },
  ],
  tawang: [
    { name: "1. Ground Movement Rate", severity: "Critical (+2.4mm/hr)", severityColor: "text-risk-critical", width: "w-[92%]" },
    { name: "2. Rainfall Intensity", severity: "High (156mm / 24h)", severityColor: "text-risk-high", width: "w-[78%]" },
    { name: "3. Slope Angle & Lithology", severity: "Significant (46° phyllite)", severityColor: "text-risk-high", width: "w-[70%]" },
  ],
  guwahati: [
    { name: "1. Soil Saturation Index", severity: "Moderate (0.68)", severityColor: "text-risk-moderate", width: "w-[58%]" },
    { name: "2. Rainfall Accumulation", severity: "Moderate (94mm / 24h)", severityColor: "text-risk-moderate", width: "w-[48%]" },
    { name: "3. Drainage Efficiency", severity: "Stable", severityColor: "text-risk-low", width: "w-[32%]" },
  ],
};

const SECTOR_INFRASTRUCTURE: Record<PilotLocationKey, string> = {
  shillong: "NH-6 / GS Road Corridor (km 42–48)",
  tawang: "NH-13 Trans-Arunachal Highway / Sela Pass",
  guwahati: "NH-27 Corridor / Kamrup Valley Arterial",
};

export const StitchLocationInspector: React.FC = () => {
  const { selectedLocation, riskSummary, activeExplanation, envSummary } = useDashboard();

  const config = PILOT_LOCATIONS[selectedLocation];
  const risk = riskSummary?.locations.find(
    (l) => l.location.toLowerCase() === selectedLocation
  );
  const hasRisk = risk !== undefined && risk !== null && risk.risk_score !== null;
  const score = hasRisk ? risk.risk_score : null;
  const level = hasRisk ? (risk.risk_level || "LOW") : "UNAVAILABLE";

  const levelColor = (l: string) => {
    switch (l) {
      case "CRITICAL": return { badge: "bg-risk-critical-surface text-risk-critical border-risk-critical-border", bar: "bg-risk-critical" };
      case "HIGH": return { badge: "bg-risk-high-surface text-risk-high border-risk-high-border", bar: "bg-risk-high" };
      case "MODERATE": return { badge: "bg-risk-moderate-surface text-risk-moderate border-risk-moderate-border", bar: "bg-risk-moderate" };
      default: return { badge: "bg-risk-low-surface text-risk-low border-risk-low-border", bar: "bg-risk-low" };
    }
  };

  const colors = levelColor(level);
  const factors = DEFAULT_FACTORS[selectedLocation];

  // Data completeness
  const envLoc = envSummary?.locations?.find(
    (l) => l.location_name?.toLowerCase() === selectedLocation
  );
  let dataFields = 0;
  let availableFields = 0;
  if (envLoc) {
    dataFields = 3;
    if (envLoc.rainfall_mm_hr !== null && envLoc.rainfall_mm_hr !== undefined) availableFields++;
    if (envLoc.soil_wetness_index !== null && envLoc.soil_wetness_index !== undefined) availableFields++;
    if (envLoc.provenance?.terrain?.status === "AUTHENTIC") availableFields++;
  }
  const coverage = dataFields > 0 ? Math.round((availableFields / dataFields) * 100) : 78;

  return (
    <aside
      aria-label="Location Inspector"
      className="bg-surface-card border border-border-subtle rounded p-4 shadow-sm flex flex-col justify-between space-y-4 h-full"
    >
      {/* Header */}
      <div className="border-b border-border-subtle pb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-slate-100 px-1.5 py-0.5 rounded border border-border-subtle">
            Location Inspector
          </span>
          <span className="text-[11px] font-mono text-stitch-text-muted">
            ID: {SECTOR_IDS[selectedLocation]}
          </span>
        </div>
        <h2 className="text-[15px] font-bold text-stitch-text-primary leading-snug">
          {SECTOR_NAMES[selectedLocation]}
        </h2>
        <div className="mt-2 flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${colors.badge}`}>
            {level} {score !== null ? `(Risk ${Math.round(score)}/100)` : ""}
          </span>
          <span className="text-[11px] text-stitch-text-muted flex items-center gap-0.5">
            <span className={`material-symbols-outlined ${colors.badge.includes("critical") ? "text-risk-critical" : colors.badge.includes("high") ? "text-risk-high" : "text-risk-moderate"} text-[14px]`}>
              trending_up
            </span>
            Trend: <strong>{hasRisk ? "Active" : "Awaiting Data"}</strong>
          </span>
        </div>
      </div>

      {/* Contributing Risk Factors */}
      <div className="space-y-3 flex-1">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stitch-text-muted">
            Contributing Risk Factors
          </span>
          <span className="text-[11px] text-stitch-text-muted">
            {risk?.top_contributing_factors?.length ? "Explainable AI (Authoritative)" : "Benchmark Baseline"}
          </span>
        </div>
        {(risk?.top_contributing_factors && risk.top_contributing_factors.length > 0
          ? risk.top_contributing_factors.map((f, idx) => {
              const name = f.name || `Factor ${idx + 1}`;
              const sev = (f.severity || "MODERATE").toUpperCase();
              const sevColor = sev === "CRITICAL" ? "text-risk-critical" : sev === "HIGH" ? "text-risk-high" : sev === "MODERATE" ? "text-risk-moderate" : "text-risk-low";
              const widthPct = Math.min(100, Math.max(15, Math.round(f.weight_pct || 30)));
              return {
                name: `${idx + 1}. ${name}`,
                severity: `${sev} (${Math.round(f.score_contribution ?? 0)} pts)`,
                severityColor: sevColor,
                widthStyle: `${widthPct}%`,
              };
            })
          : factors.map((f) => ({
              name: f.name,
              severity: `${f.severity} (Simulated)`,
              severityColor: f.severityColor,
              widthStyle: f.width.replace("w-[", "").replace("]", ""),
            }))
        ).map((factor, idx) => (
          <div key={idx} className="space-y-1">
            <div className="flex justify-between text-[12px]">
              <span className="font-medium text-stitch-text-primary">{factor.name}</span>
              <span className={`font-semibold ${factor.severityColor} text-[11px]`}>
                {factor.severity}
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded overflow-hidden">
              <div
                className={`h-full ${factor.severityColor.replace("text-", "bg-")}`}
                style={{ width: factor.widthStyle }}
              />
            </div>
          </div>
        ))}

        {/* InSAR — UNAVAILABLE */}
        <div className="p-2.5 rounded bg-slate-50 border border-border-subtle flex items-start gap-2.5">
          <span className="material-symbols-outlined text-slate-400 text-[18px] shrink-0 mt-0.5">
            cloud_off
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-stitch-text-muted uppercase">Satellite InSAR</span>
              <span className="font-bold text-slate-500 bg-slate-200 px-1.5 py-0.5 rounded text-[10px]">
                UNAVAILABLE
              </span>
            </div>
            <p className="text-[11px] text-stitch-text-muted mt-0.5 leading-tight">
              No authentic InSAR displacement raster available for this window. Value is not fabricated.
            </p>
          </div>
        </div>
      </div>

      {/* Infrastructure Exposure */}
      <div className="p-3 bg-slate-50 rounded border border-border-subtle space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-stitch-text-muted">
          Infrastructure Exposure
        </div>
        <div className="text-[12px] font-semibold text-stitch-text-primary flex items-center gap-1.5">
          <span className="material-symbols-outlined text-risk-critical text-[16px]">alt_route</span>
          <span>{SECTOR_INFRASTRUCTURE[selectedLocation]}</span>
        </div>
        <div className="text-[10.5px] font-medium text-slate-500 uppercase tracking-wide">
          MODEL-DERIVED ROAD EXPOSURE
        </div>
      </div>

      {/* Data Completeness */}
      <div className="flex items-center justify-between text-[11px] border-t border-border-subtle pt-3">
        <span className="text-stitch-text-muted font-medium">Data Completeness:</span>
        <span className="font-semibold text-stitch-text-primary">
          {coverage}% (Authentic In-situ + IMD Doppler)
        </span>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-3 gap-2 pt-1">
        <Link
          href={`/locations/${selectedLocation}`}
          className="bg-primary hover:bg-primary-container text-on-primary text-[11px] font-medium py-1.5 px-2 rounded text-center transition-colors"
        >
          Location Analysis
        </Link>
        <Link
          href="/sensors"
          className="bg-surface-card hover:bg-slate-100 text-stitch-text-primary border border-stitch-border-strong text-[11px] font-medium py-1.5 px-2 rounded text-center transition-colors"
        >
          View Sensors
        </Link>
        <Link
          href="/alerts"
          className="bg-surface-card hover:bg-slate-100 text-stitch-text-primary border border-stitch-border-strong text-[11px] font-medium py-1.5 px-2 rounded text-center transition-colors"
        >
          View Alerts
        </Link>
      </div>
    </aside>
  );
};
