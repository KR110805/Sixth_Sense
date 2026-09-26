"use client";

import React, { useState } from "react";

type SatelliteTab = "OVERVIEW" | "TERRAIN" | "SURFACE_CHANGE" | "SAR_INSAR" | "CORRELATION" | "HISTORICAL";

export const StateSatelliteView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SatelliteTab>("OVERVIEW");

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">satellite_alt</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA SATELLITE &amp; REMOTE SENSING INTELLIGENCE
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Earth observation constellations, CartoDEM terrain elevation, and Sentinel-1 SAR/InSAR surface displacement pipelines
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-2.5 py-1 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#5F6670]">
            ISRO Bhuvan CartoDEM 30m Active
          </span>
          <span className="px-2.5 py-1 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E40AF]">
            Sentinel-1 InSAR: Calibration Ready
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto bg-[#F5F6F8] p-1 rounded border border-[#D9DDE3] text-xs">
        {(["OVERVIEW", "TERRAIN", "SURFACE_CHANGE", "SAR_INSAR", "CORRELATION", "HISTORICAL"] as SatelliteTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded uppercase font-semibold transition-colors whitespace-nowrap text-[11px] ${
              activeTab === tab
                ? "bg-[#1E40AF] text-white"
                : "text-[#5F6670] hover:text-[#171A1F]"
            }`}
          >
            {tab.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Content Body */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: CartoDEM 30m */}
        <div className="p-4 rounded bg-white border border-[#D9DDE3] shadow-xs space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-[#1E40AF] uppercase font-mono">TERRAIN MORPHOMETRY</span>
            <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
              AUTHENTIC INGESTION
            </span>
          </div>
          <h3 className="text-sm font-bold text-[#171A1F]">ISRO Bhuvan CartoDEM 30m</h3>
          <p className="text-[11px] text-[#5F6670] leading-relaxed">
            High-resolution digital elevation model covering Maharashtra's Western Ghats escarpment, Deccan plateau slopes, and Konkan coastal lowlands.
          </p>
          <div className="space-y-1 text-[11px] text-[#5F6670] border-t border-[#D9DDE3] pt-2">
            <div><strong>Resolution:</strong> 1 arc-second (approx 30m spatial)</div>
            <div><strong>Elevation Range:</strong> 0m (Arabian Sea) to 1,646m (Kalsubai Peak)</div>
            <div><strong>Slope Angle Matrix:</strong> Computed for all 36 districts</div>
          </div>
        </div>

        {/* Card 2: InSAR Surface Deformation */}
        <div className="p-4 rounded bg-white border border-[#D9DDE3] shadow-xs space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-[#1E40AF] uppercase font-mono">RADAR INTERFEROMETRY</span>
            <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
              MONITORED PASSES
            </span>
          </div>
          <h3 className="text-sm font-bold text-[#171A1F]">Sentinel-1 C-Band SAR (Copernicus)</h3>
          <p className="text-[11px] text-[#5F6670] leading-relaxed">
            Interferometric Synthetic Aperture Radar (InSAR) coherence tracking across Western Ghats fracture lines (Varandha, Amba, Kasara) and Koyna seismic fault zone.
          </p>
          <div className="space-y-1 text-[11px] text-[#5F6670] border-t border-[#D9DDE3] pt-2">
            <div><strong>Revisit Orbit:</strong> 12-day repeat cycle (Ascending/Descending)</div>
            <div><strong>Line-of-Sight Sensitivity:</strong> ±2 mm/year velocity detection</div>
            <div><strong>Target Sectors:</strong> Raigad, Satara, Ratnagiri Ghat Corridors</div>
          </div>
        </div>

        {/* Card 3: Satellite Hydrology (GSMaP) */}
        <div className="p-4 rounded bg-white border border-[#D9DDE3] shadow-xs space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-[#1E40AF] uppercase font-mono">PRECIPITATION RADAR</span>
            <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
              OPERATIONAL
            </span>
          </div>
          <h3 className="text-sm font-bold text-[#171A1F]">Global Satellite Mapping of Precipitation</h3>
          <p className="text-[11px] text-[#5F6670] leading-relaxed">
            Multi-satellite microwave-IR combined precipitation estimates calibrated with IMD surface gauges across Maharashtra's river basins.
          </p>
          <div className="space-y-1 text-[11px] text-[#5F6670] border-t border-[#D9DDE3] pt-2">
            <div><strong>Scan Frequency:</strong> Hourly 0.1° grid synthesis</div>
            <div><strong>Catchment Integration:</strong> Krishna, Godavari, Tapi, Savitri</div>
            <div><strong>Data Source:</strong> JAXA / ISRO Shared Constellation</div>
          </div>
        </div>
      </div>

      <div className="p-3 rounded bg-white border border-[#D9DDE3] text-[10px] text-[#5F6670]">
        <strong>DATA GOVERNANCE &amp; REPRODUCIBILITY:</strong> Remote sensing values are referenced directly to ISRO Bhuvan and ESA Copernicus open access data hubs. Reconstructed pilot baselines remain isolated from live operational layers.
      </div>
    </div>
  );
};
