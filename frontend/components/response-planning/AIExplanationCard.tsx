"use client";

import React from "react";
import { WhatIfComparison } from "../../lib/responseSimulationData";

interface AIExplanationCardProps {
  explanation: string;
  whatIf?: WhatIfComparison;
  onSimulateBlockage?: () => void;
  isBlocked?: boolean;
}

export const AIExplanationCard: React.FC<AIExplanationCardProps> = ({
  explanation,
  whatIf,
  onSimulateBlockage,
  isBlocked,
}) => {
  return (
    <div className="space-y-3 font-sans text-xs text-[#171A1F]">
      {/* 1. Grounded AI Operational Reasoning Card */}
      <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] shadow-xs space-y-2">
        <div className="flex items-center justify-between pb-1 border-b border-[#BFDBFE]">
          <div className="flex items-center gap-1.5 text-[#1E40AF]">
            <span className="material-symbols-outlined text-[17px]">psychology</span>
            <span className="font-mono font-bold text-[11px] uppercase tracking-wide">
              GROUNDED AI OPERATIONAL REASONING
            </span>
          </div>
          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white text-[#1E40AF] border border-[#BFDBFE] font-bold">
            ZERO-HALLUCINATION
          </span>
        </div>

        <p className="text-[12px] text-[#1E40AF] leading-relaxed">
          {explanation}
        </p>

        <div className="pt-1.5 border-t border-[#BFDBFE]/60 flex items-center justify-between text-[10px] font-mono text-[#5F6670]">
          <span>Source: Deterministic Routing Engine</span>
          <span>Verified against SEOC Constraints</span>
        </div>
      </div>

      {/* 2. What-If Comparison Matrix (Baseline vs Scenario) */}
      {whatIf && (
        <div className="p-3 rounded-lg bg-white border border-[#D9DDE3] shadow-xs space-y-2">
          <div className="flex items-center justify-between pb-1 border-b border-[#D9DDE3]">
            <span className="font-mono font-bold text-[11px] text-[#171A1F] uppercase tracking-wide">
              WHAT-IF IMPACT ASSESSMENT (BASELINE VS SCENARIO)
            </span>
            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A] font-bold">
              DELTA ANALYSIS
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono text-center">
            <div className="p-2 rounded bg-[#F5F6F8] border border-[#E5E7EB]">
              <span className="text-[9px] text-[#5F6670] uppercase block">ETA IMPACT</span>
              <strong className={`text-sm ${whatIf.delta_eta > 0 ? "text-[#DC2626]" : "text-[#16A34A]"}`}>
                {whatIf.delta_eta >= 0 ? `+${whatIf.delta_eta}` : whatIf.delta_eta} min
              </strong>
              <span className="text-[9px] text-[#5F6670] block mt-0.5">
                {whatIf.baseline_eta}m → {whatIf.scenario_eta}m
              </span>
            </div>

            <div className="p-2 rounded bg-[#F5F6F8] border border-[#E5E7EB]">
              <span className="text-[9px] text-[#5F6670] uppercase block">DISTANCE DELTA</span>
              <strong className={`text-sm ${whatIf.delta_distance > 0 ? "text-[#EA580C]" : "text-[#16A34A]"}`}>
                {whatIf.delta_distance >= 0 ? `+${whatIf.delta_distance}` : whatIf.delta_distance} km
              </strong>
              <span className="text-[9px] text-[#5F6670] block mt-0.5">
                {whatIf.baseline_distance}k → {whatIf.scenario_distance}k
              </span>
            </div>

            <div className="p-2 rounded bg-[#F5F6F8] border border-[#E5E7EB]">
              <span className="text-[9px] text-[#5F6670] uppercase block">ROUTE RISK DELTA</span>
              <strong className={`text-sm ${whatIf.delta_risk > 0 ? "text-[#DC2626]" : "text-[#16A34A]"}`}>
                {whatIf.delta_risk >= 0 ? `+${whatIf.delta_risk}` : whatIf.delta_risk} pts
              </strong>
              <span className="text-[9px] text-[#5F6670] block mt-0.5">
                {whatIf.baseline_risk} → {whatIf.scenario_risk}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-[#5F6670] italic">
            {whatIf.summary}
          </p>
        </div>
      )}

      {/* 3. Interactive Route Blockage Trigger */}
      {onSimulateBlockage && (
        <div className="p-3 rounded-lg bg-white border border-[#D9DDE3] space-y-2">
          <span className="font-mono font-bold text-[10px] text-[#5F6670] uppercase tracking-wider block">
            ROUTE INTEGRITY STRESS-TESTING
          </span>
          <button
            onClick={onSimulateBlockage}
            className={`w-full py-2 px-3 rounded font-mono font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors shadow-2xs ${
              isBlocked
                ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                : "bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {isBlocked ? "check_circle" : "block"}
            </span>
            <span>{isBlocked ? "PRIMARY ROUTE IS BLOCKED (RE-ROUTE ACTIVE)" : "SIMULATE PRIMARY ROUTE FAILURE"}</span>
          </button>
          <span className="text-[10px] text-[#5F6670] block text-center">
            Simulates instantaneous corridor disruption, verifying immediate alternate promotion and team re-routing.
          </span>
        </div>
      )}
    </div>
  );
};
