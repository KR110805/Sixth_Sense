"use client";

import React, { useState } from "react";
import { RiskMap } from "../../components/map/RiskMap";
import { LocationInspector } from "../../components/map/LocationInspector";
import { RoadInspector } from "../../components/map/RoadInspector";
import { RouteSafetyFoundation } from "../../components/map/RouteSafetyFoundation";
import { RoadSegment, RoadExposureEvaluation } from "../../lib/gis/roadNetwork";
import { MapPin, Route } from "lucide-react";

export default function RiskMapPage() {
  const [selectedRoad, setSelectedRoad] = useState<RoadSegment | null>(null);
  const [selectedExposure, setSelectedExposure] = useState<RoadExposureEvaluation | null>(null);
  const [inspectorTab, setInspectorTab] = useState<"station" | "road">("station");

  const handleSelectRoad = (road: RoadSegment, exposure: RoadExposureEvaluation) => {
    setSelectedRoad(road);
    setSelectedExposure(exposure);
    setInspectorTab("road");
  };

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col md:flex-row gap-4 overflow-hidden">
      {/* Left Column: Corridor Route Safety Foundation */}
      <div className="hidden md:flex flex-col w-72 h-full shrink-0 gap-3">
        <RouteSafetyFoundation
          onHighlightSegment={(segment) => {
            if (segment) {
              setSelectedRoad(segment);
              setInspectorTab("road");
            }
          }}
        />

        {/* GIS Metadata */}
        <div className="bg-white border border-gray-200 rounded-lg p-3 text-xs text-gray-500 space-y-2 select-none">
          <div className="text-[11px] text-gray-400 font-medium">
            GIS Provenance
          </div>
          <div className="text-[11px] space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-400">Basemap:</span>
              <span className="text-gray-700">OpenStreetMap (ODbL)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Road Geometry:</span>
              <span className="text-gray-700">OSM Overpass API (Verified)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">CRS:</span>
              <span className="text-gray-700">EPSG:4326 (WGS84)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Risk Model:</span>
              <span className="text-gray-700">Phase 4.5 Risk Fusion</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Closure Data:</span>
              <span className="text-gray-500 font-mono text-[10px]">UNAVAILABLE</span>
            </div>
          </div>
        </div>
      </div>

      {/* Center: Large Real GIS Map */}
      <div className="flex-1 h-full min-w-0">
        <RiskMap
          onSelectRoad={handleSelectRoad}
          selectedRoadId={selectedRoad?.id}
        />
      </div>

      {/* Right: Selected Inspector (Tabs: Station / Road) */}
      <div className="hidden lg:flex flex-col w-80 h-full shrink-0">
        <div className="flex items-center gap-1 mb-2 bg-white border border-gray-200 rounded-lg p-1">
          <button
            onClick={() => setInspectorTab("station")}
            className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
              inspectorTab === "station"
                ? "bg-gray-100 text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <MapPin className={`w-3.5 h-3.5 ${inspectorTab === "station" ? "text-accent" : ""}`} />
            <span>Station Inspector</span>
          </button>
          <button
            onClick={() => setInspectorTab("road")}
            className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
              inspectorTab === "road"
                ? "bg-gray-100 text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Route className={`w-3.5 h-3.5 ${inspectorTab === "road" ? "text-amber-600" : ""}`} />
            <span>Road Inspector</span>
          </button>
        </div>

        <div className="flex-1 min-h-0">
          {inspectorTab === "station" ? (
            <LocationInspector />
          ) : (
            <RoadInspector
              road={selectedRoad}
              exposure={selectedExposure}
              onClose={() => setInspectorTab("station")}
            />
          )}
        </div>
      </div>
    </div>
  );
}
