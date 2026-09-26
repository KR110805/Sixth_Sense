"use client";

import React, { useState } from "react";
import { MAHARASHTRA_DISTRICTS } from "../../lib/maharashtraData";

export default function RiskTrendsPage() {
  const [selectedDistrictName, setSelectedDistrictName] = useState<string>("Raigad");

  const district =
    MAHARASHTRA_DISTRICTS.find((d) => d.name === selectedDistrictName) || MAHARASHTRA_DISTRICTS[0];

  const weeklyTrendData = [
    { period: "6 Days Ago", score: Math.max(10, district.riskScore - 12), rainfall: 22.4, status: "Normal" },
    { period: "5 Days Ago", score: Math.max(10, district.riskScore - 10), rainfall: 34.0, status: "Normal" },
    { period: "4 Days Ago", score: Math.max(10, district.riskScore - 6), rainfall: 48.5, status: "Advisory" },
    { period: "3 Days Ago", score: Math.max(10, district.riskScore - 3), rainfall: 62.0, status: "Advisory" },
    { period: "2 Days Ago", score: district.riskScore, rainfall: 84.5, status: district.riskLevel },
    { period: "Yesterday", score: district.riskScore, rainfall: 78.0, status: district.riskLevel },
    { period: "Today (Current)", score: district.riskScore, rainfall: 88.2, status: district.riskLevel },
  ];

  const keyVulnerableDistricts = [
    "Raigad",
    "Kolhapur",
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
            <span className="material-symbols-outlined text-[24px] text-[#1E40AF]">trending_up</span>
            <h1 className="text-xl font-bold uppercase tracking-wide font-mono text-[#171A1F]">
              MAHARASHTRA RISK TRENDS • TEMPORAL TRANSITION
            </h1>
          </div>
          <p className="text-[13px] text-[#5F6670] mt-1">
            7-day authoritative multi-hazard shift analysis, antecedent rainfall saturation accumulation, and district posture progression.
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

      {/* Observation Box */}
      <div className="bg-white border border-[#D9DDE3] rounded-lg p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-[#171A1F]">{district.name} ({district.marathiName})</span>
            <span className="text-[11px] font-mono text-[#5F6670]">• {district.division} Division</span>
          </div>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#5F6670]">
            Primary Hazards: {district.primaryHazards.join(", ")}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weeklyTrendData.map((d, i) => (
            <div key={i} className="p-3.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-2">
              <span className="text-[11px] text-[#5F6670] font-mono font-bold block">{d.period}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-bold font-mono text-[#171A1F]">{d.score}</span>
                <span className="text-[10px] text-[#5F6670]">/ 100</span>
              </div>
              <div className="pt-2 border-t border-[#D9DDE3] space-y-1 text-[11px]">
                <div className="flex justify-between text-[#5F6670]">
                  <span>24h Rain:</span>
                  <span className="font-mono font-bold text-[#171A1F]">{d.rainfall}mm</span>
                </div>
                <div className="flex justify-between text-[#5F6670]">
                  <span>Status:</span>
                  <span className="font-bold text-[#1E40AF]">{d.status}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Forensic Trend Summary */}
      <div className="p-4 rounded-lg bg-white border border-[#D9DDE3] shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#171A1F]">
          <span className="material-symbols-outlined text-[16px] text-[#1E40AF]">query_stats</span>
          <span>Operational Trend Assessment:</span>
        </div>
        <p className="text-[12px] text-[#5F6670] leading-relaxed">
          Cumulative 7-day precipitation in {district.name} indicates progressive catchment saturation. Ground soil shear parameters along critical road corridors ({district.majorCorridor}) remain within observed tolerance limits, with ongoing Highway Safety Patrol vigilance.
        </p>
      </div>
    </div>
  );
}
