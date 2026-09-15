"use client";

import React, { useState } from "react";
import { Navigation, AlertCircle, CheckCircle2, ChevronRight, Info } from "lucide-react";
import { PILOT_LOCATIONS, PilotLocationKey, useDashboard } from "../dashboard/DashboardContext";
import {
  VERIFIED_ROAD_SEGMENTS,
  evaluateRoadExposure,
  RoadSegment,
  RoadExposureEvaluation,
} from "../../lib/gis/roadNetwork";

export const RouteSafetyFoundation: React.FC<{
  onHighlightSegment?: (segment: RoadSegment | null) => void;
}> = ({ onHighlightSegment }) => {
  const { selectedLocation, riskSummary, fusionResult } = useDashboard();
  const [origin, setOrigin] = useState<PilotLocationKey>("guwahati");
  const [destination, setDestination] = useState<PilotLocationKey>("shillong");
  const [assessed, setAssessed] = useState<boolean>(false);

  // Collect current station risk scores
  const locationRisks: Record<PilotLocationKey, number> = {
    guwahati: riskSummary?.locations.find((l) => l.location.toLowerCase() === "guwahati")?.risk_score ?? 48,
    shillong: riskSummary?.locations.find((l) => l.location.toLowerCase() === "shillong")?.risk_score ?? 63,
    tawang: riskSummary?.locations.find((l) => l.location.toLowerCase() === "tawang")?.risk_score ?? 68,
  };

  // Find relevant road segments for selected corridor
  const getCorridorSegments = () => {
    if (
      (origin === "guwahati" && destination === "shillong") ||
      (origin === "shillong" && destination === "guwahati")
    ) {
      return VERIFIED_ROAD_SEGMENTS.filter((s) => s.corridor === "NH6_GUWAHATI_SHILLONG");
    }
    if (
      (origin === "guwahati" && destination === "tawang") ||
      (origin === "tawang" && destination === "guwahati")
    ) {
      return VERIFIED_ROAD_SEGMENTS.filter((s) => s.corridor === "NH13_TAWANG_CORRIDOR");
    }
    return [];
  };

  const corridorSegments = getCorridorSegments();
  const evaluatedCorridor = corridorSegments.map((s) => evaluateRoadExposure(s, locationRisks));
  const maxExposure = evaluatedCorridor.reduce(
    (max, cur) => (cur.exposure_score > max.exposure_score ? cur : max),
    evaluatedCorridor[0] || null
  );

  const handleAssess = () => {
    setAssessed(true);
    if (maxExposure && onHighlightSegment) {
      const match = VERIFIED_ROAD_SEGMENTS.find((s) => s.id === maxExposure.segment_id);
      if (match) onHighlightSegment(match);
    }
  };

  return (
    <div className="bg-white/95 border border-gray-200 rounded-lg p-4 text-xs select-none flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-center gap-1.5 pb-2.5 border-b border-gray-200 text-gray-700">
          <Navigation className="w-3.5 h-3.5 text-accent" />
          <span className="font-semibold text-xs font-medium text-gray-400">
            Route Safety Foundation
          </span>
        </div>
        <p className="text-[11px] text-gray-500 mt-1 mb-3">
          Risk-aware corridor evaluation across monitored highway segments.
        </p>

        {/* Origin & Destination Selector */}
        <div className="space-y-2 bg-gray-50 p-2.5 rounded border border-gray-200 mb-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-gray-500">Origin:</span>
            <select
              value={origin}
              onChange={(e) => {
                setOrigin(e.target.value as PilotLocationKey);
                setAssessed(false);
              }}
              className="bg-white border border-gray-300 text-gray-700 rounded px-2 py-0.5 text-xs focus:outline-none"
            >
              {(Object.keys(PILOT_LOCATIONS) as PilotLocationKey[]).map((key) => (
                <option key={key} value={key}>
                  {PILOT_LOCATIONS[key].name} ({PILOT_LOCATIONS[key].state})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between text-[11px]">
            <span className="text-gray-500">Destination:</span>
            <select
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value as PilotLocationKey);
                setAssessed(false);
              }}
              className="bg-white border border-gray-300 text-gray-700 rounded px-2 py-0.5 text-xs focus:outline-none"
            >
              {(Object.keys(PILOT_LOCATIONS) as PilotLocationKey[])
                .filter((k) => k !== origin)
                .map((key) => (
                  <option key={key} value={key}>
                    {PILOT_LOCATIONS[key].name} ({PILOT_LOCATIONS[key].state})
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={handleAssess}
          className="w-full py-1.5 px-3 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs transition-colors flex items-center justify-center gap-1.5 shadow"
        >
          <span>Assess Corridor Safety</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        {/* Assessment Results */}
        {assessed && (
          <div className="mt-3 p-3 bg-gray-50/90 border border-gray-200 rounded space-y-2">
            {maxExposure ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 text-[11px]">Highest Exposure Section:</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                      maxExposure.severity === "CRITICAL"
                        ? "bg-red-500/10 text-red-600 border-red-500/30"
                        : maxExposure.severity === "HIGH"
                        ? "bg-orange-500/10 text-orange-600 border-orange-500/30"
                        : "bg-amber-500/10 text-amber-600 border-amber-200"
                    }`}
                  >
                    {maxExposure.severity} ({maxExposure.exposure_score}/100)
                  </span>
                </div>
                <div className="text-[11px] font-medium text-gray-700">{maxExposure.road_name}</div>
                <div className="text-[10px] text-gray-500">
                  Primary Trigger: Rainfall coupling ({maxExposure.contributors.rainfall_pct}%) • Status: {maxExposure.status_label}
                </div>
              </>
            ) : (
              <div className="text-[11px] text-gray-500">
                Direct verified corridor geometry between selected endpoints is not currently provisioned in OSM registry.
              </div>
            )}

            {/* Strict routing disclaimer */}
            <div className="pt-2 border-t border-gray-200 text-[10px] text-gray-400 flex items-start gap-1">
              <Info className="w-3 h-3 text-gray-500 shrink-0 mt-0.5" />
              <span>
                Dynamic re-routing engine not connected. System does not fabricate alternative routes.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-3 pt-2 border-t border-gray-200 text-[10px] text-gray-400 font-mono">
        Corridor Segments Monitored: {corridorSegments.length}
      </div>
    </div>
  );
};
