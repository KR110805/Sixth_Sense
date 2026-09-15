"use client";

import React from "react";
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Database,
  Activity,
  Layers,
  ArrowUpRight,
  TrendingUp,
  FileText,
  Clock,
} from "lucide-react";
import { FusionResponse, EvidenceContribution } from "../../lib/api";

interface FusionBreakdownProps {
  fusion: FusionResponse | null;
  loading?: boolean;
}

const getSeverityStyle = (level?: string) => {
  switch (level) {
    case "CRITICAL":
      return {
        badge: "bg-red-50 text-red-600 border-red-200 font-bold",
        text: "text-red-600",
        bar: "bg-red-500",
      };
    case "HIGH":
      return {
        badge: "bg-amber-50 text-amber-600 border-amber-200 font-semibold",
        text: "text-amber-600",
        bar: "bg-amber-500",
      };
    case "MODERATE":
      return {
        badge: "bg-yellow-50 text-yellow-600 border-yellow-200",
        text: "text-yellow-600",
        bar: "bg-yellow-500",
      };
    case "LOW":
    default:
      return {
        badge: "bg-green-500/15 text-green-600 border-green-200",
        text: "text-green-600",
        bar: "bg-green-500",
      };
  }
};

const getQualityStyle = (tier?: string) => {
  switch (tier) {
    case "FULL":
      return "text-green-600 border-emerald-500/30 bg-green-50";
    case "DEGRADED":
      return "text-yellow-600 border-yellow-500/30 bg-yellow-500/10";
    case "MINIMAL":
      return "text-red-600 border-red-500/30 bg-red-500/10";
    default:
      return "text-gray-500 border-gray-300 bg-gray-100";
  }
};

