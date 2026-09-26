"use client";

import React, { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

interface DemoProtocolMapProps {
  latitude: number;
  longitude: number;
  radiusMeters?: number;
  disasterType?: string;
  locationName?: string;
  severity?: string;
  isActive?: boolean;
}

const PUNE_SHELTERS = [
  { name: "MIT World Peace Centre Shelter", coords: [18.5173, 73.8152] as [number, number], capacity: 600, occupied: 240 },
  { name: "Balewadi Sports Complex", coords: [18.5744, 73.7719] as [number, number], capacity: 1500, occupied: 420 },
  { name: "Yashwantrao Chavan Natyagruha", coords: [18.5029, 73.8139] as [number, number], capacity: 450, occupied: 190 },
  { name: "Shivajinagar Relief Camp", coords: [18.5314, 73.8446] as [number, number], capacity: 800, occupied: 310 },
];

export const DemoProtocolMap: React.FC<DemoProtocolMapProps> = ({
  latitude,
  longitude,
  radiusMeters = 2000,
  disasterType = "Disaster",
  locationName = "Pune",
  severity = "CRITICAL",
  isActive = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const layersRef = useRef<any[]>([]);

  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      if (!mapContainerRef.current) return;
      const L = await import("leaflet");

      if (!mapInstanceRef.current && mapContainerRef.current) {
        const map = L.map(mapContainerRef.current, {
          center: [latitude, longitude],
          zoom: 13,
          zoomControl: true,
          attributionControl: false,
        });

        L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
          maxZoom: 19,
          subdomains: "abcd",
        }).addTo(map);

        mapInstanceRef.current = map;
      }

      const map = mapInstanceRef.current;
      if (!map) return;

      // Clear previous layers
      layersRef.current.forEach((layer) => {
        try {
          map.removeLayer(layer);
        } catch {}
      });
      layersRef.current = [];

      // Update center
      map.setView([latitude, longitude], 13);

      // 1. Hazard Impact Zone (Circle)
      const circleColor = severity === "CRITICAL" ? "#DC2626" : "#EA580C";
      const hazardCircle = L.circle([latitude, longitude], {
        radius: radiusMeters,
        color: circleColor,
        weight: 2,
        dashArray: "6, 6",
        fillColor: circleColor,
        fillOpacity: isActive ? 0.18 : 0.08,
      }).addTo(map);

      hazardCircle.bindPopup(`
        <div class="p-1 font-sans text-xs">
          <div class="font-bold text-red-700 font-mono">[SIMULATED] Hazard Impact Zone</div>
          <div class="text-slate-800 font-bold">${disasterType} — ${locationName}</div>
          <div class="text-[10px] text-slate-500 font-mono">Radius: ${radiusMeters}m | Severity: ${severity}</div>
        </div>
      `);
      layersRef.current.push(hazardCircle);

      // 2. Incident Center Marker
      const centerIcon = L.divIcon({
        className: "custom-incident-pin",
        html: `
          <div class="w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg border-2 border-white ring-2 ring-red-400">
            <span class="material-symbols-outlined" style="font-size:16px;">warning</span>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const centerMarker = L.marker([latitude, longitude], { icon: centerIcon }).addTo(map);
      centerMarker.bindPopup(`
        <div class="p-1 font-sans text-xs">
          <div class="font-bold text-red-700 font-mono uppercase text-[10px]">[SIMULATED] EPICENTER / CORE</div>
          <div class="text-slate-900 font-bold">${locationName} Emergency Point</div>
          <div class="text-[10px] text-slate-600 font-mono">${latitude.toFixed(4)}°N, ${longitude.toFixed(4)}°E</div>
        </div>
      `);
      layersRef.current.push(centerMarker);

      // 3. Shelters Markers
      PUNE_SHELTERS.forEach((sh) => {
        const shelterIcon = L.divIcon({
          className: "custom-shelter-pin",
          html: `
            <div class="w-6 h-6 rounded-full bg-blue-700 text-white flex items-center justify-center shadow-md border-2 border-white">
              <span class="material-symbols-outlined" style="font-size:14px;">night_shelter</span>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const sMarker = L.marker(sh.coords, { icon: shelterIcon }).addTo(map);
        sMarker.bindPopup(`
          <div class="p-1 font-sans text-xs">
            <div class="font-bold text-blue-800 font-mono uppercase text-[10px]">[DESIGNATED SHELTER]</div>
            <div class="font-bold text-slate-900">${sh.name}</div>
            <div class="text-[10px] text-slate-600 font-mono">Capacity: ${sh.occupied} / ${sh.capacity}</div>
          </div>
        `);
        layersRef.current.push(sMarker);
      });

      // 4. Blocked Road Indicator if active
      if (isActive) {
        const blockCoords: [number, number] = [latitude + 0.003, longitude + 0.002];
        const blockIcon = L.divIcon({
          className: "custom-blocked-pin",
          html: `
            <div class="w-6 h-6 rounded-full bg-amber-600 text-white flex items-center justify-center shadow-md border-2 border-white">
              <span class="material-symbols-outlined" style="font-size:14px;">block</span>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const bMarker = L.marker(blockCoords, { icon: blockIcon }).addTo(map);
        bMarker.bindPopup(`
          <div class="p-1 font-sans text-xs">
            <div class="font-bold text-amber-700 font-mono uppercase text-[10px]">[SIMULATED ROAD BLOCKAGE]</div>
            <div class="text-slate-900 font-bold">Structural Debris Corridor Closure</div>
            <div class="text-[10px] text-slate-600">Police cordon active. Diversion to green corridor.</div>
          </div>
        `);
        layersRef.current.push(bMarker);
      }
    }

    initMap();

    return () => {
      isMounted = false;
    };
  }, [latitude, longitude, radiusMeters, disasterType, locationName, severity, isActive]);

  return (
    <div className="relative w-full h-full min-h-[300px] rounded border border-[#D9DDE3] overflow-hidden bg-[#E6EAEF]">
      <div ref={mapContainerRef} className="w-full h-full min-h-[300px]" />

      {/* Top Provenance Badge */}
      <div className="absolute top-2 right-2 z-400 bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded border border-[#D9DDE3] shadow-xs text-[10px] font-mono font-bold text-[#5F6670] flex items-center gap-1.5 pointer-events-none">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        <span>GIS PROVENANCE: SIMULATED OVERLAY</span>
      </div>

      {/* Bottom Legend */}
      <div className="absolute bottom-2 left-2 z-400 bg-white/95 backdrop-blur-xs p-1.5 rounded border border-[#D9DDE3] shadow-xs text-[10px] font-mono text-[#5F6670] space-y-1 pointer-events-none">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
          <span>Hazard Epicenter</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-700 inline-block" />
          <span>Relief Shelter</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
          <span>Road Blockage</span>
        </div>
      </div>
    </div>
  );
};
