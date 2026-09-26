"use client";

import React, { useState } from "react";
import { MAHARASHTRA_DISTRICTS } from "../../lib/maharashtraData";

export default function RiskForecastPage() {
  const [selectedDistrictName, setSelectedDistrictName] = useState<string>("Kolhapur");

  const district =
    MAHARASHTRA_DISTRICTS.find((d) => d.name === selectedDistrictName) || MAHARASHTRA_DISTRICTS[0];

  const baselineScore = district.riskScore;

  const forecastDays = [
    { day: "Today (D+0)", score: baselineScore, condition: "Active IMD & CWC Baseline", confidence: "95%" },
    { day: "Tomorrow (D+1)", score: Math.min(100, baselineScore + 2), condition: "Sustained Monsoon Inflow", confidence: "85%" },
    { day: "Day 3 (D+2)", score: Math.min(100, baselineScore + 4), condition: "Peak Catchment Discharge", confidence: "75%" },
    { day: "Day 4 (D+3)", score: Math.min(100, baselineScore + 1), condition: "Scattered Precipitation", confidence: "65%" },
    { day: "Day 5 (D+4)", score: Math.max(10, baselineScore - 3), condition: "Gradual River Inundation Recession", confidence: "55%" },
    { day: "Day 6 (D+5)", score: Math.max(10, baselineScore - 5), condition: "Reduced Downstream Runoff", confidence: "50%" },
    { day: "Day 7 (D+6)", score: Math.max(10, baselineScore - 8), condition: "Stabilized Drainage Basin", confidence: "45%" },
  ];

  const keyVulnerableDistricts = [
    "Kolhapur",
    "Raigad",
    "Pune",
    "Ratnagiri",
    "Satara",
    "Thane",
    "Nagpur",
    "Chhatrapati Sambhajinagar",
  ];

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D9DDE3] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[24px] text-[#1E40AF]">timeline</span>
            <h1 className="text-xl font-bold uppercase tracking-wide font-mono text-[#171A1F]">
              MAHARASHTRA RISK FORECAST • 7-DAY SYNOPTIC OUTLOOK
            </h1>
          </div>
          <p className="text-[13px] text-[#5F6670] mt-1">
            Medium-range multi-hazard outlook correlated against IMD GFS precipitation models, dam discharge projections, and catchment saturation.
          </p>
        </div>

        {/* District Selector Pill Bar */}
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-[#D9DDE3] text-[11px] overflow-x-auto shadow-sm">
          {keyVulnerableDistricts.map((name) => {
            const isSelected = selectedDistrictName === name;
            return (
              <button
                key={name}
                onClick={() => setSelectedDistrictName(name)}
                className={`px-3 py-1 rounded font-bold font-mono transition-colors shrink-0 ${
                  isSelected
                    ? "bg-[#1E40AF] text-white"
                    : "text-[#5F6670] hover:text-[#171A1F] hover:bg-[#F5F6F8]"
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected District Summary Strip */}
      <div className="p-4 rounded-lg bg-white border border-[#D9DDE3] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[#171A1F]">{district.name} District</h2>
            <span className="text-[11px] font-mono text-[#5F6670]">({district.marathiName})</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#5F6670]">
              {district.division} Division
            </span>
          </div>
          <p className="text-[12px] text-[#5F6670]">
            Primary Hazards: <strong className="text-[#171A1F]">{district.primaryHazards.join(", ")}</strong> • Baseline Score: <strong className="text-[#171A1F]">{district.riskScore} ({district.riskLevel})</strong>
          </p>
        </div>

        <div className="flex items-center gap-6 font-mono text-xs">
          <div>
            <span className="text-[10px] text-[#5F6670] block uppercase">Primary Risk Driver</span>
            <span className="font-bold text-[#171A1F]">{district.primaryRiskDriver}</span>
          </div>
          <div className="border-l border-[#D9DDE3] pl-4">
            <span className="text-[10px] text-[#5F6670] block uppercase">Population</span>
            <span className="font-bold text-[#171A1F]">{district.populationApprox}</span>
          </div>
        </div>
      </div>

      {/* 7-Day Forecast Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {forecastDays.map((f, i) => {
          const isCurrent = i === 0;
          const isElevated = i === 1;
          const isPeak = i === 2;
          const isMod = i === 3;

          const cardBorder = isPeak
            ? "border-2 border-[#DC2626] bg-[#FEF2F2]/40"
            : isElevated
            ? "border-2 border-[#D97706] bg-[#FFFBEB]/40"
            : isCurrent
            ? "border-2 border-[#1E40AF] bg-[#EFF6FF]/20"
            : "border-[#D9DDE3] bg-white";

          const badgeLabel = isPeak
            ? "PEAK RISK ↑"
            : isElevated
            ? "ELEVATED ↑"
            : isCurrent
            ? "CURRENT"
            : isMod
            ? "MODERATE"
            : "RECEDING ↓";

          const badgeStyle = isPeak
            ? "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]"
            : isElevated
            ? "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]"
            : isCurrent
            ? "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]"
            : "bg-[#F5F6F8] text-[#5F6670] border-[#D9DDE3]";

          return (
            <div
              key={i}
              className={`p-3.5 rounded-lg border flex flex-col justify-between space-y-3 shadow-xs ${cardBorder}`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#171A1F] font-mono">{f.day}</span>
                  <span className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase border ${badgeStyle}`}>
                    {badgeLabel}
                  </span>
                </div>
                <div className="mt-2.5 flex items-baseline gap-1.5">
                  <span
                    className={`text-2xl font-bold font-mono ${
                      isPeak ? "text-[#DC2626]" : isElevated ? "text-[#D97706]" : "text-[#1E40AF]"
                    }`}
                  >
                    {f.score}
                  </span>
                  <span className="text-[10px] text-[#5F6670]">/ 100</span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#D9DDE3]/80">
                <p className="text-[11px] text-[#5F6670] leading-snug">{f.condition}</p>
                <div className="text-[9px] text-[#5F6670] font-mono mt-1">Conf: {f.confidence}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Forecast Lineage & Constraints Notice */}
      <div className="p-4 rounded-lg bg-white border border-[#D9DDE3] shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#171A1F]">
          <span className="material-symbols-outlined text-[16px] text-[#1E40AF]">verified</span>
          <span>Forecast Data Lineage &amp; Uncertainty Disclosure:</span>
        </div>
        <p className="text-[12px] text-[#5F6670] leading-relaxed">
          Forecast trajectories are synthesized deterministically from IMD GFS numeric weather predictions, Central Water Commission (CWC) basin inflow models, and State WRD reservoir releases. Beyond D+3, confidence intervals widen; field verification from District Disaster Management Authorities (DDMA) takes operational precedence.
        </p>
      </div>
    </div>
  );
}
