"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import "leaflet/dist/leaflet.css";
import {
  CandidateRoute,
  DispatchedTeam,
  CrowdHotspot,
  CrowdZone,
} from "../../lib/responseSimulationData";
import { Google3DMap } from "./Google3DMap";

interface SimulationMapProps {
  candidateRoutes: CandidateRoute[];
  activeRouteId: string;
  onSelectRoute: (routeId: string) => void;
  dispatchedTeams: DispatchedTeam[];
  crowdHotspots: CrowdHotspot[];
  crowdZones?: CrowdZone[];
  startLocation: { name: string; coords: [number, number] };
  destination: { name: string; coords: [number, number] };
  isBlocked: boolean;
  heightClassName?: string;
}

const GHAT_PRESETS = [
  { id: "varandha", name: "Varandha Ghat (SH-65)", coords: [18.155, 73.635] as [number, number], zoom: 12 },
  { id: "bhor", name: "Bhor Central", coords: [18.151, 73.843] as [number, number], zoom: 13 },
  { id: "mulshi", name: "Mulshi — Tamhini", coords: [18.52, 73.51] as [number, number], zoom: 12 },
  { id: "lonavala", name: "Lonavala — Khandala", coords: [18.755, 73.395] as [number, number], zoom: 12 },
];

export const SimulationMap: React.FC<SimulationMapProps> = ({
  candidateRoutes,
  activeRouteId,
  onSelectRoute,
  dispatchedTeams,
  crowdHotspots,
  crowdZones = [],
  startLocation,
  destination,
  isBlocked,
  heightClassName = "h-full",
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const layersRef = useRef<{
    routes: any;
    teams: any;
    crowd: any;
    markers: any;
  }>({
    routes: null,
    teams: null,
    crowd: null,
    markers: null,
  });

  const [mapReady, setMapReady] = useState(false);
  const [viewMode, setViewMode] = useState<"2D" | "3D">("2D");
  const [timeStep, setTimeStep] = useState<string>("T+0");
  const [layersVisibility, setLayersVisibility] = useState({
    routes: true,
    teams: true,
    crowd: true,
    labels: true,
  });

  // Initialize Leaflet Map for 2D Mode
  useEffect(() => {
    if (viewMode !== "2D") return;

    let isMounted = true;
    const initMap = async () => {
      if (!mapContainerRef.current) return;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const L = await import("leaflet");

      const map = L.map(mapContainerRef.current, {
        center: [18.32, 73.80], // Centered between Bhor, Velhe, and Pune DEOC
        zoom: 10,
        minZoom: 8,
        maxZoom: 16,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Clean Light Gray Canvas tile layer (Esri Light Gray Base - No API key, clean)
      const tiles = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 16,
          attribution: "Esri, HERE, Garmin, © OpenStreetMap contributors",
        }
      );
      tiles.addTo(map);

      layersRef.current = {
        routes: L.layerGroup().addTo(map),
        teams: L.layerGroup().addTo(map),
        crowd: L.layerGroup().addTo(map),
        markers: L.layerGroup().addTo(map),
      };

      mapInstanceRef.current = map;
      if (isMounted) setMapReady(true);
      renderFeatures(map);

      // Responsive ResizeObserver
      if (mapContainerRef.current) {
        resizeObserverRef.current = new ResizeObserver(() => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.invalidateSize();
          }
        });
        resizeObserverRef.current.observe(mapContainerRef.current);
      }

      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      }, 200);
    };

    initMap();

    return () => {
      isMounted = false;
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [viewMode]);

  // Render Map Features (2D Leaflet)
  const renderFeatures = useCallback(async (explicitMap?: any) => {
    const map = explicitMap || mapInstanceRef.current;
    if (!map || viewMode !== "2D") {
      return;
    }

    const L = await import("leaflet");
    const { routes: routesLayer, teams: teamsLayer, crowd: crowdLayer, markers: markersLayer } = layersRef.current;

    if (!routesLayer || !teamsLayer || !crowdLayer || !markersLayer) {
      return;
    }

    routesLayer.clearLayers();
    teamsLayer.clearLayers();
    crowdLayer.clearLayers();
    markersLayer.clearLayers();

    // 1. RENDER CANDIDATE ROUTES
    if (layersVisibility.routes && candidateRoutes) {
      candidateRoutes.forEach((route) => {
        const isActive = route.id === activeRouteId;
        const isRouteBlocked = route.is_blocked;

        const polyline = L.polyline(route.waypoints, {
          color: isRouteBlocked ? "#DC2626" : isActive ? route.route_color : "#94A3B8",
          weight: isActive ? 6 : 3.5,
          opacity: isActive ? 0.95 : 0.65,
          dashArray: isRouteBlocked ? "4, 6" : route.dash_pattern || undefined,
        });

        polyline.bindPopup(`
          <div style="font-family: inherit; font-size: 11px; min-width: 220px;">
            <div style="font-size: 9px; font-weight: 700; color: #5F6670; text-transform: uppercase;">${route.label}</div>
            <div style="font-size: 13px; font-weight: 700; color: #171A1F; margin: 2px 0;">${route.name}</div>
            <div style="display: flex; gap: 8px; margin: 4px 0; font-family: monospace;">
              <span><strong>Dist:</strong> ${route.distance_km} km</span>
              <span><strong>ETA:</strong> ${route.is_blocked ? "BLOCKED" : route.eta_minutes + " min"}</span>
              <span><strong>Risk:</strong> ${route.risk_score}/100</span>
            </div>
            <div style="font-size: 10px; color: ${route.is_blocked ? '#DC2626' : '#5F6670'}; padding: 4px; background: #F5F6F8; border-radius: 4px;">
              ${route.hazard_exposure_summary}
            </div>
          </div>
        `);

        polyline.on("click", () => {
          onSelectRoute(route.id);
        });

        polyline.addTo(routesLayer);

        // If blocked, render a prominent roadblock marker on the blocked segment
        if (isRouteBlocked && route.waypoints.length > 2) {
          const midIndex = Math.floor(route.waypoints.length / 2);
          const midCoord = route.waypoints[midIndex];

          const blockIcon = L.divIcon({
            className: "custom-blockage-icon",
            html: `
              <div style="background: #DC2626; color: white; width: 26px; height: 26px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3); font-weight: bold; font-size: 13px;">
                ✕
              </div>
            `,
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          });

          const blockMarker = L.marker(midCoord, { icon: blockIcon });
          blockMarker.bindPopup(`
            <div style="font-family: inherit; font-size: 11px;">
              <div style="font-size: 10px; font-weight: bold; color: #DC2626; text-transform: uppercase;">Active Corridor Failure</div>
              <div style="font-size: 12px; font-weight: bold; margin-top: 2px;">${route.name}</div>
              <div style="font-size: 11px; color: #5F6670; margin-top: 4px;">Route passage obstructed. All convoys rerouted to verified alternate bypass.</div>
            </div>
          `);
          blockMarker.addTo(routesLayer);
        }
      });
    }

    // 2. RENDER CROWD SPATIAL POLYGONS (Primary Geographic Area Highlighting)
    if (layersVisibility.crowd) {
      if (crowdZones && crowdZones.length > 0) {
        crowdZones.forEach((zone) => {
          // Dynamic time slice data if available
          const slice = zone.time_slices?.[timeStep];
          const densityLvl = slice ? slice.density_level : zone.density_level;
          const peopleEst = slice ? slice.estimated_people : zone.estimated_people;
          const densityVal = slice ? slice.density_per_sq_m : zone.density_per_sq_m;

          const color =
            densityLvl === "CRITICAL"
              ? "#DC2626"
              : densityLvl === "HIGH"
              ? "#EA580C"
              : densityLvl === "MODERATE"
              ? "#F59E0B"
              : "#10B981";

          const fillOpacity =
            densityLvl === "CRITICAL"
              ? 0.32
              : densityLvl === "HIGH"
              ? 0.25
              : densityLvl === "MODERATE"
              ? 0.18
              : 0.12;

          const polygon = L.polygon(zone.polygon, {
            color: color,
            fillColor: color,
            fillOpacity: fillOpacity,
            weight: 2,
            dashArray: zone.is_bottleneck ? "4, 4" : undefined,
          });

          const trendIcon =
            zone.trend === "INCREASING" ? "↑" : zone.trend === "DECREASING" ? "↓" : "→";

          polygon.bindPopup(`
            <div style="font-family: inherit; font-size: 11px; min-width: 240px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
                <span style="font-size: 9px; font-weight: 700; color: ${color}; text-transform: uppercase;">
                  ${densityLvl} CROWD DENSITY (SIMULATED • ${timeStep})
                </span>
                <span style="font-size: 9px; font-weight: 700; font-family: monospace; background: #E2E8F0; padding: 1px 4px; border-radius: 2px;">
                  ${trendIcon} ${zone.trend}
                </span>
              </div>
              <div style="font-size: 13px; font-weight: 700; margin: 2px 0;">${zone.name}</div>
              <div style="font-size: 10px; color: #5F6670;">Taluka: ${zone.taluka} • Elev: ${zone.elevation_m}m ASL</div>
              <div style="font-family: monospace; font-size: 11px; color: #171A1F; margin: 4px 0; padding: 4px; background: #F8FAFC; border-radius: 4px; border: 1px solid #E2E8F0;">
                <div>Est. Population: <strong>${peopleEst.toLocaleString()}</strong> persons</div>
                <div>Spatial Density: <strong>${densityVal}</strong> / m²</div>
              </div>
              ${
                zone.is_bottleneck
                  ? `<div style="font-size: 10px; color: #B45309; padding: 4px; background: #FEF3C7; border-radius: 4px; margin-top: 4px; border: 1px solid #FDE68A;">
                      <strong>BOTTLENECK ALERT:</strong> ${zone.bottleneck_reason || "Corridor capacity exceeded"}
                    </div>`
                  : ""
              }
              <div style="font-size: 10px; color: #1E40AF; margin-top: 4px; padding: 4px; background: #EFF6FF; border-radius: 4px;">
                <strong>Directive:</strong> ${zone.recommended_action}
              </div>
              <div style="font-size: 9px; color: #94A3B8; margin-top: 4px; font-family: monospace;">
                Source: ${zone.source} • Confidence: ${zone.confidence}
              </div>
            </div>
          `);

          polygon.addTo(crowdLayer);
        });
      }

      // Hotspot circle markers for local focal points
      crowdHotspots.forEach((spot) => {
        const color =
          spot.density_level === "CRITICAL"
            ? "#DC2626"
            : spot.density_level === "HIGH"
            ? "#EA580C"
            : "#D97706";

        const circle = L.circle(spot.coords, {
          radius: spot.radius_meters,
          color: color,
          fillColor: color,
          fillOpacity: 0.16,
          weight: 1.5,
          dashArray: "3, 3",
        });

        circle.bindPopup(`
          <div style="font-family: inherit; font-size: 11px; min-width: 200px;">
            <div style="font-size: 9px; font-weight: 700; color: ${color}; text-transform: uppercase;">
              ${spot.density_level} CROWD POINT (SIMULATED)
            </div>
            <div style="font-size: 12px; font-weight: 700; margin: 2px 0;">${spot.name}</div>
            <div style="font-family: monospace; font-size: 11px; color: #5F6670;">
              Est. Persons: <strong>${spot.estimated_people.toLocaleString()}</strong> • Penalty: +${spot.density_penalty}
            </div>
            <div style="font-size: 10px; color: #171A1F; margin-top: 4px; padding: 4px; background: #FEF3C7; border-radius: 4px;">
              <strong>Directive:</strong> ${spot.recommended_action}
            </div>
          </div>
        `);

        circle.addTo(crowdLayer);
      });
    }

    // 3. RENDER DISPATCHED RESPONSE FORCES
    if (layersVisibility.teams) {
      dispatchedTeams.forEach((team) => {
        if (team.route_coords && team.route_coords.length > 1) {
          const teamLine = L.polyline(team.route_coords, {
            color: team.agency === "NDRF" ? "#EA580C" : team.agency === "SDRF" ? "#1E40AF" : "#059669",
            weight: 2.5,
            opacity: 0.7,
            dashArray: "3, 5",
          });
          teamLine.bindPopup(`
            <div style="font-family: inherit; font-size: 11px;">
              <strong>${team.team_name}</strong> (${team.agency})<br/>
              Dispatch Route • Distance: ${team.distance_km} km • ETA: ${team.eta_minutes} min
            </div>
          `);
          teamLine.addTo(teamsLayer);
        }

        const teamBadgeColor =
          team.agency === "NDRF" ? "#EA580C" : team.agency === "SDRF" ? "#1E40AF" : "#16A34A";

        const teamIcon = L.divIcon({
          className: "custom-team-icon",
          html: `
            <div style="background: white; border: 2px solid ${teamBadgeColor}; color: ${teamBadgeColor}; padding: 2px 6px; border-radius: 12px; font-weight: 700; font-size: 9px; font-family: monospace; box-shadow: 0 2px 4px rgba(0,0,0,0.2); white-space: nowrap; display: flex; align-items: center; gap: 3px;">
              <span style="width: 6px; height: 6px; border-radius: 50%; background: ${teamBadgeColor};"></span>
              ${team.agency} (${team.eta_minutes}m)
            </div>
          `,
          iconSize: [80, 22],
          iconAnchor: [40, 11],
        });

        const teamMarker = L.marker(team.base_coords, { icon: teamIcon });
        teamMarker.bindPopup(`
          <div style="font-family: inherit; font-size: 11px; min-width: 220px;">
            <div style="font-size: 9px; font-weight: 700; color: ${teamBadgeColor}; text-transform: uppercase;">
              ${team.role.replace(/_/g, " ")} • ${team.status}
            </div>
            <div style="font-size: 12px; font-weight: 700; margin: 2px 0;">${team.team_name}</div>
            <div style="font-size: 10px; color: #5F6670;">Base: ${team.base_name}</div>
            <div style="font-family: monospace; font-size: 10px; margin: 4px 0;">
              Strength: <strong>${team.personnel_count} personnel</strong> • Dist: <strong>${team.distance_km} km</strong>
            </div>
            <div style="font-size: 10px; padding: 4px; background: #EFF6FF; border-radius: 4px; color: #1E40AF;">
              <strong>Justification:</strong> ${team.why_this_team.selection_reason}
            </div>
          </div>
        `);
        teamMarker.addTo(teamsLayer);
      });
    }

    // 4. RENDER START & DESTINATION TERMINALS
    const startIcon = L.divIcon({
      className: "custom-terminal-start",
      html: `
        <div style="background: #10B981; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3); font-weight: bold; font-size: 12px;">
          A
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const startMarker = L.marker(startLocation.coords, { icon: startIcon });
    startMarker.bindPopup(`
      <div style="font-family: inherit; font-size: 11px;">
        <div style="font-size: 9px; font-weight: 700; color: #10B981; text-transform: uppercase;">Start / Evacuation Staging</div>
        <div style="font-size: 12px; font-weight: 700; margin-top: 2px;">${startLocation.name}</div>
      </div>
    `);
    startMarker.addTo(markersLayer);

    const destIcon = L.divIcon({
      className: "custom-terminal-dest",
      html: `
        <div style="background: #DC2626; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3); font-weight: bold; font-size: 12px;">
          B
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const destMarker = L.marker(destination.coords, { icon: destIcon });
    destMarker.bindPopup(`
      <div style="font-family: inherit; font-size: 11px;">
        <div style="font-size: 9px; font-weight: 700; color: #DC2626; text-transform: uppercase;">Destination / Target Zone</div>
        <div style="font-size: 12px; font-weight: 700; margin-top: 2px;">${destination.name}</div>
      </div>
    `);
    destMarker.addTo(markersLayer);

    map.invalidateSize();
  }, [
    viewMode,
    candidateRoutes,
    activeRouteId,
    dispatchedTeams,
    crowdHotspots,
    crowdZones,
    timeStep,
    startLocation,
    destination,
    isBlocked,
    layersVisibility,
    onSelectRoute,
  ]);

  useEffect(() => {
    if (mapReady && viewMode === "2D") {
      renderFeatures();
    }
  }, [mapReady, renderFeatures, viewMode]);

  const toggleLayer = (layer: keyof typeof layersVisibility) => {
    setLayersVisibility((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const flyToPreset = (coords: [number, number], zoom: number) => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo(coords, zoom, { duration: 1.0 });
  };

  const resetView = () => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.flyTo([18.32, 73.80], 10, { duration: 0.8 });
  };

  // If 3D view is active, render the Google 3D component with smooth transition
  if (viewMode === "3D") {
    return (
      <div className={`relative w-full ${heightClassName} overflow-hidden rounded`}>
        <Google3DMap
          candidateRoutes={candidateRoutes}
          activeRouteId={activeRouteId}
          onSelectRoute={onSelectRoute}
          dispatchedTeams={dispatchedTeams}
          crowdZones={crowdZones}
          startLocation={startLocation}
          destination={destination}
          isBlocked={isBlocked}
          timeStep={timeStep}
          onTimeStepChange={setTimeStep}
          onSwitchTo2D={() => setViewMode("2D")}
          heightClassName={heightClassName}
        />
      </div>
    );
  }

  // Otherwise render 2D Leaflet GIS
  return (
    <div className={`relative w-full ${heightClassName} bg-[#E5E7EB] overflow-hidden rounded border border-[#D9DDE3]`}>
      {/* 2D Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Top Floating Control Strip */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-[400] flex flex-wrap items-center justify-between gap-1.5 p-1 rounded bg-white/95 backdrop-blur-xs border border-[#D9DDE3] shadow-xs text-[10px] font-mono">
        {/* Left: 2D/3D Mode & Layer Toggles */}
        <div className="flex items-center gap-1.5 flex-wrap">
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
              title="Switch to 3D Terrain Mode"
            >
              3D
            </button>
          </div>

          <span className="text-[#5F6670] uppercase px-1 font-bold">LAYERS:</span>

          <button
            onClick={() => toggleLayer("routes")}
            className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
              layersVisibility.routes
                ? "bg-[#EFF6FF] text-[#1E40AF] font-bold border border-[#BFDBFE]"
                : "bg-white text-[#5F6670] border border-[#D9DDE3]"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>
            ROUTES ({candidateRoutes.length})
          </button>

          <button
            onClick={() => toggleLayer("teams")}
            className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
              layersVisibility.teams
                ? "bg-[#EFF6FF] text-[#1E40AF] font-bold border border-[#BFDBFE]"
                : "bg-white text-[#5F6670] border border-[#D9DDE3]"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#1E40AF]"></span>
            TEAMS ({dispatchedTeams.length})
          </button>

          <button
            onClick={() => toggleLayer("crowd")}
            className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
              layersVisibility.crowd
                ? "bg-[#FEF3C7] text-[#D97706] font-bold border border-[#FDE68A]"
                : "bg-white text-[#5F6670] border border-[#D9DDE3]"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
            CROWD ({crowdZones.length || crowdHotspots.length})
          </button>
        </div>

        {/* Right: Ghat Presets & Reset */}
        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-[#5F6670] uppercase px-1 font-bold hidden md:inline">GHATS:</span>
          {GHAT_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => flyToPreset(p.coords, p.zoom)}
              className="px-1.5 py-0.5 rounded bg-white hover:bg-[#F5F6F8] text-[#171A1F] border border-[#D9DDE3] transition-colors"
              title={`Zoom to ${p.name}`}
            >
              {p.id.toUpperCase()}
            </button>
          ))}

          <button
            onClick={resetView}
            className="px-1.5 py-0.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#171A1F] font-bold border border-[#CBD5E1] transition-colors"
            title="Reset Map View"
          >
            RESET
          </button>
        </div>
      </div>

      {/* Bottom Floating Time Slider & Legend Bar */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-[400] p-1.5 rounded bg-white/95 backdrop-blur-xs border border-[#D9DDE3] shadow-xs text-[10px] font-mono flex flex-wrap items-center justify-between gap-2">
        {/* Time Slider */}
        <div className="flex items-center gap-1.5">
          <span className="text-[#5F6670] uppercase font-bold">TIME (SIMULATION):</span>
          <div className="flex items-center bg-[#F1F5F9] p-0.5 rounded border border-[#CBD5E1]">
            {["T+0", "T+15", "T+30", "T+45", "T+60"].map((step) => (
              <button
                key={step}
                onClick={() => setTimeStep(step)}
                className={`px-1.5 py-0.5 rounded font-bold transition-colors ${
                  timeStep === step
                    ? "bg-[#1E40AF] text-white"
                    : "text-[#5F6670] hover:text-[#171A1F]"
                }`}
              >
                {step}
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#10B981] inline-block"></span>
            <span>LOW</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#F59E0B] inline-block"></span>
            <span>MODERATE</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#EA580C] inline-block"></span>
            <span>HIGH</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#DC2626] inline-block"></span>
            <span>CRITICAL</span>
          </div>
          <div className="h-3 w-px bg-[#D9DDE3]" />
          <span className="text-[#5F6670]">↑ INC • → STBL • ↓ DEC</span>
        </div>
      </div>
    </div>
  );
};
