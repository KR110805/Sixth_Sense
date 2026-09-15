"use client";

import React from "react";
import {
  Map,
  Radio,
  CloudRain,
  Bell,
  FlaskConical,
  Layers,
  Compass,
  Gauge,
  Satellite,
  Info,
  Sliders,
  Send,
} from "lucide-react";

export const Placeholders: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Primary Grid: Risk Map (large) + Live Sensor Network */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Section 1: Risk Map */}
        <div className="lg:col-span-8 bg-surface border border-surface-border rounded-lg p-5 flex flex-col justify-between min-h-[380px]">
          <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded bg-surface-raised border border-surface-border text-green-600">
                <Map className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">
                  GIS Risk Visualization & Topographic Engine
                </h3>
                <p className="text-xs text-gray-500 font-medium">
                  Spatial slope failure susceptibility and vulnerable infrastructure mapping
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase bg-gray-100 text-gray-600 border border-gray-300 rounded">
              Planned Phase 2/3
            </span>
          </div>

          {/* Map canvas placeholder */}
          <div className="my-4 flex-1 bg-surface-raised/60 border border-dashed border-surface-border rounded-lg flex flex-col items-center justify-center p-6 text-center relative overflow-hidden bg-grid-subtle min-h-[220px]">
            <div className="p-3.5 rounded-full bg-white border border-surface-border text-gray-500 mb-3">
              <Compass className="w-8 h-8 text-teal-400/80 animate-spin-slow" />
            </div>
            <h4 className="text-sm font-semibold text-gray-700">
              Interactive GIS Map Offline
            </h4>
            <p className="text-xs text-gray-500 max-w-md mt-1 font-mono">
              [ Awaiting data ] PostGIS geospatial geometry layers, DEM slope gradients, and GIS tile renderer will be integrated in Phase 2.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface border border-surface-border text-gray-500">
                Region: NER (91.5°E - 96.0°E, 23.5°N - 28.5°N)
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface border border-surface-border text-gray-500">
                Projection: EPSG:4326 / EPSG:3857
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface border border-surface-border text-gray-500">
                Critical Roads: NH-10, NH-29
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs font-mono text-gray-500 pt-2 border-t border-surface-border/40 gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-gray-500" />
              <span>Target Layers: Slope, Aspect, TWI, Catchments, Roads & Settlements</span>
            </div>
            <span className="text-gray-500 font-semibold">Status: Awaiting data</span>
          </div>
        </div>

        {/* Section 2: Live Sensor Network */}
        <div className="lg:col-span-4 bg-surface border border-surface-border rounded-lg p-5 flex flex-col justify-between min-h-[380px]">
          <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded bg-surface-raised border border-surface-border text-sky-400">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">
                  Live Sensor Network
                </h3>
                <p className="text-xs text-gray-500">Geotechnical Edge Nodes</p>
              </div>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase bg-gray-100 text-gray-600 border border-gray-300 rounded">
              Planned Phase 2
            </span>
          </div>

          <div className="space-y-3 my-4 flex-1">
            <div className="p-3 bg-surface-raised/70 border border-surface-border rounded-md">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-gray-600 flex items-center gap-1.5 font-semibold">
                  <Gauge className="w-3.5 h-3.5 text-teal-400" /> Pore Water Pressure
                </span>
                <span className="text-gray-500">Awaiting data</span>
              </div>
              <p className="text-[11px] text-gray-500 mt-1">
                Vibrating wire piezometers monitoring subsurface hydrostatic saturation.
              </p>
            </div>

            <div className="p-3 bg-surface-raised/70 border border-surface-border rounded-md">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-gray-600 flex items-center gap-1.5 font-semibold">
                  <Sliders className="w-3.5 h-3.5 text-amber-600" /> Inclinometer / Tilt
                </span>
                <span className="text-gray-500">Awaiting data</span>
              </div>
              <p className="text-[11px] text-gray-500 mt-1">
                Borehole tiltmeters sensing shear plane angular deflection (dX, dY).
              </p>
            </div>

            <div className="p-3 bg-surface-raised/70 border border-surface-border rounded-md">
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-gray-600 flex items-center gap-1.5 font-semibold">
                  <CloudRain className="w-3.5 h-3.5 text-sky-400" /> Rain Gauge Array
                </span>
                <span className="text-gray-500">Awaiting data</span>
              </div>
              <p className="text-[11px] text-gray-500 mt-1">
                High-frequency tipping bucket intensity readings (mm/hr).
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-surface-border/40 text-[11px] font-mono text-gray-500 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-gray-500" />
            <span>Decoupled API ingestion ready for Python simulator, Wokwi & Hardware</span>
          </div>
        </div>
      </div>

      {/* Secondary Grid: Environmental Signals + Alerts + Simulation Lab */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Section 3: Environmental Signals */}
        <div className="bg-surface border border-surface-border rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded bg-surface-raised border border-surface-border text-teal-400">
                <Satellite className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Environmental Signals</h3>
                <p className="text-xs text-gray-500">Multi-source satellite & radar</p>
              </div>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-medium font-semibold bg-gray-100 text-gray-600 border border-gray-300 rounded">
              Phase 2
            </span>
          </div>

          <div className="my-4 space-y-2.5 text-xs font-mono">
            <div className="flex justify-between p-2 rounded bg-surface-raised/50 border border-surface-border/60">
              <span className="text-gray-600">IMD Precipitation Grid:</span>
              <span className="text-gray-500">Awaiting data</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-surface-raised/50 border border-surface-border/60">
              <span className="text-gray-600">Sentinel-1 InSAR Deformation:</span>
              <span className="text-gray-500">Awaiting data</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-surface-raised/50 border border-surface-border/60">
              <span className="text-gray-600">Soil Moisture (SMAP / C-Band):</span>
              <span className="text-gray-500">Awaiting data</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-surface-raised/50 border border-surface-border/60">
              <span className="text-gray-600">GSI Historical Scars Index:</span>
              <span className="text-gray-500">Awaiting data</span>
            </div>
          </div>

          <div className="text-[11px] font-mono text-gray-500 pt-2 border-t border-surface-border/40">
            Signal fusion pipelines scheduled for Phase 2 implementation.
          </div>
        </div>

        {/* Section 4: Alerts */}
        <div className="bg-surface border border-surface-border rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded bg-surface-raised border border-surface-border text-amber-600">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Alerts & Dispatch</h3>
                <p className="text-xs text-gray-500">Early Warning Automation</p>
              </div>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-medium font-semibold bg-gray-100 text-gray-600 border border-gray-300 rounded">
              Phase 3/4
            </span>
          </div>

          <div className="my-4 p-4 rounded-md bg-surface-raised/50 border border-dashed border-surface-border text-center space-y-2">
            <span className="inline-block px-2 py-0.5 text-[11px] font-medium font-semibold bg-white border border-gray-300 text-gray-500 rounded">
              Awaiting data
            </span>
            <p className="text-xs text-gray-600 font-semibold">
              No active landslide early-warning bulletins.
            </p>
            <p className="text-[11px] text-gray-500 font-mono">
              Alert triggers will be dispatched via n8n to SDMA / NDRF in Phase 3/4 with multilingual notifications.
            </p>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-gray-500 pt-2 border-t border-surface-border/40">
            <span>Dissemination: n8n Engine</span>
            <span>Active: 0 alerts</span>
          </div>
        </div>

      </div>
    </div>
  );
};
