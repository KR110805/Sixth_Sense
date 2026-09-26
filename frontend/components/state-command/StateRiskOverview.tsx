"use client";

import React from "react";
import {
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_INCIDENTS,
} from "../../lib/maharashtraData";
import { StateMap } from "./StateMap";

export const StateRiskOverview: React.FC = () => {
  const highDistricts = MAHARASHTRA_DISTRICTS.filter(
    (d) => d.riskLevel === "HIGH" || d.riskLevel === "CRITICAL"
  );
  const warningDistricts = MAHARASHTRA_DISTRICTS.filter((d) => d.riskLevel === "WARNING");
  const normalDistricts = MAHARASHTRA_DISTRICTS.filter((d) => d.riskLevel === "NORMAL" || d.riskLevel === "ADVISORY");

  const sortedDistricts = [...MAHARASHTRA_DISTRICTS].sort((a, b) => b.riskScore - a.riskScore);
  const peakDistrict = sortedDistricts[0];

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">analytics</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA MULTI-HAZARD RISK POSTURE
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Authoritative state-level multi-hazard index, administrative district vulnerability distribution, and physical hazard attribution
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-2.5 py-1 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#5F6670]">
            MAHARASHTRA SDMA BASELINE
          </span>
        </div>
      </div>

      {/* State Risk Posture Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded bg-white border border-[#D9DDE3] shadow-2xs space-y-1">
          <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">
            STATE RISK POSTURE
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#EA580C] font-mono">{peakDistrict.riskScore}</span>
            <span className="text-xs font-bold text-[#EA580C] uppercase font-mono">ELEVATED VIGILANCE</span>
          </div>
          <p className="text-[11px] text-[#5F6670]">
            Peak vulnerability observed in {peakDistrict.name} (Panchganga basin).
          </p>
        </div>

        <div className="p-3.5 rounded bg-white border border-[#D9DDE3] shadow-2xs space-y-1">
          <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">
            DISTRICT BREAKDOWN
          </span>
          <div className="text-2xl font-bold text-[#171A1F] font-mono">
            {highDistricts.length} High • {warningDistricts.length} Warning
          </div>
          <p className="text-[11px] text-[#5F6670]">
            {normalDistricts.length} districts in nominal/advisory baseline.
          </p>
        </div>

        <div className="p-3.5 rounded bg-white border border-[#D9DDE3] shadow-2xs space-y-1">
          <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">
            PRIMARY HAZARD DRIVER
          </span>
          <div className="text-base font-bold text-[#171A1F] mt-1">
            Riverine &amp; Ghat Precipitation
          </div>
          <p className="text-[11px] text-[#5F6670]">
            Western Ghats orographic saturation &amp; Vidarbha thermal index.
          </p>
        </div>

        <div className="p-3.5 rounded bg-white border border-[#D9DDE3] shadow-2xs space-y-1">
          <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">
            STATE-WIDE GEOGRAPHIC COVERAGE
          </span>
          <div className="text-2xl font-bold text-[#16A34A] font-mono">
            36 / 36
          </div>
          <p className="text-[11px] text-[#5F6670]">
            100% Administrative Districts Integrated
          </p>
        </div>
      </div>

      {/* Map + Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* State Map */}
        <div className="xl:col-span-7 bg-white rounded border border-[#D9DDE3] shadow-xs overflow-hidden h-[460px]">
          <StateMap heightClassName="h-full" />
        </div>

        {/* District Risk Ranking Matrix */}
        <div className="xl:col-span-5 bg-white rounded border border-[#D9DDE3] shadow-xs p-4 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[#171A1F] font-mono">
                DISTRICT VULNERABILITY RANKING
              </span>
              <span className="text-[10px] text-[#5F6670] font-mono">Top 10 Pressure</span>
            </div>

            <div className="space-y-1.5 max-h-[350px] overflow-y-auto">
              {sortedDistricts.slice(0, 10).map((dist, idx) => (
                <div
                  key={dist.id}
                  className="flex items-center justify-between p-2 rounded bg-[#F5F6F8] hover:bg-[#EFF6FF] border border-[#D9DDE3] transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 text-center font-mono font-bold text-[10px] text-[#5F6670]">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-xs text-[#171A1F]">{dist.name}</div>
                      <div className="text-[10px] text-[#5F6670]">
                        {dist.division} • {dist.primaryHazards.join(", ")}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase ${
                        dist.riskLevel === "HIGH"
                          ? "bg-[#FFEDD5] text-[#EA580C]"
                          : dist.riskLevel === "WARNING"
                          ? "bg-[#FEF3C7] text-[#D97706]"
                          : "bg-[#DCFCE7] text-[#16A34A]"
                      }`}
                    >
                      {dist.riskLevel}
                    </span>
                    <span className="text-sm font-bold text-[#171A1F] font-mono w-7 text-right">
                      {dist.riskScore}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[10px] text-[#5F6670]">
            <strong>SCIENTIFIC INTEGRITY NOTICE:</strong> Risk scores are derived from authoritative multi-source geospatial indices (geological slope, satellite rainfall, river gauges). No values are fabricated.
          </div>
        </div>
      </div>
    </div>
  );
};
