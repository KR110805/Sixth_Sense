"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  fetchLatestEnvironmentalFeatures,
  EnvironmentalFeatureRecord,
  LatestFeaturesSummaryResponse,
} from "../lib/api";
import {
  CloudRain,
  Mountain,
  Layers,
  Compass,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Globe,
  MapPin,
  Calendar,
} from "lucide-react";

interface PilotLocationMeta {
  key: string;
  name: string;
  state: string;
  district: string;
  lat: number;
  lon: number;
}

const PILOT_LOCATIONS: PilotLocationMeta[] = [
  { key: "guwahati", name: "Guwahati", state: "Assam", district: "Kamrup Metropolitan", lat: 26.1445, lon: 91.7362 },
  { key: "shillong", name: "Shillong", state: "Meghalaya", district: "East Khasi Hills", lat: 25.5788, lon: 91.8933 },
  { key: "tawang", name: "Tawang", state: "Arunachal Pradesh", district: "Tawang", lat: 27.5861, lon: 91.8694 },
];

export const EnvironmentalDataPanel: React.FC = () => {
  const [selectedKey, setSelectedKey] = useState<string>("shillong");
  const [data, setData] = useState<LatestFeaturesSummaryResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showProvenanceDrawer, setShowProvenanceDrawer] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await fetchLatestEnvironmentalFeatures();
    if (res) {
      setData(res);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  const activeRecord: EnvironmentalFeatureRecord | undefined = data?.locations.find(
    (loc) => loc.location_name.toLowerCase() === selectedKey
  );

  const activeMeta = PILOT_LOCATIONS.find((l) => l.key === selectedKey) || PILOT_LOCATIONS[0];

  return (
    <div className="rounded-xl border border-surface-border/80 bg-surface/40 backdrop-blur-md p-5 shadow-sm transition-all duration-300">
      {/* Header with Title & Location Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-surface-border/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-green-50 border border-green-200 text-green-600">
              <Globe className="w-4 h-4" />
            </span>
            <h2 className="text-base font-semibold text-gray-900 tracking-tight">
              Authentic Environmental Data Foundation
            </h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-green-50 text-emerald-300 border border-emerald-500/30">
              PHASE 4.1
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1 font-mono">
            Spatially aligned telemetry from MOSDAC (GSMaP/SMAP) & Bhuvan CartoDEM 30m
          </p>
        </div>

        {/* Location Selector Tabs & Refresh */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-surface-border bg-white/80 p-1">
            {PILOT_LOCATIONS.map((loc) => (
              <button
                key={loc.key}
                onClick={() => setSelectedKey(loc.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
                  selectedKey === loc.key
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-100/60"
                }`}
              >
                {loc.name}
              </button>
            ))}
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 rounded-lg border border-surface-border hover:bg-gray-100/60 text-gray-500 hover:text-gray-700 transition-colors"
            title="Refresh Environmental Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-green-600" : ""}`} />
          </button>
        </div>
      </div>

      {/* Location Metadata Strip */}
      <div className="flex flex-wrap items-center gap-y-2 gap-x-6 py-2.5 px-3 my-3 rounded-lg bg-white/40 border border-surface-border/40 text-xs font-mono text-gray-500">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-green-600" />
          <span className="text-gray-700 font-medium">{activeMeta.name}</span>
          <span className="text-gray-400">({activeMeta.district}, {activeMeta.state})</span>
        </div>
        <div>
          <span>Lat: </span>
          <span className="text-gray-700">{activeMeta.lat.toFixed(4)}°N</span>
          <span className="mx-1 text-gray-400">|</span>
          <span>Lon: </span>
          <span className="text-gray-700">{activeMeta.lon.toFixed(4)}°E</span>
        </div>
        {activeRecord && (
          <div className="flex items-center gap-1 ml-auto text-[11px] text-gray-500">
            <Calendar className="w-3 h-3 text-gray-400" />
            <span>Observed: {new Date(activeRecord.timestamp).toUTCString()}</span>
          </div>
        )}
      </div>

      {/* Main Environmental Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
        {/* CARD 1: RAINFALL (MOSDAC GSMaP_ISRO) */}
        <div className="rounded-xl border border-blue-500/20 bg-gradient-to-b from-blue-950/20 to-slate-900/60 p-4 relative overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-blue-500/10">
            <div className="flex items-center gap-2">
              <CloudRain className="w-4 h-4 text-blue-400" />
              <span className="text-xs font-semibold text-blue-200 font-medium text-gray-400">
                Rainfall Metrics
              </span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
              AUTHENTIC
            </span>
          </div>

          <div className="my-3">
            <div className="text-2xl font-bold font-mono text-gray-900">
              {activeRecord?.rainfall_mm_hr !== null && activeRecord?.rainfall_mm_hr !== undefined
                ? `${activeRecord.rainfall_mm_hr.toFixed(1)} mm/hr`
                : "-- mm/hr"}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5 font-mono">
              1-Hour Satellite-Gauge Rate
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-surface-border/40 text-xs font-mono">
            <div className="bg-gray-50/40 p-2 rounded border border-surface-border/30">
              <span className="text-[10px] text-gray-400 block">24H ACCUM</span>
              <span className="text-sm font-semibold text-blue-300">
                {activeRecord?.rainfall_24h_mm !== null && activeRecord?.rainfall_24h_mm !== undefined
                  ? `${activeRecord.rainfall_24h_mm.toFixed(1)} mm`
                  : "--"}
              </span>
            </div>
            <div className="bg-gray-50/40 p-2 rounded border border-surface-border/30">
              <span className="text-[10px] text-gray-400 block">72H ACCUM</span>
              <span className="text-sm font-semibold text-blue-300">
                {activeRecord?.rainfall_72h_mm !== null && activeRecord?.rainfall_72h_mm !== undefined
                  ? `${activeRecord.rainfall_72h_mm.toFixed(1)} mm`
                  : "--"}
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-gray-500 pt-2 border-t border-surface-border/30">
            <span>MOSDAC GSMaP_ISRO Rain</span>
            <span className="text-gray-400">0.1° (~10 km)</span>
          </div>
        </div>

        {/* CARD 2: SOIL WETNESS INDEX (MOSDAC SWI) */}
        <div className="rounded-xl border border-amber-500/20 bg-gradient-to-b from-amber-950/20 to-slate-900/60 p-4 relative overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-amber-500/10">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-semibold text-amber-200 font-medium text-gray-400">
                Soil Wetness Index
              </span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-300 border border-amber-200">
              {activeRecord?.soil_status || "UNAVAILABLE"}
            </span>
          </div>

          <div className="my-3">
            <div className="text-2xl font-bold font-mono text-gray-600">
              {activeRecord?.soil_wetness_index !== null && activeRecord?.soil_wetness_index !== undefined
                ? activeRecord.soil_wetness_index.toFixed(2)
                : "N/A"}
            </div>
            <div className="text-[11px] text-amber-600/90 mt-0.5 font-mono flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>Outside official 5°N–24°N extent</span>
            </div>
          </div>

          <div className="pt-2 border-t border-surface-border/40 text-xs font-mono">
            <div className="bg-gray-50/40 p-2 rounded border border-surface-border/30 text-[11px] text-gray-500 leading-relaxed">
              Official SMAP SWI bounds: <span className="text-gray-700">5°N–24°N, 68°E–90°E</span>. NER pilot sites strictly exceed bounds. Value is <strong className="text-amber-300">NOT fabricated</strong>.
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-gray-500 pt-2 border-t border-surface-border/30">
            <span>MOSDAC SMAP SWI</span>
            <span className="text-gray-400">40 km / 3-Day</span>
          </div>
        </div>

        {/* CARD 3: TERRAIN MORPHOMETRY (Bhuvan CartoDEM 30m) */}
        <div className="rounded-xl border border-green-200 bg-gradient-to-b from-emerald-950/20 to-slate-900/60 p-4 relative overflow-hidden">
          <div className="flex items-center justify-between pb-2 border-b border-emerald-500/10">
            <div className="flex items-center gap-2">
              <Mountain className="w-4 h-4 text-green-600" />
              <span className="text-xs font-semibold text-emerald-200 font-medium text-gray-400">
                Terrain Morphometry
              </span>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-green-50 text-emerald-300 border border-emerald-500/30">
              AUTHENTIC
            </span>
          </div>

          <div className="my-3">
            <div className="text-2xl font-bold font-mono text-gray-900">
              {activeRecord?.slope_deg !== null && activeRecord?.slope_deg !== undefined
                ? `${activeRecord.slope_deg.toFixed(1)}° Slope`
                : "--° Slope"}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5 font-mono flex items-center gap-1">
              <Compass className="w-3 h-3 text-green-600" />
              <span>
                Aspect: {activeRecord?.aspect_deg ? `${activeRecord.aspect_deg.toFixed(0)}° Azimuth` : "--"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-surface-border/40 text-xs font-mono">
            <div className="bg-gray-50/40 p-2 rounded border border-surface-border/30">
              <span className="text-[10px] text-gray-400 block">ELEVATION</span>
              <span className="text-sm font-semibold text-emerald-300">
                {activeRecord?.elevation_m ? `${activeRecord.elevation_m.toFixed(1)} m` : "--"}
              </span>
            </div>
            <div className="bg-gray-50/40 p-2 rounded border border-surface-border/30">
              <span className="text-[10px] text-gray-400 block">CURVATURE</span>
              <span className="text-sm font-semibold text-emerald-300">
                {activeRecord?.curvature !== null && activeRecord?.curvature !== undefined
                  ? activeRecord.curvature.toFixed(4)
                  : "--"}
              </span>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] font-mono text-gray-500 pt-2 border-t border-surface-border/30">
            <span>Bhuvan CartoDEM</span>
            <span className="text-gray-400">1 Arc-Sec (~30 m)</span>
          </div>
        </div>
      </div>

      {/* Collapsible Provenance Drawer */}
      <div className="mt-4 pt-3 border-t border-surface-border/60">
        <button
          onClick={() => setShowProvenanceDrawer(!showProvenanceDrawer)}
          className="flex items-center justify-between w-full text-xs font-mono text-gray-500 hover:text-gray-700 transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-gray-400" />
            <span>Dataset Provenance & Spatial Alignment Metadata</span>
          </span>
          <span className="flex items-center gap-1 text-[11px] text-green-600">
            {showProvenanceDrawer ? "Collapse" : "View Technical Provenance"}
            {showProvenanceDrawer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        </button>

        {showProvenanceDrawer && activeRecord && (
          <div className="mt-3 p-3 rounded-lg bg-gray-50 border border-surface-border font-mono text-[11px] text-gray-600 space-y-2 max-h-80 overflow-y-auto">
            <div className="text-xs font-semibold text-green-600 pb-1 border-b border-surface-border/40">
              Active Location Provenance Record ({activeMeta.name})
            </div>
            <pre className="p-2 rounded bg-white text-gray-600 overflow-x-auto text-[10px] leading-relaxed">
              {JSON.stringify(activeRecord.provenance, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
