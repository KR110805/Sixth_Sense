"use client";

import React from "react";

export default function SeasonalIntelligencePage() {
  const seasons = [
    { name: "Pre-Monsoon (Mar - May)", baseline: "Moderate", driver: "Convective Thundershowers & Soil Loosening", posture: "NOMINAL WATCH" },
    { name: "Southwest Monsoon (Jun - Sep)", baseline: "High to Critical", driver: "Continuous Orographic Saturation & Cloudbursts", posture: "PEAK DISASTER READINESS" },
    { name: "Post-Monsoon (Oct - Nov)", baseline: "Moderate", driver: "Residual Pore Pressure & Cyclonic Depressions", posture: "RECEDING WATCH" },
    { name: "Winter (Dec - Feb)", baseline: "Low to Moderate", driver: "Alpine Freeze-Thaw Spalling & Frost Creep", posture: "HIGH ALTITUDE CAUTION" },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">calendar_month</span>
            <h1 className="text-xl font-bold uppercase tracking-wide font-mono text-[#171A1F]">
              STATE SEASONAL INTELLIGENCE & CLIMATIC CYCLES
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1 font-sans">
            Climatological hazard baseline cycles across Maharashtra, historical monsoon thresholds, and seasonal readiness matrix.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-2.5 py-1 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E40AF] font-bold">
            IMD 4-SEASON CYCLE
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {seasons.map((s, idx) => (
          <div key={idx} className="p-4 rounded bg-white border border-[#D9DDE3] shadow-xs space-y-2 flex flex-col justify-between">
            <div>
              <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono block">{s.name}</span>
              <h3 className="text-sm font-bold text-[#171A1F] mt-1">{s.baseline}</h3>
              <p className="text-xs text-[#5F6670] font-sans mt-2 leading-relaxed">{s.driver}</p>
            </div>
            <div className="pt-2 border-t border-[#D9DDE3]">
              <span className="text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase bg-[#F5F6F8] text-[#1E40AF] border border-[#D9DDE3]">
                {s.posture}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
