"use client";

import React, { useState } from "react";
import { CrowdHotspot, CrowdZone } from "../../lib/responseSimulationData";

interface CrowdManagementPanelProps {
  hotspots: CrowdHotspot[];
  zones?: CrowdZone[];
  onApplyIntervention?: (action: string) => void;
}

export const CrowdManagementPanel: React.FC<CrowdManagementPanelProps> = ({
  hotspots,
  zones = [],
  onApplyIntervention,
}) => {
  const [activeIntervention, setActiveIntervention] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"ZONES" | "POINTS">("ZONES");

  const totalAffected = zones.length > 0
    ? zones.reduce((acc, z) => acc + z.estimated_people, 0)
    : hotspots.reduce((acc, h) => acc + h.estimated_people, 0);

  const totalBottlenecks = zones.length > 0
    ? zones.filter((z) => z.is_bottleneck).length
    : hotspots.filter((h) => h.bottleneck_warning).length;

  const handleAction = (action: string) => {
    setActiveIntervention(action);
    onApplyIntervention?.(action);
    setTimeout(() => setActiveIntervention(null), 3500);
  };

  const getDensityBadge = (density: string) => {
    switch (density) {
      case "CRITICAL":
        return "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]";
      case "HIGH":
        return "bg-[#FFEDD5] text-[#EA580C] border-[#FED7AA]";
      case "MODERATE":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "LOW":
      default:
        return "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]";
    }
  };

  return (
    <div className="space-y-3 font-sans text-xs text-[#171A1F]">
      <div className="flex items-center justify-between pb-1 border-b border-[#D9DDE3]">
        <div className="flex items-center gap-1.5">
          <span className="font-mono font-bold text-[11px] text-[#5F6670] uppercase tracking-wider">
            CROWD SPATIAL INTELLIGENCE
          </span>
          <div className="flex items-center bg-[#F1F5F9] p-0.5 rounded border border-[#CBD5E1] text-[9px] font-mono">
            <button
              onClick={() => setActiveView("ZONES")}
              className={`px-1.5 py-0.2 rounded font-bold ${
                activeView === "ZONES" ? "bg-[#1E40AF] text-white" : "text-[#5F6670]"
              }`}
            >
              ZONES ({zones.length})
            </button>
            <button
              onClick={() => setActiveView("POINTS")}
              className={`px-1.5 py-0.2 rounded font-bold ${
                activeView === "POINTS" ? "bg-[#1E40AF] text-white" : "text-[#5F6670]"
              }`}
            >
              POINTS ({hotspots.length})
            </button>
          </div>
        </div>

        <span className="text-[9px] font-mono text-[#D97706] px-1.5 py-0.2 rounded bg-[#FEF3C7] border border-[#FDE68A] font-bold">
          SIMULATED LAYER
        </span>
      </div>

      {/* Aggregate Metrics Card */}
      <div className="p-2.5 rounded-lg bg-[#F5F6F8] border border-[#D9DDE3] flex items-center justify-between font-mono">
        <div>
          <span className="text-[10px] text-[#5F6670] uppercase block">TOTAL POPULATION</span>
          <span className="text-sm font-bold text-[#171A1F]">{totalAffected.toLocaleString()}</span>
        </div>
        <div className="h-6 w-px bg-[#D9DDE3]" />
        <div>
          <span className="text-[10px] text-[#5F6670] uppercase block">BOTTLENECK ZONES</span>
          <span className="text-sm font-bold text-[#DC2626]">
            {totalBottlenecks} Active
          </span>
        </div>
        <div className="h-6 w-px bg-[#D9DDE3]" />
        <div>
          <span className="text-[10px] text-[#5F6670] uppercase block">ROUTING IMPACT</span>
          <span className="text-sm font-bold text-[#EA580C]">Avoidance Active</span>
        </div>
      </div>

      {/* Spatial Zones List */}
      {activeView === "ZONES" && (
        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {zones.map((zone) => {
            const trendIcon =
              zone.trend === "INCREASING" ? "↑" : zone.trend === "DECREASING" ? "↓" : "→";

            return (
              <div
                key={zone.zone_id}
                className="p-2.5 rounded-lg bg-white border border-[#D9DDE3] space-y-1.5 hover:border-[#B0B7C3] transition-colors"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-[11px] text-[#171A1F] leading-tight">
                    {zone.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#F1F5F9] border border-[#CBD5E1]">
                      {trendIcon} {zone.trend}
                    </span>
                    <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${getDensityBadge(zone.density_level)}`}>
                      {zone.density_level}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono text-[#5F6670]">
                  <span>Taluka: <strong>{zone.taluka}</strong></span>
                  <span>Est: <strong>{zone.estimated_people.toLocaleString()}</strong></span>
                  <span>Elev: <strong>{zone.elevation_m}m ASL</strong></span>
                </div>

                {zone.is_bottleneck && (
                  <div className="text-[10px] text-[#9A3412] p-1.5 rounded bg-[#FFEDD5] border border-[#FED7AA] leading-relaxed">
                    <strong>BOTTLENECK:</strong> {zone.bottleneck_reason}
                  </div>
                )}

                <div className="text-[10px] text-[#1E40AF] p-1.5 rounded bg-[#EFF6FF] border border-[#BFDBFE] leading-relaxed">
                  <strong>Directive:</strong> {zone.recommended_action}
                </div>

                <div className="flex items-center justify-between text-[9px] font-mono text-[#94A3B8] pt-0.5">
                  <span>Source: {zone.source}</span>
                  <span className="text-[#D97706] font-bold">SIMULATED</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Point Hotspots List */}
      {activeView === "POINTS" && (
        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {hotspots.map((spot) => (
            <div
              key={spot.id}
              className="p-2.5 rounded-lg bg-white border border-[#D9DDE3] space-y-1.5 hover:border-[#B0B7C3] transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[11px] text-[#171A1F]">{spot.name}</span>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${getDensityBadge(spot.density_level)}`}>
                  {spot.density_level}
                </span>
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-[#5F6670]">
                <span>Est. Persons: <strong>{spot.estimated_people.toLocaleString()}</strong></span>
                <span>Radius: <strong>{spot.radius_meters}m</strong></span>
                <span>Route Penalty: <strong>+{spot.density_penalty}</strong></span>
              </div>

              <div className="text-[10px] text-[#171A1F] p-1.5 rounded bg-[#FEF3C7] border border-[#FDE68A] leading-relaxed">
                <strong>Intervention:</strong> {spot.recommended_action}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Simulation Action Triggers */}
      <div className="p-3 rounded-lg bg-white border border-[#D9DDE3] shadow-xs space-y-2">
        <span className="font-mono font-bold text-[10px] text-[#5F6670] uppercase tracking-wider block">
          OPERATIONAL CROWD MITIGATIONS
        </span>

        {activeIntervention && (
          <div className="p-1.5 rounded bg-[#DCFCE7] border border-[#BBF7D0] text-[#166534] font-mono text-[10px] flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[14px]">check_circle</span>
            <span>Intervention Executed: <strong>{activeIntervention}</strong></span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => handleAction("OPEN ALTERNATE EXIT")}
            className="px-2 py-1.5 rounded bg-[#F5F6F8] hover:bg-[#E5E7EB] text-[#171A1F] border border-[#D9DDE3] font-mono text-[10px] font-bold text-left transition-colors"
          >
            ↳ OPEN ALTERNATE EXIT
          </button>
          <button
            onClick={() => handleAction("DIVERT CROWD TO BYPASS")}
            className="px-2 py-1.5 rounded bg-[#F5F6F8] hover:bg-[#E5E7EB] text-[#171A1F] border border-[#D9DDE3] font-mono text-[10px] font-bold text-left transition-colors"
          >
            ↳ DIVERT TO BYPASS
          </button>
          <button
            onClick={() => handleAction("ASSIGN POLICE CORDON")}
            className="px-2 py-1.5 rounded bg-[#F5F6F8] hover:bg-[#E5E7EB] text-[#171A1F] border border-[#D9DDE3] font-mono text-[10px] font-bold text-left transition-colors"
          >
            ↳ ASSIGN POLICE CORDON
          </button>
          <button
            onClick={() => handleAction("OPEN RELIEF SHELTER")}
            className="px-2 py-1.5 rounded bg-[#F5F6F8] hover:bg-[#E5E7EB] text-[#171A1F] border border-[#D9DDE3] font-mono text-[10px] font-bold text-left transition-colors"
          >
            ↳ OPEN RELIEF SHELTER
          </button>
        </div>
      </div>
    </div>
  );
};
