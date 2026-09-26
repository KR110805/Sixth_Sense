"use client";

import React, { useState } from "react";
import { RiskMap } from "../../../components/map/RiskMap";
import { LocationInspector } from "../../../components/map/LocationInspector";
import { RoadInspector } from "../../../components/map/RoadInspector";
import { RouteSafetyFoundation } from "../../../components/map/RouteSafetyFoundation";
import { RoadSegment, RoadExposureEvaluation } from "../../../lib/gis/roadNetwork";
import { MapPin, Route } from "lucide-react";

export default function SpecializedRiskMapPage() {
  const [selectedRoad, setSelectedRoad] = useState<RoadSegment | null>(null);
  const [selectedExposure, setSelectedExposure] = useState<RoadExposureEvaluation | null>(null);
  const [inspectorTab, setInspectorTab] = useState<"station" | "road">("station");

  const handleSelectRoad = (road: RoadSegment, exposure: RoadExposureEvaluation) => {
    setSelectedRoad(road);
    setSelectedExposure(exposure);
    setInspectorTab("road");
  };

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col md:flex-row gap-4 p-3 overflow-hidden select-none font-sans text-xs text-[#171A1F]">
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
        <div className="bg-white border border-[#D9DDE3] rounded-md p-3 text-xs text-[#5F6670] space-y-2 shadow-xs">
          <div className="text-[11px] text-[#1E40AF] font-bold uppercase font-mono">
            GIS Provenance & Standards
          </div>
          <div className="text-[11px] space-y-1 font-mono">
            <div className="flex justify-between">
              <span className="text-[#5F6670]">Basemap:</span>
              <span className="text-[#171A1F] font-semibold">OpenStreetMap (ODbL)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5F6670]">Road Geometry:</span>
              <span className="text-[#171A1F] font-semibold">OSM Overpass API</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5F6670]">CRS:</span>
              <span className="text-[#171A1F] font-semibold">EPSG:4326 (WGS84)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5F6670]">Risk Model:</span>
              <span className="text-[#171A1F] font-semibold">Risk Fusion v5.2</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5F6670]">Closure Data:</span>
              <span className="text-[#D97706] font-mono text-[10px] font-bold">AWAITING FEED</span>
            </div>
          </div>
        </div>
      </div>

      {/* Center: Large Real GIS Map */}
      <div className="flex-1 h-full min-w-0 bg-white rounded border border-[#D9DDE3] overflow-hidden shadow-xs">
        <RiskMap
          onSelectRoad={handleSelectRoad}
          selectedRoadId={selectedRoad?.id}
        />
      </div>

      {/* Right: Selected Inspector */}
      <div className="hidden lg:flex flex-col w-80 h-full shrink-0">
        <div className="flex items-center gap-1 mb-2 bg-white border border-[#D9DDE3] rounded-md p-1 shadow-xs">
          <button
            onClick={() => setInspectorTab("station")}
            className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
              inspectorTab === "station"
                ? "bg-[#EFF6FF] text-[#1E40AF] font-bold shadow-xs border border-[#BFDBFE]"
                : "text-[#5F6670] hover:text-[#171A1F]"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Station Inspector</span>
          </button>
          <button
            onClick={() => setInspectorTab("road")}
            className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
              inspectorTab === "road"
                ? "bg-[#EFF6FF] text-[#1E40AF] font-bold shadow-xs border border-[#BFDBFE]"
                : "text-[#5F6670] hover:text-[#171A1F]"
            }`}
          >
            <Route className="w-3.5 h-3.5" />
            <span>Road Inspector</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 bg-white rounded border border-[#D9DDE3] overflow-hidden shadow-xs p-3">
          {inspectorTab === "station" ? (
            <LocationInspector />
          ) : (
            <RoadInspector
              road={selectedRoad}
              exposure={selectedExposure}
              onClose={() => {
                setSelectedRoad(null);
                setSelectedExposure(null);
                setInspectorTab("station");
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
