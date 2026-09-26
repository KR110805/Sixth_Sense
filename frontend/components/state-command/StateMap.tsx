"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import "leaflet/dist/leaflet.css";
import { useDashboard } from "../dashboard/DashboardContext";
import {
  MAHARASHTRA_CENTER,
  MAHARASHTRA_BOUNDS,
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_CORRIDORS,
  MAHARASHTRA_INFRASTRUCTURE,
  MAHARASHTRA_RESPONSE_FORCES,
  MAHARASHTRA_INCIDENTS,
  MAHARASHTRA_FIELD_REPORTS,
  MaharashtraDistrict,
  MaharashtraCorridor,
  MaharashtraIncident,
} from "../../lib/maharashtraData";
import { StateDistrictRecord, OperationalIncident, STATE_DISTRICTS } from "../../lib/stateCommandData";
import { StateMapControls } from "./StateMapControls";
import { StateMapLegend } from "./StateMapLegend";

interface StateMapProps {
  onSelectDistrict?: (district: StateDistrictRecord) => void;
  onSelectIncident?: (incident: OperationalIncident) => void;
  onSelectRoad?: (corridor: MaharashtraCorridor) => void;
  heightClassName?: string;
}

export const StateMap: React.FC<StateMapProps> = ({
  onSelectDistrict,
  onSelectIncident,
  onSelectRoad,
  heightClassName = "h-full min-h-[500px]",
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const baseTileLayerRef = useRef<any>(null);
  const [basemapType, setBasemapType] = useState<"light" | "osm">("light");

  const layersRef = useRef<{
    districtsLayer: any;
    incidentsLayer: any;
    roadsLayer: any;
    infraLayer: any;
    resourcesLayer: any;
    sheltersLayer: any;
    reportsLayer: any;
    crowdLayer: any;
  }>({
    districtsLayer: null,
    incidentsLayer: null,
    roadsLayer: null,
    infraLayer: null,
    resourcesLayer: null,
    sheltersLayer: null,
    reportsLayer: null,
    crowdLayer: null,
  });

  const {
    selectedDistrict,
    setSelectedDistrict,
    selectedIncidentId,
    setSelectedIncidentId,
    mapLayers,
  } = useDashboard();

  // 1. Initialize Leaflet Map for Maharashtra
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    let isMounted = true;

    import("leaflet").then((L) => {
      if (!isMounted || !mapContainerRef.current) return;

      // Fix default Leaflet icon paths
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const southWest = L.latLng(MAHARASHTRA_BOUNDS[0][0], MAHARASHTRA_BOUNDS[0][1]);
      const northEast = L.latLng(MAHARASHTRA_BOUNDS[1][0], MAHARASHTRA_BOUNDS[1][1]);
      const stateBounds = L.latLngBounds(southWest, northEast);

      const map = L.map(mapContainerRef.current, {
        center: MAHARASHTRA_CENTER,
        zoom: 7,
        minZoom: 6,
        maxZoom: 18,
        zoomControl: false,
        attributionControl: false,
      });

      // Legitimate, unwatermarked GIS basemap: Esri World Light Gray Base (No API key, no watermark)
      const baseLayer = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 16,
          attribution: "Esri, HERE, Garmin, © OpenStreetMap contributors",
        }
      ).addTo(map);

      baseTileLayerRef.current = baseLayer;

      // Scale control at bottom left
      L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);

      // Attribution control
      L.control
        .attribution({
          position: "bottomright",
          prefix: false,
        })
        .addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> • Maharashtra SEOC')
        .addTo(map);

      // Fit Maharashtra boundary cleanly with padding
      map.fitBounds(stateBounds, { padding: [20, 20] });

      // Initialize Feature Layers
      layersRef.current.districtsLayer = L.layerGroup().addTo(map);
      layersRef.current.roadsLayer = L.layerGroup().addTo(map);
      layersRef.current.infraLayer = L.layerGroup().addTo(map);
      layersRef.current.sheltersLayer = L.layerGroup().addTo(map);
      layersRef.current.resourcesLayer = L.layerGroup().addTo(map);
      layersRef.current.incidentsLayer = L.layerGroup().addTo(map);
      layersRef.current.reportsLayer = L.layerGroup().addTo(map);
      layersRef.current.crowdLayer = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;

      // Re-render markers on zoom change to handle clustering
      map.on("zoomend", () => {
        renderMapLayers(map, L);
      });

      renderMapLayers(map, L);

      // Robust ResizeObserver: eliminates gray tile strips immediately on any container width shift
      if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
        const resizeObserver = new ResizeObserver(() => {
          map.invalidateSize();
        });
        resizeObserver.observe(mapContainerRef.current);
        (map as any)._customResizeObserver = resizeObserver;
      }
    });

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        if ((mapInstanceRef.current as any)._customResizeObserver) {
          (mapInstanceRef.current as any)._customResizeObserver.disconnect();
        }
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. Basemap Switcher Handler
  const handleToggleBasemap = useCallback(() => {
    if (!mapInstanceRef.current) return;
    import("leaflet").then((L) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      if (baseTileLayerRef.current) {
        map.removeLayer(baseTileLayerRef.current);
      }

      if (basemapType === "light") {
        // Switch to OSM Standard Street Map
        const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap contributors",
        }).addTo(map);
        baseTileLayerRef.current = osm;
        setBasemapType("osm");
      } else {
        // Switch back to Esri Light Gray Canvas
        const esri = L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
          {
            maxZoom: 16,
            attribution: "Esri, HERE, Garmin, © OpenStreetMap contributors",
          }
        ).addTo(map);
        baseTileLayerRef.current = esri;
        setBasemapType("light");
      }
    });
  }, [basemapType]);

  // 3. Render Geographic Layers & Incident Clustering
  const renderMapLayers = useCallback((map: any, L: any) => {
    if (!map || !L) return;

    // Clear existing layer contents
    Object.values(layersRef.current).forEach((layer) => {
      if (layer) layer.clearLayers();
    });

    const currentZoom = map.getZoom();

    // --- A. ROADS & EXPRESSWAYS LAYER ---
    if (mapLayers.roads && layersRef.current.roadsLayer) {
      MAHARASHTRA_CORRIDORS.forEach((corridor) => {
        const latLngs = corridor.coordinates.map((c) => [c[0], c[1]] as [number, number]);
        const isConstrained = corridor.status !== "NORMAL";
        const color = corridor.routeType === "EXPRESSWAY"
          ? "#1E40AF"
          : isConstrained
          ? "#D97706"
          : "#64748B";

        const polyline = L.polyline(latLngs, {
          color,
          weight: corridor.routeType === "EXPRESSWAY" ? 3.5 : isConstrained ? 3 : 2,
          opacity: 0.85,
          dashArray: corridor.routeType === "GHAT_CORRIDOR" ? "4, 6" : undefined,
        });

        polyline.bindPopup(`
          <div style="font-family: inherit; min-width: 220px; font-size: 11px;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
              <span style="font-size: 9px; font-weight: 700; color: #5F6670; text-transform: uppercase;">${corridor.routeType}</span>
              <span style="font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: ${isConstrained ? '#FEF3C7' : '#DCFCE7'}; color: ${isConstrained ? '#D97706' : '#16A34A'};">
                ${corridor.status}
              </span>
            </div>
            <div style="font-size: 13px; font-weight: 700; color: #171A1F; line-height: 1.2;">${corridor.name}</div>
            <div style="font-size: 11px; color: #5F6670; margin-top: 4px;"><strong>Connects:</strong> ${corridor.connects}</div>
            <div style="font-size: 11px; color: #5F6670; margin-top: 2px;"><strong>Speed:</strong> ${corridor.averageSpeedKmph} km/h • ${corridor.lengthKm} km</div>
            ${corridor.activeRestriction ? `<div style="font-size: 10px; color: #D97706; margin-top: 4px; padding: 4px; background: #FEF3C7; border-radius: 4px;">⚠️ ${corridor.activeRestriction}</div>` : ""}
          </div>
        `);

        polyline.on("click", () => {
          onSelectRoad?.(corridor);
        });

        polyline.addTo(layersRef.current.roadsLayer);
      });
    }

    // --- B. 36 MAHARASHTRA DISTRICTS LAYER ---
    if (mapLayers.districts && layersRef.current.districtsLayer) {
      MAHARASHTRA_DISTRICTS.forEach((district) => {
        const isSelected = selectedDistrict === district.id;

        const getRiskColor = (level: string) => {
          switch (level) {
            case "CRITICAL": return "#DC2626";
            case "HIGH": return "#EA580C";
            case "WARNING": return "#D97706";
            case "ADVISORY": return "#2563EB";
            default: return "#16A34A";
          }
        };

        const color = getRiskColor(district.riskLevel);

        const marker = L.circleMarker(district.coordinates, {
          radius: isSelected ? 8 : 5.5,
          fillColor: color,
          color: isSelected ? "#1E40AF" : "#FFFFFF",
          weight: isSelected ? 2.5 : 1.2,
          fillOpacity: 0.9,
        });

        const isPermanent = isSelected || (currentZoom > 7 && district.riskScore >= 70);

        marker.bindTooltip(
          `<span style="font-weight: 600; font-size: 11px; color: #171A1F;">${district.name}</span> <span style="font-size: 10px; color: ${color}; font-weight: bold;">(${district.riskScore})</span>`,
          {
            permanent: isPermanent,
            direction: "top",
            offset: [0, -6],
            className: "border border-slate-300 shadow-xs bg-white text-slate-800 px-1.5 py-0.5 rounded text-[11px]",
          }
        );

        marker.bindPopup(`
          <div style="font-family: inherit; min-width: 230px; font-size: 11px;">
            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #E2E8F0; padding-bottom: 4px; margin-bottom: 6px;">
              <div>
                <div style="font-size: 13px; font-weight: 700; color: #171A1F;">${district.name}</div>
                <div style="font-size: 10px; color: #5F6670;">${district.marathiName} • ${district.division} Div.</div>
              </div>
              <div style="text-align: right;">
                <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: ${color}20; color: ${color}; border: 1px solid ${color}40;">
                  ${district.riskLevel} (${district.riskScore})
                </span>
              </div>
            </div>
            <div style="font-size: 11px; color: #5F6670; line-height: 1.4;">
              <div><strong>Primary Hazards:</strong> ${district.primaryHazards.join(", ")}</div>
              <div><strong>Road Access:</strong> ${district.roadAccess}</div>
              <div><strong>Response Force:</strong> ${district.assignedSDRFForce}</div>
              <div style="margin-top: 4px; font-size: 10px; color: #1E40AF;"><strong>Key Driver:</strong> ${district.primaryRiskDriver}</div>
            </div>
          </div>
        `);

        marker.on("click", () => {
          setSelectedDistrict(district.id);
          const match = STATE_DISTRICTS.find((d) => d.id === district.id);
          if (match) {
            onSelectDistrict?.(match);
          }
        });

        marker.addTo(layersRef.current.districtsLayer);
      });
    }

    // --- C. INCIDENTS LAYER WITH SPATIAL CLUSTERING (Sections 13 & 47) ---
    if (mapLayers.incidents && layersRef.current.incidentsLayer) {
      if (currentZoom <= 8) {
        // Cluster nearby incidents by regional proximity (~0.8 deg threshold)
        const clusters: { center: [number, number]; incidents: MaharashtraIncident[] }[] = [];

        MAHARASHTRA_INCIDENTS.forEach((inc) => {
          let assigned = false;
          for (const cl of clusters) {
            const dLat = Math.abs(cl.center[0] - inc.coordinates[0]);
            const dLng = Math.abs(cl.center[1] - inc.coordinates[1]);
            if (dLat < 0.9 && dLng < 0.9) {
              cl.incidents.push(inc);
              assigned = true;
              break;
            }
          }
          if (!assigned) {
            clusters.push({ center: [inc.coordinates[0], inc.coordinates[1]], incidents: [inc] });
          }
        });

        clusters.forEach((cluster) => {
          const count = cluster.incidents.length;
          const hasCritical = cluster.incidents.some((i) => i.severity === "HIGH");

          if (count === 1) {
            // Render single marker
            renderSingleIncident(cluster.incidents[0], L, layersRef.current.incidentsLayer);
          } else {
            // Render cluster bubble
            const clusterIcon = L.divIcon({
              html: `
                <div style="
                  background: ${hasCritical ? "#DC2626" : "#EA580C"};
                  color: white;
                  width: 32px;
                  height: 32px;
                  border-radius: 50%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  font-weight: 800;
                  font-size: 13px;
                  font-family: inherit;
                  border: 2px solid #FFFFFF;
                  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                  cursor: pointer;
                ">
                  ${count}
                </div>
              `,
              className: "incident-cluster-marker",
              iconSize: [32, 32],
              iconAnchor: [16, 16],
            });

            const clusterMarker = L.marker(cluster.center, { icon: clusterIcon });
            clusterMarker.bindTooltip(
              `<span style="font-weight: bold;">Cluster: ${count} Active Incidents</span><br><span style="font-size: 10px; color: #5F6670;">Click to zoom into sector</span>`,
              { direction: "top", offset: [0, -12] }
            );

            clusterMarker.on("click", () => {
              map.flyTo(cluster.center, 10, { duration: 0.8 });
            });

            clusterMarker.addTo(layersRef.current.incidentsLayer);
          }
        });
      } else {
        // Zoomed in: render all individual incident markers
        MAHARASHTRA_INCIDENTS.forEach((incident) => {
          renderSingleIncident(incident, L, layersRef.current.incidentsLayer);
        });
      }
    }

    // --- D. CRITICAL INFRASTRUCTURE (Dams & Hospitals) ---
    if (mapLayers.infrastructure && layersRef.current.infraLayer) {
      MAHARASHTRA_INFRASTRUCTURE.forEach((asset) => {
        const isDam = asset.category === "DAM";
        const color = isDam ? "#2563EB" : "#9333EA";

        const iconHtml = `
          <div style="
            width: 20px;
            height: 20px;
            background-color: ${color};
            border: 1.5px solid #FFFFFF;
            border-radius: ${isDam ? "4px" : "50%"};
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 11px;
            box-shadow: 0 1px 4px rgba(0,0,0,0.25);
          ">
            ${isDam ? "💧" : "➕"}
          </div>
        `;

        const customIcon = L.divIcon({
          html: iconHtml,
          className: "custom-infra-marker",
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        const marker = L.marker(asset.coordinates, { icon: customIcon });
        marker.bindPopup(`
          <div style="font-family: inherit; min-width: 200px; font-size: 11px;">
            <div style="font-size: 12px; font-weight: 700; color: #171A1F;">${asset.name}</div>
            <div style="font-size: 10px; color: #5F6670;">${asset.category} • ${asset.district}</div>
            <div style="margin-top: 4px; font-size: 11px; color: #171A1F;"><strong>Key Metric:</strong> ${asset.capacityInfo}</div>
            <div style="font-size: 10px; color: #16A34A; margin-top: 2px;">Status: ${asset.status}</div>
          </div>
        `);
        marker.addTo(layersRef.current.infraLayer);
      });
    }

    // --- E. EMERGENCY SHELTERS ---
    if (mapLayers.shelters && layersRef.current.sheltersLayer) {
      const shelters = [
        { name: "Chiplun Municipal Relief Center", coords: [17.5323, 73.5186] as [number, number], capacity: "1,200 Beds" },
        { name: "Alibag Coastal Cyclone Shelter", coords: [18.6414, 72.8722] as [number, number], capacity: "800 Beds" },
        { name: "Shirol Community Safe Haven", coords: [16.7167, 74.595] as [number, number], capacity: "1,500 Beds" },
      ];

      shelters.forEach((sh) => {
        const shelterIcon = L.divIcon({
          html: `<div style="background: #0D9488; color: white; width: 18px; height: 18px; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 10px; border: 1.5px solid white;">🏠</div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });

        const marker = L.marker(sh.coords, { icon: shelterIcon });
        marker.bindPopup(`<strong>${sh.name}</strong><br>Capacity: ${sh.capacity}`);
        marker.addTo(layersRef.current.sheltersLayer);
      });
    }

    // --- F. EMERGENCY RESPONSE FORCES ---
    if (mapLayers.resources && layersRef.current.resourcesLayer) {
      MAHARASHTRA_RESPONSE_FORCES.forEach((force) => {
        const forceIcon = L.divIcon({
          html: `<div style="background: #16A34A; color: white; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; border: 1.5px solid white;">🛡️</div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        const marker = L.marker(force.coordinates, { icon: forceIcon });
        marker.bindPopup(`<strong>${force.name}</strong><br>HQ: ${force.stationedAt}<br>Strength: ${force.personnelStrength} personnel<br>Readiness: ${force.operationalReadiness}`);
        marker.addTo(layersRef.current.resourcesLayer);
      });
    }

    // --- G. CROWD SPATIAL INTELLIGENCE (Progressive Loading: District Aggregate at State Zoom, Detailed Polygons at Local Zoom) ---
    if (mapLayers.crowd && layersRef.current.crowdLayer) {
      if (currentZoom <= 8) {
        // District-Level Aggregate Density
        const DISTRICT_CROWD_AGGREGATE: Record<string, { level: string; color: string; notes: string }> = {
          pune: { level: "HIGH", color: "#EA580C", notes: "Western Ghats corridors (Varandha/Bhor/Alandi) showing high congestion" },
          mumbai: { level: "MODERATE", color: "#F59E0B", notes: "Suburban transit corridors operating under elevated monsoon load" },
          thane: { level: "HIGH", color: "#EA580C", notes: "Kalyan-Kasara foothill chokepoints" },
          raigad: { level: "MODERATE", color: "#F59E0B", notes: "Mahad & Poladpur ghat approach corridors" },
          satara: { level: "MODERATE", color: "#F59E0B", notes: "Mahabaleshwar-Wai mountain bypass" },
          kolhapur: { level: "HIGH", color: "#EA580C", notes: "Panchganga riverfront ghats and NH-48 bypass" },
          nashik: { level: "LOW", color: "#10B981", notes: "Godavari ghats normal" },
        };

        MAHARASHTRA_DISTRICTS.forEach((d) => {
          const agg = DISTRICT_CROWD_AGGREGATE[d.id] || { level: "LOW", color: "#10B981", notes: "Normal baseline mobility" };
          const circle = L.circle(d.coordinates, {
            radius: agg.level === "HIGH" ? 22000 : agg.level === "MODERATE" ? 16000 : 12000,
            color: agg.color,
            fillColor: agg.color,
            fillOpacity: 0.22,
            weight: 1.5,
            dashArray: "3, 3",
          });

          circle.bindPopup(`
            <div style="font-family: inherit; font-size: 11px; min-width: 220px;">
              <div style="font-size: 9px; font-weight: 700; color: ${agg.color}; text-transform: uppercase;">
                ${agg.level} CROWD DENSITY (STATE AGGREGATE • SIMULATED)
              </div>
              <div style="font-size: 13px; font-weight: 700; margin: 2px 0;">${d.name} District</div>
              <div style="font-size: 11px; color: #5F6670; margin-top: 2px;">${agg.notes}</div>
              <div style="font-size: 10px; color: #1E40AF; margin-top: 4px; padding: 4px; background: #EFF6FF; border-radius: 4px;">
                💡 Zoom in (level 9+) to view detailed geographic area polygons &amp; ghat chokepoints.
              </div>
            </div>
          `);

          circle.addTo(layersRef.current.crowdLayer);
        });
      } else {
        // Detailed Spatial Polygons (Local Zoom >= 9)
        const PUNE_LOCAL_POLYGONS = [
          {
            name: "Varandha Ghat Mountain Pass (SH-65)",
            taluka: "Bhor",
            poly: [[18.145, 73.61], [18.168, 73.615], [18.172, 73.655], [18.148, 73.66], [18.145, 73.61]],
            color: "#EA580C",
            level: "HIGH",
            trend: "↑ INCREASING",
            people: 1250,
            directive: "Bar commercial freight; maintain dedicated emergency lane for ambulances",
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
          },
          {
            name: "Mulshi — Tamhini Ghat Corridor (MH-SH-70)",
            taluka: "Mulshi",
            poly: [[18.495, 73.48], [18.545, 73.49], [18.54, 73.54], [18.49, 73.535], [18.495, 73.48]],
            color: "#F59E0B",
            level: "MODERATE",
            trend: "↑ INCREASING",
            people: 1600,
            directive: "Restrict tourist vehicles at Paud post; permit emergency utility only",
          },
        ];

        PUNE_LOCAL_POLYGONS.forEach((zp) => {
          const poly = L.polygon(zp.poly, {
            color: zp.color,
            fillColor: zp.color,
            fillOpacity: 0.25,
            weight: 2,
            dashArray: "3, 3",
          });

          poly.bindPopup(`
            <div style="font-family: inherit; font-size: 11px; min-width: 220px;">
              <div style="font-size: 9px; font-weight: 700; color: ${zp.color}; text-transform: uppercase;">
                ${zp.level} LOCAL CROWD ZONE (${zp.trend})
              </div>
              <div style="font-size: 13px; font-weight: 700; margin: 2px 0;">${zp.name}</div>
              <div style="font-family: monospace; font-size: 10px; color: #5F6670;">Taluka: ${zp.taluka} • Est: ${zp.people.toLocaleString()} persons</div>
              <div style="font-size: 10px; color: #1E40AF; margin-top: 4px; padding: 4px; background: #EFF6FF; border-radius: 4px;">
                <strong>Directive:</strong> ${zp.directive}
              </div>
            </div>
          `);

          poly.addTo(layersRef.current.crowdLayer);
        });
      }
    }
  }, [mapLayers, selectedDistrict, onSelectDistrict, onSelectIncident, onSelectRoad, setSelectedDistrict, setSelectedIncidentId]);

  // Helper for rendering a single incident marker
  const renderSingleIncident = (incident: MaharashtraIncident, L: any, layer: any) => {
    const isSelected = selectedIncidentId === incident.id;
    const isHigh = incident.severity === "HIGH";

    const iconHtml = `
      <div style="
        width: ${isSelected ? "28px" : "24px"};
        height: ${isSelected ? "28px" : "24px"};
        background-color: ${isHigh ? "#DC2626" : "#EA580C"};
        border: 2px solid #FFFFFF;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      ">
        ⚠️
      </div>
    `;

    const customIcon = L.divIcon({
      html: iconHtml,
      className: "custom-incident-marker",
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    const marker = L.marker(incident.coordinates, { icon: customIcon });

    marker.bindPopup(`
      <div style="font-family: inherit; min-width: 240px; font-size: 11px;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
          <span style="font-size: 9px; font-weight: 700; color: #DC2626; text-transform: uppercase;">
            ${incident.hazardType} • ${incident.severity}
          </span>
          <span style="font-size: 9px; padding: 2px 4px; border-radius: 3px; background: #DCFCE7; color: #16A34A; font-weight: 700;">
            ${incident.verificationStatus}
          </span>
        </div>
        <div style="font-size: 12px; font-weight: 700; color: #171A1F; line-height: 1.3;">
          ${incident.title}
        </div>
        <div style="font-size: 11px; color: #5F6670; margin-top: 4px;">
          <strong>Location:</strong> ${incident.locationName} (${incident.district})
        </div>
        <div style="font-size: 11px; color: #5F6670; margin-top: 2px;">
          <strong>Road Access:</strong> ${incident.roadAccessibility}
        </div>
        <div style="font-size: 10px; color: #171A1F; margin-top: 6px; padding: 4px; background: #F5F6F8; border-radius: 4px; border: 1px solid #D9DDE3;">
          ${incident.summary}
        </div>
      </div>
    `);

    marker.on("click", () => {
      setSelectedIncidentId(incident.id);
      const operationalInc: OperationalIncident = {
        id: incident.id,
        title: incident.title,
        type: incident.hazardType,
        hazardType: incident.hazardType,
        severity: incident.severity === "NORMAL" ? "LOW" : incident.severity === "ADVISORY" ? "MODERATE" : incident.severity as any,
        district: incident.district,
        division: incident.division,
        state: "Maharashtra",
        locationName: incident.locationName,
        coordinates: incident.coordinates,
        verificationState: incident.verificationStatus as any,
        firstObserved: incident.firstObserved,
        lastUpdate: incident.lastUpdate,
        affectedArea: incident.affectedAreaDescription,
        accessibility: incident.roadAccessibility === "NORMAL" ? "ACCESSIBLE" : "RESTRICTED",
        responseState: incident.responseStatus === "TEAMS_DISPATCHED" ? "DISPATCHED" : "INVESTIGATING",
        primaryDriver: incident.summary,
        assignedResources: incident.dispatchedForces,
        affectedInfrastructure: [incident.locationName],
        evidenceSummary: incident.evidenceSignals.join(" • "),
      };
      onSelectIncident?.(operationalInc);
    });

    marker.addTo(layer);
  };

  // Re-run layer updates when mapLayers or selection changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    import("leaflet").then((L) => {
      renderMapLayers(mapInstanceRef.current, L);
    });
  }, [mapLayers, selectedDistrict, selectedIncidentId, renderMapLayers]);

  // Controls Handlers
  const handleZoomIn = () => {
    mapInstanceRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapInstanceRef.current?.zoomOut();
  };

  const handleResetView = () => {
    if (!mapInstanceRef.current) return;
    import("leaflet").then((L) => {
      const southWest = L.latLng(MAHARASHTRA_BOUNDS[0][0], MAHARASHTRA_BOUNDS[0][1]);
      const northEast = L.latLng(MAHARASHTRA_BOUNDS[1][0], MAHARASHTRA_BOUNDS[1][1]);
      mapInstanceRef.current.fitBounds(L.latLngBounds(southWest, northEast), { padding: [20, 20] });
    });
  };

  const handleFlyToDistrict = (districtName: string) => {
    const dist = MAHARASHTRA_DISTRICTS.find((d) => d.name === districtName);
    if (dist && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(dist.coordinates, 10, { duration: 1.0 });
      setSelectedDistrict(dist.id);
    }
  };

  return (
    <div className={`relative w-full ${heightClassName} bg-[#E5E7EB] rounded-lg overflow-hidden border border-[#D9DDE3]`}>
      {/* Real Interactive Leaflet Container */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Minimal GIS Controls (Top Left & Top Right) */}
      <StateMapControls
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetView={handleResetView}
        onSelectDistrictName={handleFlyToDistrict}
        onToggleBasemap={handleToggleBasemap}
        currentBasemap={basemapType}
      />

      {/* Compact Collapsible GIS Legend (Bottom Right) */}
      <StateMapLegend />
    </div>
  );
};
