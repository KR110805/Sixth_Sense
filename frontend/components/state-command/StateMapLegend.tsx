"use client";

import React, { useState } from "react";

export const StateMapLegend: React.FC = () => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="absolute bottom-3 right-3 z-[500] select-none font-sans text-xs">
      <div className="bg-white/95 backdrop-blur-md border border-[#D9DDE3] rounded-md shadow-sm p-2 w-56">
        {/* Compact Top Header */}
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase font-bold text-[#171A1F] font-mono flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1E40AF]" />
            GIS LEGEND
          </span>
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-[10px] font-mono text-[#1E40AF] hover:underline font-bold"
          >
            {expanded ? "COLLAPSE" : "EXPAND"}
          </button>
        </div>

        {/* DEFAULT COMPACT SYMBOLOGY (Section 15) */}
        {!expanded ? (
          <div className="grid grid-cols-2 gap-1 text-[10px] pt-1.5 border-t border-[#D9DDE3] mt-1.5 text-[#171A1F]">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C] border border-white" />
              <span>Incident</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] border border-white" />
              <span>Warning</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] border border-white" />
              <span>Critical</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#1E40AF]" />
              <span>District</span>
            </div>
          </div>
        ) : (
          /* EXPANDED FULL SYMBOLOGY */
          <div className="space-y-2 text-[10px] pt-2 border-t border-[#D9DDE3] mt-1.5">
            {/* Severity */}
            <div>
              <span className="text-[#5F6670] uppercase text-[9px] font-bold font-mono block mb-1">
                Hazard Severity Index
              </span>
              <div className="grid grid-cols-2 gap-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
                  <span>Critical (75-100)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" />
                  <span>High (50-74)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
                  <span>Warning (35-49)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
                  <span>Normal (&lt;35)</span>
                </div>
              </div>
            </div>

            {/* Assets */}
            <div className="border-t border-[#D9DDE3] pt-1.5 space-y-1 text-[#5F6670]">
              <span className="text-[#5F6670] uppercase text-[9px] font-bold font-mono block">
                Infrastructure &amp; Routes
              </span>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-1 bg-[#1E40AF] rounded" />
                <span className="text-[#171A1F]">Expressway / NH Corridor</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#2563EB]" />
                <span className="text-[#171A1F]">Major Dams &amp; Reservoirs</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0D9488]" />
                <span className="text-[#171A1F]">Designated Relief Shelters</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
                <span className="text-[#171A1F]">NDRF / SDRF Headquarters</span>
              </div>
            </div>

            <div className="border-t border-[#D9DDE3] pt-1 text-[9px] text-[#5F6670] font-mono">
              Basemap: Esri World Canvas • OSM
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
