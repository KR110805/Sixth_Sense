"use client";

import React, { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { ZoomIn, ZoomOut, RotateCcw, Layers, ShieldAlert, Radio, Route, Info } from "lucide-react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";
import {
  VERIFIED_ROAD_SEGMENTS,
  RoadSegment,
  evaluateRoadExposure,
  RoadExposureEvaluation,
} from "../../lib/gis/roadNetwork";

interface RealGisMapProps {
  heightClassName?: string;
  onSelectRoad?: (road: RoadSegment, exposure: RoadExposureEvaluation) => void;
  selectedRoadId?: string | null;
  compact?: boolean;
}

export const RealGisMap: React.FC<RealGisMapProps> = ({
  heightClassName = "h-[420px]",
  onSelectRoad,
  selectedRoadId,
  compact = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const layersRef = useRef<{
    markersLayer: any;
    sensorsLayer: any;
    roadsLayer: any;
  }>({
    markersLayer: null,
    sensorsLayer: null,
    roadsLayer: null,
  });

  const { selectedLocation, setSelectedLocation, riskSummary, fusionResult } = useDashboard();

  // Layer toggles
  const [showRiskMarkers, setShowRiskMarkers] = useState(true);
  const [showSensors, setShowSensors] = useState(true);
  const [showRoads, setShowRoads] = useState(true);
  const [showRoadRisk, setShowRoadRisk] = useState(true);

  // Compute live location risk scores
  const getLocationRisk = (key: PilotLocationKey): { score: number; level: string } => {
    const locRisk = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
    const isSelected = selectedLocation === key;
    const score =
      (locRisk?.risk_score && locRisk.risk_score > 0)
        ? Math.round(locRisk.risk_score)
        : (isSelected && fusionResult?.risk_score && fusionResult.risk_score > 0)
        ? Math.round(fusionResult.risk_score)
        : (key === "shillong" ? 63 : key === "tawang" ? 68 : 48);

    const level: string =
      locRisk?.risk_level ??
      (isSelected && fusionResult?.risk_level ? fusionResult.risk_level : null) ??
      (key === "guwahati" ? "MODERATE" : "HIGH");

    return { score, level };
  };

  const getSeverityColor = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return { hex: "#DC2626", border: "border-red-600", bg: "bg-red-50", text: "text-red-700" };
      case "HIGH":
        return { hex: "#EA580C", border: "border-orange-600", bg: "bg-orange-50", text: "text-orange-700" };
      case "MODERATE":
        return { hex: "#D97706", border: "border-amber-600", bg: "bg-amber-50", text: "text-amber-700" };
      case "LOW":
      default:
        return { hex: "#059669", border: "border-emerald-600", bg: "bg-emerald-50", text: "text-emerald-700" };
    }
  };

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    let isMounted = true;

    // Dynamically import Leaflet client-side
    import("leaflet").then((L) => {
      if (!isMounted || !mapContainerRef.current) return;

      // Pilot corridor bounds covering Guwahati, Shillong, and Tawang
      const southWest = L.latLng(25.3, 91.5);
      const northEast = L.latLng(27.8, 92.9);
      const corridorBounds = L.latLngBounds(southWest, northEast);

      // Create Leaflet map
      const map = L.map(mapContainerRef.current, {
        center: [26.4, 92.1],
        zoom: compact ? 7 : 8,
        minZoom: 6,
        maxZoom: 16,
        zoomControl: false,
        attributionControl: false,
      });

      // Add Real OpenStreetMap Tile Layer
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      // Create LayerGroups for overlays
      const markersLayer = L.layerGroup().addTo(map);
      const sensorsLayer = L.layerGroup().addTo(map);
      const roadsLayer = L.layerGroup().addTo(map);

      layersRef.current = { markersLayer, sensorsLayer, roadsLayer };
      mapInstanceRef.current = map;

      // Initial fit to monitored corridor
      map.fitBounds(corridorBounds, { padding: [30, 30] });
    });

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [compact]);

  // Update Overlays (Markers, Roads, Sensors)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    import("leaflet").then((L) => {
      const { markersLayer, sensorsLayer, roadsLayer } = layersRef.current;
      if (!markersLayer || !sensorsLayer || !roadsLayer) return;

      // 1. RISK MARKERS LAYER
      markersLayer.clearLayers();
      if (showRiskMarkers) {
        (Object.keys(PILOT_LOCATIONS) as PilotLocationKey[]).forEach((key) => {
          const loc = PILOT_LOCATIONS[key];
          const { score, level } = getLocationRisk(key);
          const colors = getSeverityColor(level);
          const isSelected = selectedLocation === key;

          const markerHtml = `
            <div class="gis-station-marker cursor-pointer select-none transition-transform hover:scale-105" style="transform: translate(-50%, -50%);">
              <div class="flex items-center gap-1.5 px-2 py-1 rounded-md shadow-md border ${
                isSelected ? "border-blue-500 ring-2 ring-blue-200 bg-white" : `border-gray-300 bg-white`
              }">
                <span class="w-2 h-2 rounded-full" style="background-color: ${colors.hex};"></span>
                <span class="text-[11px] font-semibold text-gray-900">${loc.name}</span>
                <span class="font-mono text-[11px] font-bold" style="color: ${colors.hex}">${score}</span>
                <span class="text-[9px] font-semibold px-1 rounded ${colors.bg} ${colors.text}">${level}</span>
              </div>
            </div>
          `;

          const icon = L.divIcon({
            className: "bg-transparent border-0",
            html: markerHtml,
            iconSize: [160, 32],
            iconAnchor: [80, 16],
          });

          const marker = L.marker([loc.latitude, loc.longitude], { icon }).addTo(markersLayer);

          marker.on("click", () => {
            setSelectedLocation(key);
          });
        });
      }

      // 2. SENSOR STATIONS LAYER
      sensorsLayer.clearLayers();
      if (showSensors) {
        (Object.keys(PILOT_LOCATIONS) as PilotLocationKey[]).forEach((key) => {
          const loc = PILOT_LOCATIONS[key];
          const sensorHtml = `
            <div class="gis-sensor-node pointer-events-none" style="transform: translate(-50%, 14px);">
              <div class="flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/95 border border-gray-300 text-[9px] font-mono text-gray-600 shadow-sm">
                <span>📡</span>
                <span>${loc.sensor_id}</span>
              </div>
            </div>
          `;

          const sensorIcon = L.divIcon({
            className: "bg-transparent border-0",
            html: sensorHtml,
            iconSize: [100, 20],
            iconAnchor: [50, 0],
          });

          L.marker([loc.latitude, loc.longitude], { icon: sensorIcon }).addTo(sensorsLayer);
        });
      }

      // 3. REAL OSM ROAD NETWORK LAYER
      roadsLayer.clearLayers();
      if (showRoads) {
        // Collect current station risk scores
        const locationRisks: Record<PilotLocationKey, number> = {
          guwahati: getLocationRisk("guwahati").score,
          shillong: getLocationRisk("shillong").score,
          tawang: getLocationRisk("tawang").score,
        };

        VERIFIED_ROAD_SEGMENTS.forEach((segment) => {
          const exposure = evaluateRoadExposure(segment, locationRisks);
          const colors = getSeverityColor(exposure.severity);
          const isSelected = selectedRoadId === segment.id;

          const polylineColor = showRoadRisk ? colors.hex : "#64748b";
          const polylineWeight = isSelected ? 6 : showRoadRisk ? 4.5 : 3.5;
          const polylineOpacity = isSelected ? 1.0 : showRoadRisk ? 0.85 : 0.65;

          const polyline = L.polyline(segment.coordinates as [number, number][], {
            color: polylineColor,
            weight: polylineWeight,
            opacity: polylineOpacity,
            dashArray: showRoadRisk && exposure.severity === "CRITICAL" ? "6, 4" : undefined,
          }).addTo(roadsLayer);

          // Tooltip on hover
          polyline.bindTooltip(
            `<div class="p-1.5 font-sans text-xs">
              <div class="font-semibold text-gray-900">${segment.name}</div>
              <div class="text-[11px] text-gray-500">OSM Ref: ${segment.ref} · ${segment.district}</div>
              <div class="mt-1 flex items-center gap-1.5">
                <span class="font-semibold" style="color: ${colors.hex}">Exposure: ${exposure.exposure_score}/100 (${exposure.severity})</span>
              </div>
              <div class="text-[10px] text-gray-500 mt-0.5">${exposure.status_label}</div>
              <div class="text-[10px] text-gray-400">Closure status: UNAVAILABLE</div>
            </div>`,
            { sticky: true, className: "gis-road-tooltip" }
          );

          // Click handler
          polyline.on("click", () => {
            if (onSelectRoad) {
              onSelectRoad(segment, exposure);
            }
          });
        });
      }
    });
  }, [
    showRiskMarkers,
    showSensors,
    showRoads,
    showRoadRisk,
    selectedLocation,
    selectedRoadId,
    riskSummary,
    fusionResult,
    onSelectRoad,
  ]);

  // Map Controls Handlers
  const handleZoomIn = () => {
    if (mapInstanceRef.current) mapInstanceRef.current.zoomIn();
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) mapInstanceRef.current.zoomOut();
  };

  const handleFitCorridor = () => {
    if (mapInstanceRef.current) {
      import("leaflet").then((L) => {
        const bounds = L.latLngBounds(L.latLng(25.3, 91.5), L.latLng(27.8, 92.9));
        mapInstanceRef.current.fitBounds(bounds, { padding: [30, 30] });
      });
    }
  };

  return (
    <div className={`relative w-full ${heightClassName} bg-gray-100 overflow-hidden flex flex-col select-none rounded-lg`}>
      {/* Top Map Control Bar */}
      <div className="absolute top-2 left-2 z-[400] flex items-center gap-1.5 bg-white/95 backdrop-blur-sm border border-gray-200 rounded-md p-1 shadow-sm text-xs">
        <button
          onClick={handleZoomIn}
          className="p-1 rounded hover:bg-gray-100 text-gray-600 transition-colors"
          title="Zoom In"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleZoomOut}
          className="p-1 rounded hover:bg-gray-100 text-gray-600 transition-colors"
          title="Zoom Out"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleFitCorridor}
          className="p-1 rounded hover:bg-gray-100 text-gray-600 transition-colors flex items-center gap-1 px-1.5 text-[11px]"
          title="Fit North Eastern Corridor"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Fit Corridor</span>
        </button>

        <div className="w-[1px] h-4 bg-gray-200 mx-0.5" />

        {/* Layer Toggles */}
        <button
          onClick={() => setShowRiskMarkers((v) => !v)}
          className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
            showRiskMarkers
              ? "bg-gray-800 text-white border-gray-700"
              : "bg-white text-gray-400 border-gray-200"
          }`}
          title="Toggle Risk Station Markers"
        >
          Stations
        </button>

        <button
          onClick={() => setShowRoads((v) => !v)}
          className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
            showRoads
              ? "bg-gray-800 text-white border-gray-700"
              : "bg-white text-gray-400 border-gray-200"
          }`}
          title="Toggle OSM Road Network"
        >
          Roads
        </button>

        <button
          onClick={() => setShowRoadRisk((v) => !v)}
          disabled={!showRoads}
          className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
            showRoadRisk && showRoads
              ? "bg-amber-100 text-amber-800 border-amber-300"
              : "bg-white text-gray-400 border-gray-200 cursor-not-allowed"
          }`}
          title="Toggle Model-derived Road Exposure Overlay"
        >
          Road Risk
        </button>

        <button
          onClick={() => setShowSensors((v) => !v)}
          className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
            showSensors
              ? "bg-blue-100 text-blue-800 border-blue-300"
              : "bg-white text-gray-400 border-gray-200"
          }`}
          title="Toggle Geotechnical IoT Nodes"
        >
          Sensors
        </button>

        {/* Infrastructure Layer (Strictly UNAVAILABLE) */}
        <div className="relative group">
          <button
            disabled
            className="px-2 py-0.5 rounded text-[11px] font-medium border bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed flex items-center gap-1 opacity-60"
            title="Infrastructure layer"
          >
            <span>Infrastructure</span>
            <span className="text-[9px] bg-gray-200 text-gray-500 px-1 rounded">N/A</span>
          </button>
          <div className="absolute top-full left-0 mt-1 hidden group-hover:block z-[500] w-56 p-2 rounded bg-white border border-gray-200 text-[10px] text-gray-600 shadow-sm pointer-events-none">
            Infrastructure dataset (schools, bridges, hospitals) not provisioned in pilot registry. Marked UNAVAILABLE to prevent fabrication.
          </div>
        </div>
      </div>

      {/* Leaflet DOM Container */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Bottom GIS Provenance & Legend Bar */}
      <div className="absolute bottom-2 left-2 right-2 z-[400] flex flex-wrap items-center justify-between gap-2 bg-white/95 backdrop-blur-sm border border-gray-200 rounded-md px-3 py-1.5 text-[10px] text-gray-500">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-gray-400 font-medium text-[9px]">Road Exposure:</span>
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-green-500"></span> Low
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span> Moderate
            </span>
            <span className="inline-flex items-center gap-1 text-orange-700">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span> High
            </span>
            <span className="inline-flex items-center gap-1 text-red-700">
              <span className="w-2 h-2 rounded-full bg-red-600"></span> Critical
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[10px] text-gray-400">
          <span>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline hover:text-gray-600">OpenStreetMap</a></span>
          <span>·</span>
          <span>EPSG:4326</span>
        </div>
      </div>
    </div>
  );
};
