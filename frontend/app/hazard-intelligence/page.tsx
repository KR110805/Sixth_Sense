"use client";

import React, { useState } from "react";
import { StateMap } from "../../components/state-command/StateMap";
import { MAHARASHTRA_DISTRICTS } from "../../lib/maharashtraData";

const MAHARASHTRA_HAZARD_DOMAINS = [
  {
    type: "River Basin Flood",
    icon: "flood",
    color: "text-[#2563EB]",
    count: 6,
    districts: ["Kolhapur", "Sangli", "Raigad", "Ratnagiri"],
    details: "Panchganga, Krishna, and Vashishti River basins active monitoring.",
  },
  {
    type: "Landslide & Ghat Slip",
    icon: "landscape",
    color: "text-[#B45309]",
    count: 4,
    districts: ["Pune", "Raigad", "Satara", "Thane"],
    details: "Western Ghats Sahyadri cuttings (Varandha, Kasara, Bhor Ghat).",
  },
  {
    type: "Coastal Cyclone & Surge",
    icon: "cyclone",
    color: "text-[#0891B2]",
    count: 2,
    districts: ["Ratnagiri", "Sindhudurg", "Mumbai City", "Palghar"],
    details: "Konkan coastal Arabian Sea low-pressure monitoring.",
  },
  {
    type: "Extreme Thermal / Heatwave",
    icon: "thermostat",
    color: "text-[#EA580C]",
    count: 5,
    districts: ["Nagpur", "Chandrapur", "Wardha", "Yavatmal"],
    details: "Vidarbha regional daytime surface heat index (>43°C).",
  },
  {
    type: "Agricultural Drought",
    icon: "water_loss",
    color: "text-[#D97706]",
    count: 7,
    districts: ["Chhatrapati Sambhajinagar", "Jalna", "Beed", "Dharashiv"],
    details: "Marathwada rain-shadow soil moisture deficit & reservoir storage.",
  },
  {
    type: "Seismic Vulnerability",
    icon: "earthquake",
    color: "text-[#7C3AED]",
    count: 3,
    districts: ["Latur", "Satara", "Kolhapur"],
    details: "Koyna-Warna & Killari seismological monitoring arrays.",
  },
];

export default function HazardIntelligencePage() {
  const [selectedHazard, setSelectedHazard] = useState<string>("River Basin Flood");

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D9DDE3] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[24px] text-[#B45309]">warning</span>
            <h1 className="text-xl font-bold uppercase tracking-wide font-mono text-[#171A1F]">
              MAHARASHTRA MULTI-HAZARD INTELLIGENCE • STATE SITUATION
            </h1>
          </div>
          <p className="text-[13px] text-[#5F6670] mt-1">
            Statewide multi-hazard surveillance across 36 districts: river basin inundation, Western Ghats slope stability, coastal cyclone watch, and thermal stress.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-white border border-[#D9DDE3] text-[#5F6670] shadow-sm">
            Jurisdiction: Maharashtra State
          </span>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Real Maharashtra GIS Map */}
        <div className="lg:col-span-7 h-[580px] bg-white border border-[#D9DDE3] rounded-lg overflow-hidden shadow-sm">
          <StateMap heightClassName="h-full" />
        </div>

        {/* Hazard Domain Matrix */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#D9DDE3] rounded-lg p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5F6670] font-mono">
                ACTIVE HAZARD DOMAINS
              </span>
              <span className="text-[11px] text-[#16A34A] font-bold font-mono">6 VECTORS MONITORED</span>
            </div>

            <div className="space-y-2.5">
              {MAHARASHTRA_HAZARD_DOMAINS.map((h) => {
                const isSelected = selectedHazard === h.type;
                return (
                  <button
                    key={h.type}
                    onClick={() => setSelectedHazard(h.type)}
                    className={`w-full p-3 rounded-lg border text-left transition-all ${
                      isSelected
                        ? "bg-[#EFF6FF] border-[#1E40AF] shadow-sm"
                        : "bg-[#F5F6F8] border-[#D9DDE3] hover:bg-white hover:border-[#CBD0D8]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`material-symbols-outlined text-[18px] ${h.color}`}>
                          {h.icon}
                        </span>
                        <span className="font-bold text-xs text-[#171A1F]">{h.type}</span>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-[#D9DDE3] text-[#5F6670]">
                        {h.count} Districts Impacted
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5F6670] mt-1.5 leading-snug">{h.details}</p>
                    <div className="flex items-center gap-1.5 mt-2 text-[10px] font-mono text-[#5F6670]">
                      <span className="font-bold text-[#171A1F]">Key Districts:</span>
                      <span>{h.districts.join(", ")}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Operational Protocol Note */}
          <div className="p-4 rounded-lg bg-white border border-[#D9DDE3] shadow-sm space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#171A1F]">
              <span className="material-symbols-outlined text-[16px] text-[#1E40AF]">policy</span>
              <span>State Emergency Operations Center (SEOC) Directive:</span>
            </div>
            <p className="text-[12px] text-[#5F6670] leading-relaxed">
              District collectors and local DDMAs maintain field reporting channels. When multiple hazards correlate (e.g. extreme rainfall with river discharge and ghat road slips), incident levels escalate automatically to State Level Response.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
