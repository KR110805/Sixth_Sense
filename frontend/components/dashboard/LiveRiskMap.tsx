"use client";

import React, { useState } from "react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "./DashboardContext";
import { Map, Layers, Compass, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

export const LiveRiskMap: React.FC = () => {
  const { selectedLocation, setSelectedLocation, riskSummary } = useDashboard();
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const [showContours, setShowContours] = useState<boolean>(true);

  // Bounding box for Northeast India pilot region:
  // Lat: 24.5°N (south) to 28.5°N (north)
  // Lon: 90.5°E (west) to 93.5°E (east)
  const LAT_MIN = 24.5;
  const LAT_MAX = 28.5;
  const LON_MIN = 90.5;
  const LON_MAX = 93.5;

  const projectCoords = (lat: number, lon: number) => {
    // Map bounds to SVG viewBox (0,0 to 600,450)
    const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * 520 + 40;
    const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * 360 + 45;
    return { x, y };
  };

  const getSeverityColor = (severity?: string) => {
    switch (severity) {
      case "CRITICAL":
        return { stroke: "#f43f5e", fill: "rgba(244, 63, 94, 0.2)", text: "text-rose-400" };
      case "HIGH":
        return { stroke: "#f97316", fill: "rgba(249, 115, 22, 0.2)", text: "text-amber-600" };
      case "MODERATE":
        return { stroke: "#eab308", fill: "rgba(234, 179, 8, 0.2)", text: "text-yellow-600" };
      case "LOW":
      default:
        return { stroke: "#10b981", fill: "rgba(16, 185, 129, 0.2)", text: "text-green-600" };
    }
  };

  return (
    <div className="bg-white/60 border border-gray-200 rounded-xl p-4 flex flex-col justify-between relative overflow-hidden h-full min-h-[380px]">
      {/* Map Header */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-3 z-10">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-gray-100 text-accent border border-gray-300">
            <Map className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-xs font-bold font-medium text-gray-400 text-gray-700">
              Live Regional Risk Map (NER Corridor)
            </h3>
            <p className="text-[10px] text-gray-500 font-mono">
              Bhuvan CartoDEM 30m • WGS84 Spatial Alignment • Click node to select
            </p>
          </div>
        </div>

        {/* Map Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowContours(!showContours)}
            className={`px-2 py-1 text-[10px] font-mono rounded border transition-colors flex items-center gap-1 ${
              showContours
                ? "bg-gray-100 border-gray-300 text-accent"
                : "bg-white border-gray-200 text-gray-400"
            }`}
            title="Toggle Topographic Contours"
          >
            <Layers className="w-3 h-3" />
            <span>Contours</span>
          </button>
          <button
            onClick={() => setZoomLevel((z) => Math.min(1.5, z + 0.1))}
            className="p-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-600 border border-gray-300"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.1))}
            className="p-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-600 border border-gray-300"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoomLevel(1.0)}
            className="p-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-500 hover:text-gray-700 border border-gray-300"
            title="Reset Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Vector GIS Canvas */}
      <div className="relative flex-1 my-2 overflow-hidden flex items-center justify-center bg-gray-50/80 rounded-lg border border-gray-100">
        <svg
          viewBox="0 0 600 450"
          className="w-full h-full select-none cursor-grab active:cursor-grabbing transition-transform duration-200"
          style={{ transform: `scale(${zoomLevel})` }}
        >
          {/* Subtle Coordinate Grid Lines */}
          <defs>
            <pattern id="gridPattern" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(51, 65, 85, 0.25)" strokeWidth="0.5" />
            </pattern>
            {/* Pulsing radar animations */}
            <radialGradient id="twaGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="slgGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ghyGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#eab308" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#eab308" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="600" height="450" fill="#030712" />
          <rect width="600" height="450" fill="url(#gridPattern)" />

          {/* Topographic Contour Lines (Synthesized from CartoDEM elevations) */}
          {showContours && (
            <g opacity="0.35" stroke="#38bdf8" strokeWidth="0.75" fill="none">
              {/* Himalayan foothills (Tawang region) */}
              <path d="M 30 110 Q 150 90, 260 120 T 570 95" />
              <path d="M 30 140 Q 180 125, 290 150 T 570 125" />
              <path d="M 30 170 Q 200 155, 330 175 T 570 160" />
              {/* Brahmaputra Valley (Guwahati low relief) */}
              <path d="M 30 220 Q 220 230, 380 210 T 570 230" stroke="#0ea5e9" strokeDasharray="3,3" />
              <path d="M 30 240 Q 210 250, 360 230 T 570 250" stroke="#0ea5e9" strokeDasharray="3,3" />
              {/* Shillong Plateau / Khasi Hills */}
              <path d="M 50 310 Q 200 290, 340 320 T 550 300" stroke="#22d3ee" />
              <path d="M 80 340 Q 230 320, 370 350 T 520 330" stroke="#22d3ee" />
              <path d="M 120 370 Q 250 350, 400 380 T 490 360" stroke="#22d3ee" />
            </g>
          )}

          {/* Regional Label Watermarks */}
          <text x="35" y="65" fill="#475569" fontSize="10" fontFamily="monospace">
            28°N — GREATER HIMALAYAN RANGE
          </text>
          <text x="35" y="215" fill="#334155" fontSize="10" fontFamily="monospace">
            26°N — BRAHMAPUTRA ALLUVIAL PLAIN
          </text>
          <text x="35" y="405" fill="#475569" fontSize="10" fontFamily="monospace">
            25°N — SHILLONG PLATEAU / MEGHALAYA
          </text>

          {/* Location Corridors & Inter-site Connection Lines */}
          <path
            d={`M ${projectCoords(26.1445, 91.7362).x} ${projectCoords(26.1445, 91.7362).y} L ${
              projectCoords(25.5788, 91.8933).x
            } ${projectCoords(25.5788, 91.8933).y} L ${projectCoords(27.5861, 91.8694).x} ${
              projectCoords(27.5861, 91.8694).y
            } Z`}
            fill="none"
            stroke="rgba(14, 165, 233, 0.2)"
            strokeWidth="1.5"
            strokeDasharray="4,4"
          />

          {/* Location Nodes */}
          {(Object.keys(PILOT_LOCATIONS) as PilotLocationKey[]).map((key) => {
            const loc = PILOT_LOCATIONS[key];
            const pt = projectCoords(loc.latitude, loc.longitude);
            const isSelected = selectedLocation === key;
            const rec = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
            const colors = getSeverityColor(rec?.risk_level);

            return (
              <g
                key={key}
                onClick={() => setSelectedLocation(key)}
                className="cursor-pointer group"
              >
                {/* Selection Halo */}
                {isSelected && (
                  <>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="28"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                      strokeDasharray="3,3"
                      className="animate-spin-slow origin-center"
                    />
                    <circle cx={pt.x} cy={pt.y} r="22" fill="rgba(56, 189, 248, 0.12)" />
                  </>
                )}

                {/* Radar Ring */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? "18" : "14"}
                  fill={colors.fill}
                  stroke={colors.stroke}
                  strokeWidth={isSelected ? "2" : "1.5"}
                />

                {/* Core Point */}
                <circle cx={pt.x} cy={pt.y} r="4" fill={colors.stroke} />

                {/* Location Callout Tag */}
                <g transform={`translate(${pt.x + 16}, ${pt.y - 12})`}>
                  <rect
                    x="0"
                    y="0"
                    width={isSelected ? "115" : "95"}
                    height="28"
                    rx="4"
                    fill={isSelected ? "#0f172a" : "rgba(15, 23, 42, 0.85)"}
                    stroke={isSelected ? "#38bdf8" : "rgba(51, 65, 85, 0.8)"}
                    strokeWidth={isSelected ? "1.5" : "1"}
                  />
                  <text x="6" y="13" fill="#f8fafc" fontSize="10" fontWeight="bold" fontFamily="system-ui">
                    {loc.name.toUpperCase()}
                  </text>
                  <text
                    x="6"
                    y="23"
                    fill={colors.stroke}
                    fontSize="9"
                    fontFamily="monospace"
                    fontWeight="600"
                  >
                    {rec ? `${rec.risk_score}/100 • ${rec.risk_level}` : "Awaiting sync"}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* Compass Rose */}
        <div className="absolute bottom-3 right-3 p-1.5 rounded bg-white/80 border border-gray-200 text-gray-500 font-mono text-[9px] flex items-center gap-1 pointer-events-none">
          <Compass className="w-3 h-3 text-accent" />
          <span>N 0°</span>
        </div>
      </div>

      {/* Map Legend */}
      <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-gray-500 pt-2 border-t border-gray-200 z-10">
        <div className="flex items-center gap-3">
          <span className="text-[10px] uppercase text-gray-400 font-semibold">Hazard Levels:</span>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            <span className="text-gray-600 text-[10px]">LOW (0–20)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-yellow-400" />
            <span className="text-gray-600 text-[10px]">MOD (21–50)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span className="text-gray-600 text-[10px]">HIGH (51–75)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span className="text-gray-600 text-[10px]">CRIT (76–100)</span>
          </div>
        </div>

        <div className="text-[10px] text-gray-400">
          Selected: <span className="font-bold text-accent">{PILOT_LOCATIONS[selectedLocation].name}</span>
        </div>
      </div>
    </div>
  );
};
