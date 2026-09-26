"use client";

import React, { useState } from "react";
import {
  MAHARASHTRA_INFRASTRUCTURE,
  MaharashtraInfrastructure,
} from "../../lib/maharashtraData";
import { StateMap } from "./StateMap";

export const InfrastructurePanel: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedAsset, setSelectedAsset] = useState<MaharashtraInfrastructure | null>(null);

  const categories = [
    { key: "ALL", label: "All Assets", icon: "domain" },
    { key: "DAM", label: "Dams & Reservoirs", icon: "water" },
    { key: "HOSPITAL", label: "Apex Hospitals", icon: "local_hospital" },
    { key: "SHELTER", label: "Relief Shelters", icon: "meeting_room" },
    { key: "FIRE_STATION", label: "Fire & Rescue", icon: "local_fire_department" },
  ];

  const filteredAssets = MAHARASHTRA_INFRASTRUCTURE.filter((asset) => {
    if (selectedCategory === "ALL") return true;
    return asset.category === selectedCategory;
  });

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">apartment</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA CRITICAL INFRASTRUCTURE
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Major flood-regulating reservoirs, tertiary apex trauma centers, and disaster relief complexes across Maharashtra
          </p>
        </div>

        {/* Filter categories */}
        <div className="flex items-center gap-1 overflow-x-auto bg-[#F5F6F8] p-1 rounded border border-[#D9DDE3] text-xs">
          {categories.map((c) => (
            <button
              key={c.key}
              onClick={() => setSelectedCategory(c.key)}
              className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap font-medium text-[11px] ${
                selectedCategory === c.key
                  ? "bg-[#1E40AF] text-white"
                  : "text-[#5F6670] hover:text-[#171A1F]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Map + List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Map */}
        <div className="xl:col-span-7 bg-white rounded border border-[#D9DDE3] shadow-xs overflow-hidden h-[450px]">
          <StateMap heightClassName="h-full" />
        </div>

        {/* Infrastructure Asset Cards */}
        <div className="xl:col-span-5 bg-white rounded border border-[#D9DDE3] shadow-xs p-4 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[#171A1F] font-mono">
                MONITORED STATE ASSETS ({filteredAssets.length})
              </span>
              <span className="text-[10px] text-[#5F6670] font-mono">SEOC REGISTRY</span>
            </div>

            <div className="space-y-2 max-h-[350px] overflow-y-auto">
              {filteredAssets.map((asset) => (
                <div
                  key={asset.id}
                  onClick={() => setSelectedAsset(asset)}
                  className={`p-2.5 rounded border transition-colors cursor-pointer ${
                    selectedAsset?.id === asset.id
                      ? "bg-[#EFF6FF] border-[#1E40AF]"
                      : "bg-[#F5F6F8] border-[#D9DDE3] hover:bg-[#F5F6F8]/80"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[#171A1F]">{asset.name}</span>
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase ${
                        asset.status === "OPERATIONAL"
                          ? "bg-[#DCFCE7] text-[#16A34A]"
                          : asset.status === "DISCHARGE_ACTIVE" || asset.status === "HIGH_LOAD"
                          ? "bg-[#FEF3C7] text-[#D97706]"
                          : "bg-[#F5F6F8] text-[#5F6670]"
                      }`}
                    >
                      {asset.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#5F6670] mt-1">
                    District: {asset.district} ({asset.division} Div.)
                  </div>
                  <div className="text-[10px] text-[#5F6670] mt-0.5 font-mono">
                    {asset.capacityInfo}
                  </div>
                  <div className="text-[10px] text-[#1E40AF] mt-1">
                    Emergency: {asset.contactEmergency}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[10px] text-[#5F6670]">
            <strong>TELEMETRY LINEAGE:</strong> Dam storage levels verified via Maharashtra Water Resources Dept (WRD) SCADA gateways. Hospital bed capacity reported through DHS Directorate.
          </div>
        </div>
      </div>
    </div>
  );
};
