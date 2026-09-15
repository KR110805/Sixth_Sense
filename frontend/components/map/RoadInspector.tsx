"use client";

import React from "react";
import { ShieldAlert, AlertTriangle, Info, MapPin, X, ExternalLink, Route } from "lucide-react";
import { RoadSegment, RoadExposureEvaluation } from "../../lib/gis/roadNetwork";
import { PILOT_LOCATIONS } from "../dashboard/DashboardContext";

interface RoadInspectorProps {
  road: RoadSegment | null;
  exposure: RoadExposureEvaluation | null;
  onClose?: () => void;
}

export const RoadInspector: React.FC<RoadInspectorProps> = ({ road, exposure, onClose }) => {
  if (!road || !exposure) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-4 text-xs text-gray-500 flex flex-col items-center justify-center text-center h-full min-h-[260px] select-none">
        <Route className="w-8 h-8 text-gray-400 mb-2" />
        <p className="font-medium text-gray-600">No road segment selected</p>
        <p className="text-[11px] text-gray-400 mt-1 max-w-[200px]">
          Click any verified highway corridor on the map to inspect model-derived landslide exposure and OSM metadata.
        </p>
      </div>
    );
  }

  const nearestLoc = PILOT_LOCATIONS[exposure.nearest_location];

  const getSeverityStyle = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return { text: "text-red-600", badge: "bg-red-500/10 text-red-600 border-red-500/30", bar: "bg-red-500" };
      case "HIGH":
        return { text: "text-orange-600", badge: "bg-orange-500/10 text-orange-600 border-orange-500/30", bar: "bg-orange-500" };
      case "MODERATE":
        return { text: "text-amber-600", badge: "bg-amber-500/10 text-amber-600 border-amber-200", bar: "bg-amber-500" };
      case "LOW":
      default:
        return { text: "text-green-600", badge: "bg-green-50 text-green-600 border-emerald-500/30", bar: "bg-green-500" };
    }
  };

  const style = getSeverityStyle(exposure.severity);

  return (
    <div className="bg-white/95 border border-gray-200 rounded-lg p-4 flex flex-col justify-between h-full select-none text-xs">
      <div>
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-gray-200">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-gray-500 font-medium text-gray-400">
              <span>Road Segment Inspector</span>
              <span>•</span>
              <span className="text-accent">{road.ref}</span>
            </div>
            <h3 className="text-sm font-bold text-gray-900 mt-0.5 leading-snug">
              {road.name}
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">
              {road.district}, {road.state}
            </p>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
              title="Close Inspector"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Landslide Exposure Score Card */}
        <div className="my-3 p-3 bg-gray-50 border border-gray-200/90 rounded">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-gray-500 uppercase">
              Landslide Exposure
            </span>
            <span className={`px-2 py-0.5 text-[10px] font-semibold font-mono rounded border ${style.badge}`}>
              {exposure.severity}
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-3xl font-bold font-mono ${style.text}`}>
              {exposure.exposure_score}
            </span>
            <span className="text-xs text-gray-400">/ 100</span>
            <span className="ml-auto text-[11px] text-gray-600 font-medium">
              {exposure.status_label}
            </span>
          </div>

          <div className="w-full bg-white rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${style.bar}`}
              style={{ width: `${exposure.exposure_score}%` }}
            />
          </div>
        </div>

        {/* Spatial Association */}
        <div className="space-y-2 py-2 border-b border-gray-200">
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-gray-500">Nearest monitoring station:</span>
            <span className="text-gray-700 font-medium">{nearestLoc.name} ({exposure.distance_km} km)</span>
          </div>
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-gray-500">Station hazard score:</span>
            <span className="text-gray-700 font-mono font-medium">{nearestLoc.district}</span>
          </div>
          <div className="flex justify-between items-center text-[11px]">
            <span className="text-gray-500">Road classification:</span>
            <span className="text-gray-600 capitalize font-mono text-[10px]">{road.highway_type} (OSM)</span>
          </div>
        </div>

        {/* Contributing Factors Breakdown */}
        <div className="py-3 border-b border-gray-200">
          <div className="text-[10px] font-medium text-gray-500 mb-2">
            Exposure Contributors
          </div>
          <div className="space-y-1.5">
            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span className="text-gray-600">Precipitation coupling</span>
                <span className="text-gray-500 font-mono text-[10px]">{exposure.contributors.rainfall_pct}%</span>
              </div>
              <div className="w-full bg-gray-50 h-1 rounded overflow-hidden">
                <div className="bg-sky-400 h-full rounded" style={{ width: `${exposure.contributors.rainfall_pct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span className="text-gray-600">Terrain relief factor</span>
                <span className="text-gray-500 font-mono text-[10px]">{exposure.contributors.terrain_pct}%</span>
              </div>
              <div className="w-full bg-gray-50 h-1 rounded overflow-hidden">
                <div className="bg-gray-400 h-full rounded" style={{ width: `${exposure.contributors.terrain_pct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span className="text-gray-600">Geotechnical motion proximity</span>
                <span className="text-gray-500 font-mono text-[10px]">{exposure.contributors.motion_pct}%</span>
              </div>
              <div className="w-full bg-gray-50 h-1 rounded overflow-hidden">
                <div className="bg-gray-400 h-full rounded" style={{ width: `${exposure.contributors.motion_pct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Official Closure Status (Strict Data Integrity) */}
        <div className="pt-3">
          <div className="p-2.5 rounded bg-gray-50/80 border border-gray-200 text-[11px]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-gray-500">Closure Status:</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-gray-100 text-gray-600 border border-gray-300">
                {exposure.closure_status}
              </span>
            </div>
            <p className="text-[10px] text-gray-400 leading-normal">
              {exposure.closure_reason}
            </p>
          </div>
        </div>
      </div>

      {/* Provenance Footer */}
      <div className="pt-3 border-t border-gray-200 text-[10px] text-gray-400 font-mono flex items-center justify-between">
        <span>OSM Way IDs: {road.osm_way_ids.slice(0, 3).join(", ")}...</span>
        <span className="text-accent">ODbL</span>
      </div>
    </div>
  );
};
