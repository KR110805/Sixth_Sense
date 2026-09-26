"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import "leaflet/dist/leaflet.css";
import {
  DistrictTaluka,
  DistrictIncident,
  DistrictResource,
  DistrictInfrastructure,
  DistrictMobilityCorridor,
  DistrictShelter,
  DistrictFieldReport,
} from "../../lib/districtData";
import { Google3DMap } from "../response-planning/Google3DMap";
import { CandidateRoute, DispatchedTeam, CrowdZone } from "../../lib/responseSimulationData";

interface DistrictMapProps {
  districtId: string;
  districtCoordinates: [number, number];
  talukas: DistrictTaluka[];
  incidents: DistrictIncident[];
  resources: DistrictResource[];
  infrastructure: DistrictInfrastructure[];
  corridors: DistrictMobilityCorridor[];
  shelters: DistrictShelter[];
  fieldReports: DistrictFieldReport[];
  selectedTalukaId?: string;
  onSelectIncident?: (incident: DistrictIncident) => void;
  onSelectResource?: (resource: DistrictResource) => void;
  onSelectInfrastructure?: (infra: DistrictInfrastructure) => void;
  onSelectCorridor?: (corridor: DistrictMobilityCorridor) => void;
  onSelectShelter?: (shelter: DistrictShelter) => void;
  onSelectTaluka?: (taluka: DistrictTaluka) => void;
  heightClassName?: string;
}

