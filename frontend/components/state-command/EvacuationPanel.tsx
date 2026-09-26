"use client";

import React, { useState } from "react";
import {
  MAHARASHTRA_INFRASTRUCTURE,
  MaharashtraInfrastructure,
} from "../../lib/maharashtraData";
import { StateMap } from "./StateMap";

export const EvacuationPanel: React.FC = () => {
  const shelters = MAHARASHTRA_INFRASTRUCTURE.filter((i) => i.category === "SHELTER");
  const [selectedShelter, setSelectedShelter] = useState<MaharashtraInfrastructure | null>(null);

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">meeting_room</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA EVACUATION &amp; SHELTER COMMAND
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Designated high-ground flood havens, cyclone-resistant shelters, and emergency transit staging points
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-2.5 py-1 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#5F6670]">
            {shelters.length} PRIMARY RELIEF SHELTERS
          </span>
          <span className="px-2.5 py-1 rounded bg-[#DCFCE7] border border-[#BBF7D0] text-[#16A34A] font-bold">
            SAFE HAVENS READY
          </span>
        </div>
      </div>

      {/* Main Grid: Map + Shelters List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Map Viewport */}
        <div className="lg:col-span-7 bg-white rounded border border-[#D9DDE3] shadow-xs overflow-hidden h-[460px]">
          <StateMap heightClassName="h-full" />
        </div>

        {/* Shelters Intelligence Column */}
        <div className="lg:col-span-5 bg-white border border-[#D9DDE3] rounded shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              DESIGNATED RELIEF FACILITIES
            </span>
            <span className="text-[10px] text-[#5F6670] font-mono">Capacity Verified</span>
          </div>

          <div className="space-y-2.5 max-h-[360px] overflow-y-auto">
            {shelters.map((s) => (
              <div
                key={s.id}
                onClick={() => setSelectedShelter(s)}
                className={`p-3 rounded border transition-colors cursor-pointer ${
                  selectedShelter?.id === s.id
                    ? "bg-[#EFF6FF] border-[#1E40AF]"
                    : "bg-[#F5F6F8] border-[#D9DDE3] hover:bg-[#F5F6F8]/80"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#171A1F]">{s.name}</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
                    {s.status}
                  </span>
                </div>
                <div className="text-[11px] text-[#5F6670] mt-1">
                  District: {s.district} ({s.division} Div.)
                </div>
                <div className="text-[10px] text-[#5F6670] mt-0.5 font-mono">
                  {s.capacityInfo}
                </div>
                <div className="text-[10px] text-[#171A1F] mt-1 p-1.5 bg-white rounded border border-[#D9DDE3]">
                  {s.notes}
                </div>
                <div className="text-[10px] text-[#1E40AF] mt-1 font-mono">
                  Contact: {s.contactEmergency}
                </div>
              </div>
            ))}
          </div>

          <div className="p-2.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[10px] text-[#5F6670]">
            <strong>EVACUATION PROTOCOL:</strong> In accordance with Maharashtra SDMA SOP, designated shelters are pre-provisioned with 72h potable water reserves, backup gensets, and wireless emergency broadcast receivers.
          </div>
        </div>
      </div>
    </div>
  );
};
