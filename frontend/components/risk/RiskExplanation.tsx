"use client";

import React from "react";
import { AlertCircle, ShieldAlert, FileText, CheckCircle2 } from "lucide-react";
import { RiskExplanationRecord } from "../../lib/api";

export const RiskExplanation: React.FC<{ explanation: RiskExplanationRecord | null }> = ({
  explanation,
}) => {
  if (!explanation) {
    return (
      <div className="bg-white border border-gray-200 rounded p-4 text-xs font-mono text-gray-400">
        Loading physical risk explanation...
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded p-4 sm:p-5 space-y-4">
      <div className="border-b border-gray-200 pb-3">
        <h3 className="text-sm font-bold font-medium text-gray-400 text-gray-900 font-mono">
          Operational Assessment & Directives
        </h3>
        <p className="text-xs text-gray-500 mt-0.5">
          Deterministic evaluation narrative for emergency response commanders
        </p>
      </div>

      {/* Narrative Summary */}
      <div className="p-3 bg-gray-50 border border-gray-200 rounded">
        <span className="text-[10px] font-mono text-gray-500 font-medium text-gray-400 block">
          Assessment Narrative
        </span>
        <p className="text-xs text-gray-700 mt-1 leading-relaxed">
          {explanation.summary ||
            "Prototype risk assessment derived deterministically from spatial rainfall accumulation and terrain susceptibility models."}
        </p>
      </div>

      {/* Driver Narratives */}
      {explanation.driver_narratives && explanation.driver_narratives.length > 0 && (
        <div className="space-y-2">
          <span className="text-[10px] font-mono text-gray-500 font-medium text-gray-400 block">
            Factor Specific Findings
          </span>
          <div className="space-y-1.5">
            {explanation.driver_narratives.map((narrative, idx) => (
              <div
                key={idx}
                className="p-2.5 bg-gray-50 border border-gray-200 rounded flex items-start gap-2.5 text-xs text-gray-600"
              >
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>{narrative}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Operational Recommendation / SOP Directive */}
      <div className="p-3 bg-amber-500/10 border border-amber-200 rounded flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="text-xs font-bold font-mono text-amber-300 font-medium block">
            Operational SOP Directive
          </span>
          <p className="text-xs text-gray-700 mt-0.5 leading-relaxed">
            {explanation.operational_recommendation ||
              "Intensify real-time monitoring frequency and notify local district disaster management authorities."}
          </p>
        </div>
      </div>

      {/* Audit & Disclaimer */}
      <div className="text-[10px] font-mono text-gray-500 border-t border-gray-200 pt-3 flex flex-wrap items-center justify-between gap-2">
        <span>Model: {explanation.model_version || "v4.2.0-deterministic"}</span>
        <span>Disclaimer: Assessment index for early warning support, not civil engineering warranty</span>
      </div>
    </div>
  );
};
