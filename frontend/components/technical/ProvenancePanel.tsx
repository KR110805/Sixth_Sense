"use client";

import React, { useState } from "react";
import { FileCheck2, Database, ShieldCheck, ChevronDown, ChevronRight, Copy, Check, ExternalLink } from "lucide-react";
import { useDashboard } from "../dashboard/DashboardContext";

export const ProvenancePanel: React.FC = () => {
  const { activeRisk, activeEnv } = useDashboard();
  const [jsonExpanded, setJsonExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const datasetRegistry = [
    {
      dataset: "MOSDAC GSMaP_ISRO Rain",
      provider: "ISRO / JAXA / IMD",
      product: "GSMaP_ISRO Gauge-Corrected Hourly Precipitation",
      spatialRes: "0.1° × 0.1° (~10 km)",
      temporalRes: "1-hour rolling interval",
      coverage: "South Asia / Indian Region",
      acquisition: "ACTIVE",
      processing: "Rolling Accumulation Matrix (1h, 3h, 6h, 24h, 72h)",
      database: "public.environmental_features",
      status: "AUTHENTIC",
    },
    {
      dataset: "Bhuvan CartoDEM 30m",
      provider: "ISRO NRSC (Bhuvan)",
      product: "Cartosat-1 Stereo DEM V3R1",
      spatialRes: "30-meter high resolution",
      temporalRes: "Static Baseline Elevation Model",
      coverage: "Pan-India Topographic Tiles",
      acquisition: "AUTHENTIC LOCAL ARCHIVE",
      processing: "Gradient Slope, Aspect Azimuth, Profile Curvature",
      database: "public.environmental_features",
      status: "AUTHENTIC",
    },
    {
      dataset: "MOSDAC Soil Wetness Index",
      provider: "ISRO SAC / MOSDAC",
      product: "SMAP L-band Radiometer SWI v1.0 beta",
      spatialRes: "0.125° Resampled (40 km native)",
      temporalRes: "3-day composite",
      coverage: "Indian Region (lat_min: 05N, lat_max: 24N, lon_min: 68E, lon_max: 90E)",
      acquisition: "OUTSIDE PRODUCT EXTENT",
      processing: "Strict Null Handling (Zero-Fabrication Policy)",
      database: "public.environmental_features (soil_wetness_index = NULL)",
      status: "UNAVAILABLE",
    },
    {
      dataset: "Sentinel-1 InSAR Coherence",
      provider: "ESA Copernicus / ISRO",
      product: "Interferometric Synthetic Aperture Radar",
      spatialRes: "10-meter Ground Resolution",
      temporalRes: "12-day repeat orbit cycle",
      coverage: "Western Ghats Sahyadri Escarpment & Konkan Range",
      acquisition: "CYCLE PENDING",
      processing: "Ascending/Descending Pair InSAR Baseline",
      database: "public.environmental_features (satellite_change = NULL)",
      status: "UNAVAILABLE",
    },
    {
      dataset: "In-Situ Geotechnical IoT",
      provider: "Ground Telemetry Station Node",
      product: "Borehole Piezometer, Inclinometer & Triaxial Accelerometer",
      spatialRes: "Point Sensor Coordinates",
      temporalRes: "1-second transmission interval",
      coverage: "Maharashtra In-Situ Arrays (MH-PUN-01, MH-RGD-02, MH-NSK-03, MH-KLP-04, MH-STR-05)",
      acquisition: "ACTIVE TELEMETRY",
      processing: "IsolationForest Anomaly Detector & Moving Averages",
      database: "public.sensor_readings",
      status: "STREAMING",
    },
  ];

  const rawProvenanceJson = {
    generated_at: new Date().toISOString(),
    crs: "EPSG:4326 (WGS84)",
    active_risk_provenance: activeRisk?.provenance || {},
    environmental_features_provenance: activeEnv?.provenance || {},
    compliance: {
      strict_non_fabrication_rule: true,
      missing_data_zero_substitution: false,
      active_weights_normalization: true,
    },
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(rawProvenanceJson, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5 select-none">
      {/* 1. Dataset Registry Table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden shadow-sm">
        <div className="p-3.5 border-b border-gray-200 bg-gray-50/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-accent" />
            <h3 className="text-xs font-bold font-mono text-gray-900 font-medium">
              Official Dataset Registry & Ingestion Audit
            </h3>
          </div>
          <span className="text-[10px] font-mono text-green-600">
            5 Registered Physical Datasets
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead>
              <tr className="border-b border-gray-200 text-[11px] font-mono text-gray-500 font-medium text-gray-400 bg-gray-50">
                <th className="py-2.5 px-3">Dataset Name</th>
                <th className="py-2.5 px-3">Provider Agency</th>
                <th className="py-2.5 px-3">Spatial Grid</th>
                <th className="py-2.5 px-3">Temporal Res</th>
                <th className="py-2.5 px-3">Acquisition Status</th>
                <th className="py-2.5 px-3">Database Target</th>
                <th className="py-2.5 px-3">Provenance Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-mono text-xs">
              {datasetRegistry.map((d, idx) => (
                <tr key={idx} className="hover:bg-gray-100/40 transition-colors">
                  <td className="py-3 px-3 font-semibold text-gray-900">{d.dataset}</td>
                  <td className="py-3 px-3 text-gray-600">{d.provider}</td>
                  <td className="py-3 px-3 text-gray-500">{d.spatialRes}</td>
                  <td className="py-3 px-3 text-gray-500">{d.temporalRes}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] uppercase border ${
                        d.acquisition.includes("ACTIVE") || d.acquisition.includes("LOCAL") || d.acquisition.includes("STREAM")
                          ? "bg-green-50 text-green-600 border-emerald-500/30 font-bold"
                          : "bg-gray-100 text-gray-500 border-gray-300"
                      }`}
                    >
                      {d.acquisition}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-gray-500 text-[11px]">{d.database}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] uppercase border font-bold ${
                        d.status === "AUTHENTIC"
                          ? "bg-green-500/15 text-green-600 border-emerald-500/40"
                          : d.status === "UNAVAILABLE"
                          ? "bg-gray-100 text-gray-500 border-gray-300"
                          : "bg-blue-50 text-accent border-blue-200"
                      }`}
                    >
                      {d.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Strict Provenance Integrity Verification Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
        <div className="p-3.5 bg-white border border-gray-200 rounded space-y-1">
          <div className="flex items-center gap-1.5 text-green-600 font-bold text-[11px] uppercase">
            <ShieldCheck className="w-4 h-4" />
            <span>Zero-Fabrication Policy</span>
          </div>
          <p className="text-gray-600 text-[11px] leading-relaxed">
            Missing features (such as MOSDAC Soil Wetness Index outside the 5°N–24°N boundary) remain strictly NULL. Values are NEVER substituted with artificial zeroes or synthetic numbers.
          </p>
        </div>

        <div className="p-3.5 bg-white border border-gray-200 rounded space-y-1">
          <div className="flex items-center gap-1.5 text-accent font-bold text-[11px] uppercase">
            <Database className="w-4 h-4" />
            <span>Spatial Alignment</span>
          </div>
          <p className="text-gray-600 text-[11px] leading-relaxed">
            All atmospheric, topographic, and in-situ observations are aligned to WGS84 coordinates (EPSG:4326) and stored in PostGIS geometry columns.
          </p>
        </div>

        <div className="p-3.5 bg-white border border-gray-200 rounded space-y-1">
          <div className="flex items-center gap-1.5 text-amber-600 font-bold text-[11px] uppercase">
            <FileCheck2 className="w-4 h-4" />
            <span>Active Weight Normalization</span>
          </div>
          <p className="text-gray-600 text-[11px] leading-relaxed">
            When authentic datasets are unavailable, the risk model dynamically renormalizes the remaining active weights so total contribution always sums to exactly 100%.
          </p>
        </div>
      </div>

      {/* 3. Collapsible Technical Provenance JSON (Hidden by default) */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <button
          onClick={() => setJsonExpanded(!jsonExpanded)}
          className="w-full p-3.5 bg-gray-50 hover:bg-gray-50/80 flex items-center justify-between transition-colors text-left"
        >
          <div className="flex items-center gap-2">
            {jsonExpanded ? <ChevronDown className="w-4 h-4 text-accent" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
            <span className="font-mono text-xs font-bold text-gray-900 uppercase">
              Technical Provenance Metadata (Raw JSON Payload)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-100 text-gray-500">
              Collapsed by default
            </span>
          </div>
          <span className="text-xs font-mono text-accent">
            {jsonExpanded ? "Click to collapse" : "Click to inspect"}
          </span>
        </button>

        {jsonExpanded && (
          <div className="p-4 border-t border-gray-200 bg-gray-50 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-gray-500 text-[11px]">Machine-verifiable JSON audit record</span>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-700 text-xs transition-colors border border-gray-300"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied" : "Copy JSON"}</span>
              </button>
            </div>
            <pre className="p-3 bg-black/70 rounded border border-gray-200 text-gray-600 text-[11px] overflow-x-auto max-h-96 leading-relaxed">
              {JSON.stringify(rawProvenanceJson, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
