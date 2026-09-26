"use client";

import React from "react";
import { useDashboard } from "../dashboard/DashboardContext";

export const DataCoverageStrip: React.FC = () => {
  const { isWsConnected, isTelemetryStale } = useDashboard();

  const streams = [
    {
      source: "IMD Maharashtra Observatories",
      status: "AUTHENTIC SYNCED",
      color: "text-[#16A34A]",
      coverage: "Santacruz, Pune, Kolhapur, Nagpur Radars Active",
    },
    {
      source: "WRD Hydrology & Dams",
      status: "AUTHENTIC SYNCED",
      color: "text-[#16A34A]",
      coverage: "Koyna, Jayakwadi, Khadakwasla, Ujjani Discharge Feeds",
    },
    {
      source: "Bhuvan CartoDEM 30m",
      status: "AUTHENTIC STATIC",
      color: "text-[#16A34A]",
      coverage: "Western Ghats Sahyadri Escarpment Morphometry Grid",
    },
    {
      source: "OSM Maharashtra GIS",
      status: "AUTHENTIC GIS",
      color: "text-[#16A34A]",
      coverage: "Mumbai-Pune Exp, Samruddhi Mahamarg, NH-48, NH-66 Geometry",
    },
    {
      source: "Sentinel-1 InSAR Deformation",
      status: "STANDBY",
      color: "text-[#5F6670]",
      coverage: "ESA Orbit Pass • Ghat Landslide Processing Pipeline Ready",
    },
    {
      source: "Highway Safety Patrol (HSP)",
      status: "STANDBY / VERIFIED",
      color: "text-[#2563EB]",
      coverage: "Active Maharashtra Field Reports & Traffic Corridors",
    },
  ];

  return (
    <div className="bg-white border-b border-[#D9DDE3] px-4 py-1.5 overflow-x-auto select-none font-mono text-[10px] text-[#5F6670]">
      <div className="flex items-center gap-4 min-w-[1000px]">
        <div className="flex items-center gap-1.5 text-[#1E40AF] font-bold shrink-0">
          <span className="material-symbols-outlined text-[13px]">verified_user</span>
          <span>DATA LINEAGE:</span>
        </div>
        <div className="flex items-center gap-4 divide-x divide-[#D9DDE3]">
          {streams.map((s, idx) => (
            <div key={idx} className="flex items-center gap-1.5 pl-3 first:pl-0 shrink-0">
              <span className="text-[#171A1F] font-semibold">{s.source}:</span>
              <span className={`font-bold ${s.color}`}>[{s.status}]</span>
              <span className="text-[#5F6670] hidden xl:inline" dangerouslySetInnerHTML={{ __html: s.coverage }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