export const FusionBreakdown: React.FC<FusionBreakdownProps> = ({ fusion, loading }) => {
  if (loading && !fusion) {
    return (
      <div className="bg-white border border-gray-200 rounded p-5 animate-pulse space-y-4">
        <div className="h-6 w-64 bg-gray-100 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="h-28 bg-gray-100 rounded" />
          <div className="h-28 bg-gray-100 rounded" />
          <div className="h-28 bg-gray-100 rounded" />
        </div>
      </div>
    );
  }

  if (!fusion) {
    return (
      <div className="bg-white border border-gray-200 rounded p-5">
        <div className="flex items-center gap-2 text-gray-500 font-mono text-xs">
          <XCircle className="w-4 h-4 text-gray-400" />
          <span>Multi-source risk fusion data is currently unavailable.</span>
        </div>
      </div>
    );
  }

  const severity = getSeverityStyle(fusion.risk_level);
  const qualityBadge = getQualityStyle(fusion.data_quality.quality_tier);
  const sortedDrivers = [...fusion.evidence_contributions]
    .filter((e) => e.available)
    .sort((a, b) => b.weighted_contribution - a.weighted_contribution);

  const getSourceIcon = (src: string) => {
    switch (src) {
      case "susceptibility":
        return <Layers className="w-4 h-4 text-accent" />;
      case "rsf_early_warning":
        return <TrendingUp className="w-4 h-4 text-amber-600" />;
      case "environmental":
        return <Activity className="w-4 h-4 text-green-600" />;
      default:
        return <Database className="w-4 h-4 text-gray-500" />;
    }
  };

  const getSourceLabel = (src: string) => {
    switch (src) {
      case "susceptibility":
        return "Static Susceptibility ML";
      case "rsf_early_warning":
        return "RSF Early-Warning ML";
      case "environmental":
        return "Live Environmental Signals";
      default:
        return src;
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded p-4 sm:p-5 space-y-5">
      {/* Header: Title + Fused Score & Quality */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-200 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className={`w-4 h-4 ${severity.text}`} />
            <h3 className="text-xs font-bold font-medium text-gray-400 text-gray-900 font-mono">
              Multi-Source Risk Fusion Engine (Phase 4.5)
            </h3>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono border uppercase ${qualityBadge}`}>
              {fusion.data_quality.quality_tier} QUALITY
            </span>
          </div>
          <p className="text-xs text-gray-500 font-mono mt-0.5">
            Synchronous synthesis of static geological hazard, dynamic RSF pre-failure ML, and real-time telemetry
          </p>
        </div>

        {/* Fused Risk Metric */}
        <div className="flex items-center gap-3 bg-gray-50/80 px-3.5 py-2 rounded border border-gray-200 font-mono">
          <div className="text-right">
            <span className="text-[10px] text-gray-400 uppercase block tracking-wider">Fused Score</span>
            <div className="flex items-baseline gap-1">
              <span className={`text-2xl font-bold ${severity.text}`}>
                {fusion.risk_score.toFixed(1)}
              </span>
              <span className="text-xs text-gray-400">/ 100</span>
            </div>
          </div>
          <span className={`px-2 py-1 rounded text-xs font-bold font-medium text-gray-400 border ${severity.badge}`}>
            {fusion.risk_level}
          </span>
        </div>
      </div>

      {/* 3 Evidence Sources Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {fusion.evidence_contributions.map((src) => {
          const isAvail = src.available;
          return (
            <div
              key={src.source}
              className={`p-3.5 rounded border transition-colors ${
                isAvail
                  ? "bg-gray-50 border-gray-200 hover:border-gray-300"
                  : "bg-gray-50/30 border-gray-100 opacity-60"
              }`}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {getSourceIcon(src.source)}
                  <span className="text-xs font-bold font-mono text-gray-700">
                    {getSourceLabel(src.source)}
                  </span>
                </div>
                {isAvail ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-gray-400" />
                )}
              </div>

              {/* Card Metrics */}
              {isAvail ? (
                <div className="space-y-2 mt-2 font-mono text-xs">
                  <div className="flex justify-between items-baseline">
                    <span className="text-gray-500 text-[11px]">Raw Signal:</span>
                    <span className="text-gray-900 font-bold">{src.raw_score.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-gray-500 text-[11px]">Nominal Weight:</span>
                    <span className="text-gray-600">{(src.weight * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-gray-500 text-[11px]">Active Dynamic Weight:</span>
                    <span className="text-accent font-semibold">{(src.active_weight * 100).toFixed(1)}%</span>
                  </div>
                  <div className="pt-2 border-t border-gray-200 flex justify-between items-baseline">
                    <span className="text-gray-500 text-[11px]">Contribution:</span>
                    <span className="text-amber-600 font-bold">+{src.weighted_contribution.toFixed(1)} pts</span>
                  </div>
                  {src.provenance && (
                    <div className="text-[10px] text-gray-400 truncate pt-1" title={src.provenance}>
                      Src: {src.provenance}
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-4 text-center font-mono text-xs text-gray-400">
                  <span>Source Unavailable</span>
                  <div className="text-[10px] text-gray-400 mt-1">Weights automatically redistributed</div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Contribution Breakdown Bar & Top Drivers */}
      <div className="bg-gray-50 rounded border border-gray-200 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-bold font-medium text-gray-400 text-gray-600">
            Signal Contribution Composition
          </span>
          <span className="text-[11px] font-mono text-gray-400">
            Total Fused: {fusion.risk_score.toFixed(1)} pts
          </span>
        </div>

        {/* Stacked bar */}
        <div className="h-3 w-full bg-white rounded overflow-hidden flex">
          {sortedDrivers.map((d) => {
            const pct = fusion.risk_score > 0 ? (d.weighted_contribution / fusion.risk_score) * 100 : 0;
            const barColor =
              d.source === "susceptibility"
                ? "bg-cyan-500"
                : d.source === "rsf_early_warning"
                ? "bg-amber-500"
                : "bg-green-500";
            return (
              <div
                key={d.source}
                style={{ width: `${pct}%` }}
                className={`${barColor} transition-all duration-300 relative group`}
                title={`${getSourceLabel(d.source)}: ${d.weighted_contribution.toFixed(1)} pts (${pct.toFixed(0)}%)`}
              />
            );
          })}
        </div>

        {/* Driver chips */}
        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono">
          {sortedDrivers.map((d) => {
            const dotColor =
              d.source === "susceptibility"
                ? "bg-cyan-400"
                : d.source === "rsf_early_warning"
                ? "bg-amber-400"
                : "bg-emerald-400";
            return (
              <div key={d.source} className="flex items-center gap-1.5 text-gray-600">
                <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                <span>{getSourceLabel(d.source)}</span>
                <span className="text-gray-500 font-bold">({d.weighted_contribution.toFixed(1)} pts)</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Conflict Flags Alert (if any) */}
      {fusion.conflicts && fusion.conflicts.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-200 rounded p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-amber-600 font-mono text-xs font-bold">
            <AlertTriangle className="w-4 h-4" />
            <span>CROSS-SOURCE CONFLICT DETECTED ({fusion.conflicts.length})</span>
          </div>
          <div className="space-y-1.5">
            {fusion.conflicts.map((c, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-mono bg-gray-50 p-2 rounded border border-amber-500/20 gap-2"
              >
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-300 uppercase">
                    {c.severity}
                  </span>
                  <span className="text-gray-600">{c.description}</span>
                </div>
                <span className="text-gray-400 text-[10px] shrink-0">Pair: {c.pair}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Operational Recommendation & Explanation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Recommendation */}
        <div className="bg-gray-50 rounded border border-gray-200 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold font-medium text-gray-400 text-gray-700">
            <ShieldAlert className="w-4 h-4 text-accent" />
            <span>Operational Directive</span>
          </div>
          <p className="text-xs font-mono text-gray-600 leading-relaxed">
            {fusion.operational_recommendation}
          </p>
        </div>

        {/* Explanation */}
        <div className="bg-gray-50 rounded border border-gray-200 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold font-medium text-gray-400 text-gray-700">
            <FileText className="w-4 h-4 text-gray-500" />
            <span>Multi-Source Synthesis</span>
          </div>
          <p className="text-xs font-mono text-gray-500 leading-relaxed">
            {fusion.explanation}
          </p>
        </div>
      </div>
    </div>
  );
};
