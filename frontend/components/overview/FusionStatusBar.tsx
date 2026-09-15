"use client";

import React from "react";
import { ShieldAlert, AlertTriangle, CheckCircle, XCircle, Clock } from "lucide-react";
import { useDashboard } from "../dashboard/DashboardContext";

const getSeverityStyle = (level?: string) => {
  switch (level) {
    case "CRITICAL":
      return { badge: "bg-red-50 text-red-600 border-red-200", text: "text-red-600", dot: "bg-red-500" };
    case "HIGH":
      return { badge: "bg-amber-50 text-amber-600 border-amber-200", text: "text-amber-600", dot: "bg-amber-500" };
    case "MODERATE":
      return { badge: "bg-yellow-50 text-yellow-600 border-yellow-200", text: "text-yellow-600", dot: "bg-yellow-500" };
    case "LOW":
    default:
      return { badge: "bg-green-500/15 text-green-600 border-green-200", text: "text-green-600", dot: "bg-green-500" };
  }
};

const getQualityStyle = (tier?: string) => {
  switch (tier) {
    case "FULL":
      return "text-green-600";
    case "DEGRADED":
      return "text-yellow-600";
    case "MINIMAL":
      return "text-red-600";
    default:
      return "text-gray-500";
  }
};

export const FusionStatusBar: React.FC = () => {
  const { fusionResult, fusionLoading, isTelemetryStale, selectedLocation } = useDashboard();

  if (fusionLoading && !fusionResult) {
    return (
      <div className="bg-white border border-gray-200 rounded p-3 animate-pulse" role="status" aria-label="Loading fusion data">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded bg-gray-200" />
          <div className="h-4 w-48 bg-gray-200 rounded" />
          <div className="flex-1" />
          <div className="h-4 w-24 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  if (!fusionResult) {
    return (
      <div className="bg-white border border-gray-200 rounded p-3" role="alert">
        <div className="flex items-center gap-2 text-xs font-mono text-gray-500">
          <XCircle className="w-4 h-4 text-gray-400" />
          <span>FUSION UNAVAILABLE — Backend unreachable or no data for {selectedLocation.toUpperCase()}</span>
        </div>
      </div>
    );
  }

  const severity = getSeverityStyle(fusionResult.risk_level);
  const qualityColor = getQualityStyle(fusionResult.data_quality.quality_tier);
  const lastUpdated = new Date(fusionResult.timestamp).toLocaleTimeString("en-IN", { hour12: false });

  const sources = fusionResult.evidence_contributions;
  const conflictCount = fusionResult.conflicts.length;

  return (
    <div
      className="bg-white border border-gray-200 rounded p-3"
      role="region"
      aria-label="Risk fusion summary"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Left: Fused Risk Score */}
        <div className="flex items-center gap-3">
          <ShieldAlert className={`w-5 h-5 ${severity.text} shrink-0`} />
          <div className="flex items-center gap-2">
            <span className={`text-2xl font-bold font-mono ${severity.text}`}>
              {fusionResult.risk_score.toFixed(1)}
            </span>
            <span className="text-xs font-mono text-gray-500">/ 100</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border tracking-wider ${severity.badge}`}>
              {fusionResult.risk_level}
            </span>
          </div>
          <span className="text-[10px] font-mono text-gray-400 font-medium text-gray-400 hidden sm:inline">
            FUSED RISK INDEX
          </span>
        </div>

        {/* Center: Evidence Sources */}
        <div className="flex items-center gap-3">
          {sources.map((src) => (
            <div
              key={src.source}
              className="flex items-center gap-1.5 text-[11px] font-mono"
              title={src.available ? `${src.source}: ${src.raw_score.toFixed(1)}` : `${src.source}: MISSING`}
            >
              {src.available ? (
                <CheckCircle className="w-3.5 h-3.5 text-green-600" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-gray-400" />
              )}
              <span className={src.available ? "text-gray-600" : "text-gray-400"}>
                {src.source === "susceptibility" ? "SUSC" : src.source === "rsf_early_warning" ? "RSF" : "ENV"}
              </span>
            </div>
          ))}
        </div>

        {/* Right: Quality + Staleness + Conflicts + Time */}
        <div className="flex items-center gap-3 text-[11px] font-mono">
          {/* Data Quality */}
          <span className={`px-1.5 py-0.5 rounded border border-gray-300 ${qualityColor}`}>
            {fusionResult.data_quality.quality_tier}
          </span>

          {/* Stale Indicator */}
          {isTelemetryStale && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 border border-amber-500/20 font-medium text-gray-400 font-bold">
              STALE
            </span>
          )}

          {/* Conflicts */}
          {conflictCount > 0 && (
            <span className="flex items-center gap-1 text-amber-600" title={fusionResult.conflicts[0]?.description}>
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{conflictCount} CONFLICT{conflictCount > 1 ? "S" : ""}</span>
            </span>
          )}

          {/* Timestamp */}
          <span className="flex items-center gap-1 text-gray-500">
            <Clock className="w-3 h-3" />
            <span>{lastUpdated}</span>
          </span>
        </div>
      </div>
    </div>
  );
};
