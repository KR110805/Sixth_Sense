"use client";

import React, { useState } from "react";
import { useDashboard } from "../dashboard/DashboardContext";

const LAYERS = [
  { key: "risk", label: "Risk Contours", defaultActive: true },
  { key: "sensors", label: "Sensors", defaultActive: true },
  { key: "roads", label: "Roads", defaultActive: true },
  { key: "villages", label: "Villages", defaultActive: false },
  { key: "infra", label: "Infrastructure", defaultActive: false },
] as const;

export const OverviewRiskMap: React.FC = () => {
  const { isWsConnected } = useDashboard();
  const [activeLayers, setActiveLayers] = useState<Set<string>>(
    new Set(LAYERS.filter((l) => l.defaultActive).map((l) => l.key))
  );

  const toggleLayer = (key: string) => {
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="bg-surface-card border border-border-subtle rounded p-4 shadow-sm space-y-3 h-full">
      {/* Map Toolbar & Layer Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1 border-b border-border-subtle">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[18px]">public</span>
          <span className="font-bold text-[13px] text-stitch-text-primary uppercase tracking-wider">
            GIS Geospatial Viewport
          </span>
          <span className="text-[11px] text-stitch-text-muted hidden md:inline">
            North-East Region (WGS84 • EPSG:4326)
          </span>
        </div>
        {/* Layer Controls */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded border border-border-subtle text-[11px] font-medium">
          <span className="px-1 text-stitch-text-muted text-[10px] uppercase font-semibold">
            Layers:
          </span>
          {LAYERS.map((layer) => {
            const active = activeLayers.has(layer.key);
            return (
              <button
                key={layer.key}
                onClick={() => toggleLayer(layer.key)}
                className={`px-2 py-0.5 rounded transition-colors ${
                  active
                    ? "bg-surface-card text-primary font-semibold shadow-sm border border-border-subtle"
                    : "text-stitch-text-muted hover:text-stitch-text-primary"
                }`}
              >
                {active ? "✓ " : ""}{layer.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* The Map Viewport Container */}
      <div className="relative w-full h-[520px] rounded bg-slate-100 overflow-hidden border border-border-subtle select-none">
        {/* Real GIS Map (dynamic import) */}
        <RealGisMapLoader />

        {/* Coordinate HUD Badge (Top Left) */}
        <div className="absolute top-3 left-3 z-[500] bg-surface-card/90 backdrop-blur-sm border border-border-subtle px-2.5 py-1.5 rounded shadow-sm text-[11px] font-mono text-stitch-text-primary pointer-events-none">
          <div className="font-bold text-primary">NER REGIONAL MATRIX: 26.14° N, 91.73° E</div>
          <div className="text-stitch-text-muted text-[10px]">
            ELEV: 54m – 4,180m • IMD DOPPLER SYNCED
          </div>
        </div>

        {/* Map Foot Legend */}
        <div className="absolute bottom-2 left-2 right-2 z-[500] bg-surface-card/90 backdrop-blur-sm border border-border-subtle px-3 py-1.5 rounded flex items-center justify-between text-[11px] text-stitch-text-muted pointer-events-none">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-risk-critical" />
              Critical (&gt;75)
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-risk-high" />
              High (51–75)
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-risk-moderate" />
              Moderate (31–50)
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-risk-low" />
              Low (0–30)
            </span>
          </div>
          <span className="hidden md:inline font-mono text-[10px]">
            USGS SRTM DEM + IMD MOSDAC FEED
          </span>
        </div>
      </div>
    </div>
  );
};

/** Dynamic import wrapper for Leaflet (requires window) */
const RealGisMapLoader: React.FC = () => {
  const [MapComponent, setMapComponent] = React.useState<React.ComponentType<any> | null>(null);

  React.useEffect(() => {
    import("../map/RealGisMap").then((mod) => {
      setMapComponent(() => mod.RealGisMap);
    });
  }, []);

  if (!MapComponent) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <span className="material-symbols-outlined text-slate-300 text-[32px]">public</span>
          <p className="text-sm text-slate-400 mt-1">Loading GIS Viewport…</p>
        </div>
      </div>
    );
  }

  return <MapComponent compact />;
};