export const DistrictMap: React.FC<DistrictMapProps> = ({
  districtId,
  districtCoordinates,
  talukas,
  incidents,
  resources,
  infrastructure,
  corridors,
  shelters,
  fieldReports,
  selectedTalukaId,
  onSelectIncident,
  onSelectResource,
  onSelectInfrastructure,
  onSelectCorridor,
  onSelectShelter,
  onSelectTaluka,
  heightClassName = "h-full min-h-[550px]",
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const geojsonLayerRef = useRef<any>(null);

  const [viewMode, setViewMode] = useState<"2D" | "3D">("2D");
  const [timeStep, setTimeStep] = useState<string>("T+0");

  // Active layer filters
  const [layersVisibility, setLayersVisibility] = useState({
    talukas: true,
    incidents: true,
    infrastructure: true,
    resources: true,
    corridors: true,
    shelters: false,
    reports: true,
    crowd: true,
  });

  const [basemap, setBasemap] = useState<"light" | "osm">("light");
  const baseTileRef = useRef<any>(null);

  // Groups for clearing and updating
  const layersGroupRef = useRef<{
    talukas: any;
    incidents: any;
    infrastructure: any;
    resources: any;
    corridors: any;
    shelters: any;
    reports: any;
    crowd: any;
  }>({
    talukas: null,
    incidents: null,
    infrastructure: null,
    resources: null,
    corridors: null,
    shelters: null,
    reports: null,
    crowd: null,
  });

  const [mapReady, setMapReady] = useState(false);

  // Initialize Map
  useEffect(() => {
    let isMounted = true;
    let observer: ResizeObserver | null = null;

    const initMap = async () => {
      if (!mapContainerRef.current) return;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const L = await import("leaflet");

      const map = L.map(mapContainerRef.current, {
        center: districtCoordinates,
        zoom: 10,
        minZoom: 8,
        maxZoom: 16,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Clean operational base tile layer (Esri Light Gray Canvas)
      const lightTiles = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 16,
          attribution: "Esri, HERE, Garmin, © OpenStreetMap contributors",
        }
      );
      lightTiles.addTo(map);
      baseTileRef.current = lightTiles;

      // Initialize feature groups
      layersGroupRef.current = {
        talukas: L.layerGroup().addTo(map),
        incidents: L.layerGroup().addTo(map),
        infrastructure: L.layerGroup().addTo(map),
        resources: L.layerGroup().addTo(map),
        corridors: L.layerGroup().addTo(map),
        shelters: L.layerGroup().addTo(map),
        reports: L.layerGroup().addTo(map),
        crowd: L.layerGroup().addTo(map),
      };

      mapInstanceRef.current = map;
      if (isMounted) {
        setMapReady(true);
      }

      // Load district polygon from GeoJSON
      try {
        const res = await fetch("/gis/maharashtra_districts.geojson");
        if (res.ok) {
          const geoData = await res.json();
          const districtFeature = geoData.features.find(
            (f: any) => f.properties?.id?.toLowerCase() === districtId.toLowerCase()
          );

          if (districtFeature && isMounted) {
            const polygonLayer = L.geoJSON(districtFeature, {
              style: {
                color: "#1E40AF",
                weight: 2,
                dashArray: "4, 4",
                fillColor: "#3B82F6",
                fillOpacity: 0.04,
              },
            }).addTo(map);
            geojsonLayerRef.current = polygonLayer;
          }
        }
      } catch (err) {
        // Fallback gracefully
      }

      // ResizeObserver to handle panel toggles smoothly
      if (mapContainerRef.current) {
        observer = new ResizeObserver(() => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.invalidateSize();
          }
        });
        observer.observe(mapContainerRef.current);
      }
    };

    initMap();

    return () => {
      isMounted = false;
      if (observer) observer.disconnect();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [districtId]);

  // Update Features on Map
  useEffect(() => {
    const renderFeatures = async () => {
      const map = mapInstanceRef.current;
      if (!map) return;
      const L = await import("leaflet");

      const groups = layersGroupRef.current;

      // 1. TALUKAS
      groups.talukas.clearLayers();
      if (layersVisibility.talukas) {
        talukas.forEach((t) => {
          const isSelected = selectedTalukaId && selectedTalukaId.toLowerCase() === t.id.toLowerCase();
          const riskColor =
            t.riskLevel === "CRITICAL"
              ? "#DC2626"
              : t.riskLevel === "HIGH"
              ? "#EA580C"
              : t.riskLevel === "WARNING"
              ? "#D97706"
              : t.riskLevel === "ADVISORY"
              ? "#2563EB"
              : "#16A34A";

          const circle = L.circleMarker(t.coordinates, {
            radius: isSelected ? 18 : 12,
            fillColor: riskColor,
            color: isSelected ? "#171A1F" : "#FFFFFF",
            weight: isSelected ? 3 : 1.5,
            fillOpacity: isSelected ? 0.35 : 0.2,
          });

          circle.bindTooltip(
            `<div class="p-1 text-xs font-sans">
              <div class="font-bold uppercase tracking-wider font-mono">${t.name} (${t.marathiName})</div>
              <div class="text-[10px] text-[#5F6670]">Risk: <strong style="color:${riskColor}">${t.riskScore}/100 [${t.riskLevel}]</strong></div>
              <div class="text-[10px] text-[#5F6670]">Active Incidents: <strong>${t.activeIncidents}</strong> • Pop: ${t.populationApprox}</div>
            </div>`,
            { direction: "top", permanent: false, className: "custom-district-tooltip" }
          );

          circle.on("click", () => {
            if (onSelectTaluka) onSelectTaluka(t);
          });

          circle.addTo(groups.talukas);
        });
      }

      // 2. CORRIDORS / ROADS
      groups.corridors.clearLayers();
      if (layersVisibility.corridors) {
        corridors.forEach((c) => {
          const roadColor =
            c.currentStatus === "BLOCKED"
              ? "#DC2626"
              : c.currentStatus === "RESTRICTED"
              ? "#EA580C"
              : c.currentStatus === "SLOW"
              ? "#D97706"
              : "#16A34A";

          const polyline = L.polyline(c.coordinates, {
            color: roadColor,
            weight: 4,
            opacity: 0.85,
            dashArray: c.currentStatus === "RESTRICTED" ? "6, 4" : undefined,
          });

          polyline.bindTooltip(
            `<div class="p-1 text-xs font-sans">
              <div class="font-bold text-[#171A1F]">${c.corridorName}</div>
              <div class="text-[10px]">Status: <strong style="color:${roadColor}">${c.currentStatus}</strong> (${c.speedFlowKmh} km/h)</div>
              ${c.activeRestriction ? `<div class="text-[10px] text-[#DC2626] font-mono mt-0.5">${c.activeRestriction}</div>` : ""}
            </div>`,
            { sticky: true }
          );

          polyline.on("click", () => {
            if (onSelectCorridor) onSelectCorridor(c);
          });

          polyline.addTo(groups.corridors);
        });
      }

      // 3. INFRASTRUCTURE (Dams, Hospitals, Bridges, Power)
      groups.infrastructure.clearLayers();
      if (layersVisibility.infrastructure) {
        infrastructure.forEach((inf) => {
          const iconSymbol =
            inf.category === "DAM"
              ? "water_damage"
              : inf.category === "HOSPITAL"
              ? "local_hospital"
              : inf.category === "BRIDGE"
              ? "bridge"
              : "bolt";

          const bgBadge =
            inf.status === "DISCHARGE_ACTIVE" || inf.status === "CRITICAL"
              ? "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]"
              : inf.status === "RESTRICTED" || inf.status === "WARNING"
              ? "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]"
              : "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]";

          const customIcon = L.divIcon({
            html: `<div class="w-6 h-6 rounded border flex items-center justify-center shadow-xs ${bgBadge}">
                    <span class="material-symbols-outlined text-[14px]">${iconSymbol}</span>
                   </div>`,
            className: "custom-infra-marker",
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });

          const marker = L.marker(inf.coordinates, { icon: customIcon });

          marker.bindTooltip(
            `<div class="p-1 text-xs font-sans">
              <div class="font-bold text-[#171A1F] uppercase font-mono">${inf.asset}</div>
              <div class="text-[10px] text-[#5F6670] font-mono">${inf.category} • Taluka: ${inf.taluka}</div>
              <div class="text-[10px] text-[#171A1F] mt-0.5">${inf.capacityInfo}</div>
              <div class="text-[9px] font-bold mt-0.5 text-[#1E40AF]">STATUS: ${inf.status}</div>
            </div>`,
            { direction: "top" }
          );

          marker.on("click", () => {
            if (onSelectInfrastructure) onSelectInfrastructure(inf);
          });

          marker.addTo(groups.infrastructure);
        });
      }

      // 4. RESOURCES (NDRF, SDRF, Fire)
      groups.resources.clearLayers();
      if (layersVisibility.resources) {
        resources.forEach((r) => {
          const customIcon = L.divIcon({
            html: `<div class="w-6 h-6 rounded bg-[#1E40AF] border border-white text-white flex items-center justify-center shadow-md">
                    <span class="material-symbols-outlined text-[13px]">shield</span>
                   </div>`,
            className: "custom-res-marker",
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });

          const marker = L.marker(r.coordinates, { icon: customIcon });

          marker.bindTooltip(
            `<div class="p-1 text-xs font-sans">
              <div class="font-bold text-[#171A1F] font-mono">${r.unit}</div>
              <div class="text-[10px] text-[#5F6670]">${r.forceType} • ${r.totalPersonnel} Personnel (${r.deployedPersonnel} deployed)</div>
              <div class="text-[9px] font-bold text-[#16A34A] mt-0.5">READINESS: ${r.readiness}</div>
            </div>`,
            { direction: "top" }
          );

          marker.on("click", () => {
            if (onSelectResource) onSelectResource(r);
          });

          marker.addTo(groups.resources);
        });
      }

      // 5. SHELTERS
      groups.shelters.clearLayers();
      if (layersVisibility.shelters) {
        shelters.forEach((s) => {
          const customIcon = L.divIcon({
            html: `<div class="w-5 h-5 rounded-full bg-[#10B981] border border-white text-white flex items-center justify-center shadow-xs">
                    <span class="material-symbols-outlined text-[12px]">home</span>
                   </div>`,
            className: "custom-shelter-marker",
            iconSize: [20, 20],
            iconAnchor: [10, 10],
          });

          const marker = L.marker(s.coordinates, { icon: customIcon });

          marker.bindTooltip(
            `<div class="p-1 text-xs font-sans">
              <div class="font-bold text-[#171A1F]">${s.shelterName}</div>
              <div class="text-[10px] text-[#5F6670]">Capacity: ${s.capacity} (Occupied: ${s.occupied} • Avail: ${s.available})</div>
              <div class="text-[9px] font-bold text-[#10B981]">STATUS: ${s.status}</div>
            </div>`,
            { direction: "top" }
          );

          marker.on("click", () => {
            if (onSelectShelter) onSelectShelter(s);
          });

          marker.addTo(groups.shelters);
        });
      }

      // 6. FIELD REPORTS
      groups.reports.clearLayers();
      if (layersVisibility.reports) {
        fieldReports.forEach((fr) => {
          const customIcon = L.divIcon({
            html: `<div class="w-5 h-5 rounded-full bg-[#6366F1] border border-white text-white flex items-center justify-center shadow-xs">
                    <span class="material-symbols-outlined text-[11px]">visibility</span>
                   </div>`,
            className: "custom-fr-marker",
            iconSize: [20, 20],
            iconAnchor: [10, 10],
          });

          const marker = L.marker(fr.coordinates, { icon: customIcon });

          marker.bindTooltip(
            `<div class="p-1 text-xs font-sans">
              <div class="font-bold text-[#171A1F] font-mono">${fr.id} (${fr.hazard})</div>
              <div class="text-[10px] text-[#5F6670]">${fr.reporterType} • ${fr.officerName}</div>
              <div class="text-[9px] text-[#6366F1] font-bold">VERIFICATION: ${fr.verification}</div>
            </div>`,
            { direction: "top" }
          );

          marker.addTo(groups.reports);
        });
      }

      // 7. ACTIVE INCIDENTS (Pulsing ring for attention)
      groups.incidents.clearLayers();
      if (layersVisibility.incidents) {
        incidents.forEach((inc) => {
          const isCritical = inc.severity === "CRITICAL" || inc.severity === "HIGH";
          const color =
            inc.severity === "CRITICAL"
              ? "#DC2626"
              : inc.severity === "HIGH"
              ? "#EA580C"
              : inc.severity === "WARNING"
              ? "#D97706"
              : "#2563EB";

          const pulseClass = isCritical ? "animate-ping" : "";

          const customIcon = L.divIcon({
            html: `
              <div class="relative w-7 h-7 flex items-center justify-center">
                <div class="absolute inset-0 rounded-full opacity-40 ${pulseClass}" style="background-color: ${color}"></div>
                <div class="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-white shadow-md font-bold text-[10px]" style="background-color: ${color}">
                  <span class="material-symbols-outlined text-[13px]">warning</span>
                </div>
              </div>
            `,
            className: "custom-incident-marker",
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          });

          const marker = L.marker([inc.latitude, inc.longitude], { icon: customIcon });

          marker.bindTooltip(
            `<div class="p-1 text-xs font-sans max-w-[220px]">
              <div class="flex items-center justify-between gap-1 mb-0.5">
                <span class="font-mono font-bold text-[9px] px-1 py-0.2 rounded" style="background-color:${color};color:#fff">${inc.severity}</span>
                <span class="text-[9px] font-mono text-[#5F6670]">${inc.verificationStatus}</span>
              </div>
              <div class="font-bold text-[#171A1F] leading-snug">${inc.title}</div>
              <div class="text-[10px] text-[#5F6670] mt-0.5">Taluka: <strong>${inc.taluka}</strong> • Stage: <strong>${inc.stage}</strong></div>
              ${inc.escalatedToState ? `<div class="text-[9px] font-bold text-[#DC2626] font-mono mt-0.5">↑ ESCALATED TO STATE SEOC</div>` : ""}
            </div>`,
            { direction: "top", className: "custom-incident-tooltip" }
          );

          marker.on("click", () => {
            if (onSelectIncident) onSelectIncident(inc);
          });

          marker.addTo(groups.incidents);
        });
      }

      // 8. CROWD SPATIAL DENSITY POLYGONS (Pune Mountain & Transit Corridors)
      if (layersVisibility.crowd && groups.crowd) {
        const PUNE_ZONES = [
          {
            name: "Varandha Ghat Mountain Pass (SH-65)",
            taluka: "Bhor",
            poly: [[18.145, 73.61], [18.168, 73.615], [18.172, 73.655], [18.148, 73.66], [18.145, 73.61]],
            color: "#EA580C",
            level: "HIGH",
            trend: "↑ INCREASING",
            people: 1250,
            directive: "Bar commercial freight; maintain dedicated emergency lane for ambulances",
            isBottleneck: true,
            bottleneckReason: "Narrow mountain cut meets evacuation queue",
          },
          {
            name: "Bhor Town Central Bazaar & ST Terminal",
            taluka: "Bhor",
            poly: [[18.142, 73.832], [18.16, 73.834], [18.161, 73.855], [18.143, 73.853], [18.142, 73.832]],
            color: "#F59E0B",
            level: "MODERATE",
            trend: "→ STABLE",
            people: 2800,
            directive: "Home Guard deployment to divert civilian two-wheelers to bypass",
            isBottleneck: false,
          },
          {
            name: "Shirwal Interchange Gateway (NH-48)",
            taluka: "Bhor Border",
            poly: [[18.162, 73.895], [18.182, 73.897], [18.185, 73.925], [18.165, 73.923], [18.162, 73.895]],
            color: "#F59E0B",
            level: "MODERATE",
            trend: "→ STABLE",
            people: 4500,
            directive: "Clear eastern ramp for high-speed emergency relief convoys",
            isBottleneck: false,
          },
          {
            name: "Mulshi — Tamhini Ghat Fog Corridor (MH-SH-70)",
            taluka: "Mulshi",
            poly: [[18.495, 73.48], [18.545, 73.49], [18.54, 73.54], [18.49, 73.535], [18.495, 73.48]],
            color: "#EA580C",
            level: "HIGH",
            trend: "↑ INCREASING",
            people: 1600,
            directive: "Restrict tourist vehicles at Paud post; permit emergency utility only",
            isBottleneck: true,
            bottleneckReason: "Visibility < 30m with loose mud runoff",
          },
          {
            name: "Lonavala & Khandala Ghat (Bor Ghat Ridge)",
            taluka: "Maval",
            poly: [[18.735, 73.37], [18.78, 73.38], [18.775, 73.425], [18.73, 73.415], [18.735, 73.37]],
            color: "#EA580C",
            level: "HIGH",
            trend: "↑ INCREASING",
            people: 3800,
            directive: "Divert light traffic to old NH-48; clear Expressway corridor",
            isBottleneck: true,
            bottleneckReason: "Steep ghat gradient combined with expressway diversion load",
          },
          {
            name: "Alandi Indrayani Riverfront & Pilgrimage Corridor",
            taluka: "Haveli",
            poly: [[18.665, 73.882], [18.685, 73.885], [18.688, 73.91], [18.668, 73.908], [18.665, 73.882]],
            color: "#DC2626",
            level: "CRITICAL",
            trend: "↑ INCREASING",
            people: 8500,
            directive: "One-way pedestrian circulation away from riverfront causeways",
            isBottleneck: true,
            bottleneckReason: "Pedestrian density > 3.8/sqm on submerged causeways",
          },
        ];

        PUNE_ZONES.forEach((zone) => {
          const poly = L.polygon(zone.poly as any, {
            color: zone.color,
            fillColor: zone.color,
            fillOpacity: 0.22,
            weight: 2,
            dashArray: zone.isBottleneck ? "4, 4" : undefined,
          });

          poly.bindTooltip(
            `<div class="p-1 text-xs font-sans max-w-[220px]">
              <div class="flex items-center justify-between gap-1 mb-0.5">
                <span class="font-mono font-bold text-[9px] px-1 py-0.2 rounded" style="background-color:${zone.color};color:#fff">${zone.level} CROWD (SIMULATED)</span>
                <span class="text-[9px] font-mono text-[#5F6670]">${zone.trend}</span>
              </div>
              <div class="font-bold text-[#171A1F] leading-snug">${zone.name}</div>
              <div class="text-[10px] text-[#5F6670] mt-0.5">Taluka: <strong>${zone.taluka}</strong> • Est: <strong>${zone.people.toLocaleString()}</strong></div>
              ${zone.isBottleneck ? `<div class="text-[9px] font-bold text-[#EA580C] font-mono mt-0.5">⚠️ BOTTLENECK: ${zone.bottleneckReason}</div>` : ""}
              <div class="text-[9px] text-[#1E40AF] mt-0.5">Directive: ${zone.directive}</div>
            </div>`,
            { direction: "top", className: "custom-incident-tooltip" }
          );

          poly.addTo(groups.crowd);
        });
      }
    };

    renderFeatures();
  }, [
    mapReady,
    talukas,
    incidents,
    resources,
    infrastructure,
    corridors,
    shelters,
    fieldReports,
    layersVisibility,
    selectedTalukaId,
  ]);

  // Fly to selected taluka if changed
  useEffect(() => {
    if (!mapInstanceRef.current || !selectedTalukaId) return;
    const taluka = talukas.find((t) => t.id.toLowerCase() === selectedTalukaId.toLowerCase());
    if (taluka) {
      mapInstanceRef.current.flyTo(taluka.coordinates, 12, { duration: 1.2 });
    }
  }, [selectedTalukaId, talukas]);

  const toggleLayer = (key: keyof typeof layersVisibility) => {
    setLayersVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (viewMode === "3D") {
    return (
      <div className={`relative w-full ${heightClassName} overflow-hidden rounded`}>
        <Google3DMap
          candidateRoutes={[]}
          activeRouteId=""
          onSelectRoute={() => {}}
          dispatchedTeams={[]}
          crowdZones={[]}
          startLocation={{ name: "Bhor Sub-District Hospital", coords: [18.1472, 73.8441] }}
          destination={{ name: "Varandha Ghat Crest Slump", coords: [18.1567, 73.6128] }}
          isBlocked={false}
          timeStep={timeStep}
          onTimeStepChange={setTimeStep}
          onSwitchTo2D={() => setViewMode("2D")}
          heightClassName={heightClassName}
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClassName} bg-[#E5E7EB] overflow-hidden rounded border border-[#D9DDE3]`}>
      {/* Leaflet Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Floating Layer Selector Bar */}
      <div className="absolute top-2.5 left-2.5 z-[400] flex flex-wrap items-center gap-1.5 p-1 rounded bg-white/95 backdrop-blur-xs border border-[#D9DDE3] shadow-xs text-[10px] font-mono font-medium">
        {/* 2D / 3D Switcher */}
        <div className="flex items-center bg-[#F1F5F9] p-0.5 rounded border border-[#CBD5E1]">
          <button
            onClick={() => setViewMode("2D")}
            className="px-2 py-0.5 rounded font-bold transition-colors bg-[#1E40AF] text-white shadow-2xs"
            title="2D Operational GIS View"
          >
            2D
          </button>
          <button
            onClick={() => setViewMode("3D")}
            className="px-2 py-0.5 rounded font-bold transition-colors text-[#5F6670] hover:text-[#171A1F]"
            title="Switch to Google 3D Terrain Mode"
          >
            3D
          </button>
        </div>

        <span className="text-[#5F6670] uppercase px-1 font-bold">LAYERS:</span>

        <button
          onClick={() => toggleLayer("crowd")}
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            layersVisibility.crowd
              ? "bg-[#FEF3C7] text-[#D97706] font-bold border border-[#FDE68A]"
              : "bg-white text-[#5F6670] border border-[#D9DDE3]"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
          CROWD (SPATIAL)
        </button>

        <button
          onClick={() => toggleLayer("incidents")}
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            layersVisibility.incidents
              ? "bg-[#FEE2E2] text-[#DC2626] font-bold border border-[#FECACA]"
              : "bg-white text-[#5F6670] border border-[#D9DDE3]"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]"></span>
          INCIDENTS ({incidents.length})
        </button>

        <button
          onClick={() => toggleLayer("infrastructure")}
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            layersVisibility.infrastructure
              ? "bg-[#EFF6FF] text-[#1E40AF] font-bold border border-[#BFDBFE]"
              : "bg-white text-[#5F6670] border border-[#D9DDE3]"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#1E40AF]"></span>
          INFRA ({infrastructure.length})
        </button>

        <button
          onClick={() => toggleLayer("corridors")}
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            layersVisibility.corridors
              ? "bg-[#FEF3C7] text-[#D97706] font-bold border border-[#FDE68A]"
              : "bg-white text-[#5F6670] border border-[#D9DDE3]"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
          ROADS ({corridors.length})
        </button>

        <button
          onClick={() => toggleLayer("resources")}
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            layersVisibility.resources
              ? "bg-[#DCFCE7] text-[#16A34A] font-bold border border-[#BBF7D0]"
              : "bg-white text-[#5F6670] border border-[#D9DDE3]"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
          FORCES ({resources.length})
        </button>

        <button
          onClick={() => toggleLayer("reports")}
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            layersVisibility.reports
              ? "bg-[#EEF2FF] text-[#4F46E5] font-bold border border-[#C7D2FE]"
              : "bg-white text-[#5F6670] border border-[#D9DDE3]"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5]"></span>
          REPORTS ({fieldReports.length})
        </button>

        <button
          onClick={() => toggleLayer("shelters")}
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            layersVisibility.shelters
              ? "bg-[#ECFDF5] text-[#059669] font-bold border border-[#A7F3D0]"
              : "bg-white text-[#5F6670] border border-[#D9DDE3]"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#059669]"></span>
          SHELTERS ({shelters.length})
        </button>

        <button
          onClick={() => toggleLayer("talukas")}
          className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
            layersVisibility.talukas
              ? "bg-[#F3F4F6] text-[#374151] font-bold border border-[#D1D5DB]"
              : "bg-white text-[#5F6670] border border-[#D9DDE3]"
          }`}
        >
          TALUKAS ({talukas.length})
        </button>
      </div>

      {/* Map Reset & View extent button */}
      <div className="absolute bottom-2.5 left-2.5 z-[400] flex items-center gap-2">
        <button
          onClick={() => {
            if (mapInstanceRef.current) {
              mapInstanceRef.current.flyTo(districtCoordinates, 10);
            }
          }}
          className="px-2 py-1 rounded bg-white/95 border border-[#D9DDE3] text-[#171A1F] text-[10px] font-mono font-bold hover:bg-[#F5F6F8] shadow-xs flex items-center gap-1"
          title="Reset zoom to Pune District extent"
        >
          <span className="material-symbols-outlined text-[13px]">my_location</span>
          PUNE EXTENT
        </button>
      </div>
    </div>
  );
};
