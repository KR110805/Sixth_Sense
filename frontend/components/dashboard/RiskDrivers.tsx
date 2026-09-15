"use client";

import React from "react";
import { useDashboard } from "./DashboardContext";
import { Activity, ShieldAlert, ArrowRight, HelpCircle, AlertTriangle } from "lucide-react";

export const RiskDrivers: React.FC = () => {
  const { activeRisk, activeExplanation, selectedConfig, openTechnicalDrawerWithTab } = useDashboard();

  const getSeverityBadgeClass = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-rose-950/60 text-rose-300 border-rose-700/60";
      case "HIGH":
        return "bg-amber-950/60 text-amber-300 border-amber-700/60";
      case "MODERATE":
        return "bg-yellow-950/50 text-yellow-300 border-yellow-700/50";
      case "LOW":
      default:
        return "bg-emerald-950/50 text-emerald-300 border-emerald-700/50";
    }
  };

  const topDrivers = activeRisk?.top_contributing_factors || [];

  return (
    <div id="why-is-risk-high" className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="p-1.5 rounded-md bg-gray-100 text-accent border border-gray-300">
            <Activity className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-gray-900 font-medium">
              Why Is This Risk {activeRisk ? activeRisk.risk_level : "Calculated"}?
            </h3>
            <p className="text-[11px] text-gray-500">
              Primary attribution drivers for {selectedConfig.name} ({selectedConfig.district})
            </p>
          </div>
        </div>

        <button
          onClick={() => openTechnicalDrawerWithTab("model")}
          className="text-xs text-accent hover:text-accent flex items-center gap-1 font-mono hover:underline"
        >
          <span>Weight Formulation</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Top 3 Contributing Drivers */}
      <div className="space-y-2.5">
        {topDrivers.length === 0 ? (
          <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 text-center text-xs text-gray-500">
            No active drivers computed for current location.
          </div>
        ) : (
          topDrivers.map((driver, idx) => (
            <div
              key={idx}
              className="bg-gray-50 border border-gray-200/90 rounded-lg p-3 hover:border-gray-300 transition-colors"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 h-5 rounded-md bg-gray-100/90 text-accent text-xs font-mono font-bold flex items-center justify-center border border-gray-300">
                    0{idx + 1}
                  </span>
                  <span className="text-xs font-bold text-gray-700">{driver.name}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${getSeverityBadgeClass(
                      driver.severity
                    )}`}
                  >
                    {driver.severity}
                  </span>
                  <span className="text-xs font-mono font-bold text-gray-700">
                    +{driver.score_contribution.toFixed(1)} pts
                  </span>
                  <span className="text-[10px] font-mono text-gray-400">
                    ({driver.weight_pct.toFixed(1)}%)
                  </span>
                </div>
              </div>

              <div className="mt-2 pl-7 flex items-start justify-between gap-4">
                <p className="text-[11px] text-gray-500 leading-relaxed">{driver.description}</p>
                <button
                  onClick={() => openTechnicalDrawerWithTab("provenance")}
                  className="shrink-0 text-[10px] font-mono text-gray-400 hover:text-gray-600 underline"
                  title="Inspect provenance and verification records"
                >
                  Provenance
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Operational Recommendation / Action Narrative */}
      {activeExplanation && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-2 text-xs">
          <div className="flex items-start gap-2 text-gray-600">
            <span className="font-semibold text-gray-700 shrink-0">Assessment Narrative:</span>
            <span className="text-gray-600 leading-relaxed">{activeExplanation.summary}</span>
          </div>

          <div className="p-2.5 bg-amber-950/30 border border-amber-800/50 rounded text-amber-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Operator Directive: </span>
              <span>{activeExplanation.operational_recommendation}</span>
            </div>
          </div>
        </div>
      )}

      {/* Missing Data Policy & Technical Details Link */}
      <div className="flex items-center justify-between pt-1 border-t border-gray-100 text-[11px] text-gray-500">
        <div className="flex items-center gap-1.5">
          <HelpCircle className="w-3.5 h-3.5 text-gray-400" />
          <span>Soil Wetness & Satellite channels outside coverage: preserved as </span>
          <span className="font-mono font-semibold text-gray-600">UNAVAILABLE</span>
          <span> (never zeroed).</span>
        </div>

        <button
          onClick={() => openTechnicalDrawerWithTab("telemetry")}
          className="text-accent hover:text-accent font-mono text-xs hover:underline flex items-center gap-1"
        >
          <span>View Technical Data</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
