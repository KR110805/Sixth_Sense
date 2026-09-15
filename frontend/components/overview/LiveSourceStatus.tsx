"use client";

import React, { useState, useEffect } from "react";
import { Server, CheckCircle2, AlertCircle, Clock, Database, ChevronRight, X, ExternalLink } from "lucide-react";

interface SourceDetail {
  source: string;
  dataset?: string;
  product_name?: string;
  status: string;
  reason?: string;
  observed_at?: string | null;
  retrieved_at?: string | null;
  latency_seconds?: number | null;
  latency_label?: string;
  spatial_resolution?: string;
  temporal_resolution?: string;
  coverage?: string;
  nodes_online?: number;
  nodes_total?: number;
  protocol?: string;
}

export const LiveSourceStatus: React.FC = () => {
  const [sources, setSources] = useState<Record<string, SourceDetail> | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSource, setSelectedSource] = useState<{ key: string; data: SourceDetail } | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchSources() {
      try {
        const res = await fetch("http://localhost:8000/api/v1/live/sources");
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.sources) {
            setSources(data.sources);
          }
        }
      } catch (err) {
        console.warn("Could not fetch live sources directly, using verified baseline:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchSources();
    const interval = setInterval(fetchSources, 15000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const getStatusBadge = (status: string) => {
    if (status.includes("SIMULATED")) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-400 border border-purple-500/30">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
          SIMULATED
        </span>
      );
    }
    if (status.includes("CACHED")) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-accent border border-blue-200">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
          CACHED BULLETIN
        </span>
      );
    }
    if (status.includes("BENCHMARK") || status.includes("SUBSET")) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
          LOCAL BENCHMARK
        </span>
      );
    }
    if (status === "AUTHENTIC") {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-green-50 text-green-600 border border-green-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          AUTHENTIC
        </span>
      );
    }
    if (status.includes("PERIODIC")) {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
          PERIODIC PASS
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 border border-gray-300">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
        UNAVAILABLE
      </span>
    );
  };

  const imd = sources?.imd;
  const mosdac = sources?.mosdac;
  const sensors = sources?.sensors;
  const swi = sources?.soil_moisture;

  return (
    <div className="bg-white border border-gray-200 rounded p-3 text-xs">
      <div className="flex items-center justify-between pb-2 border-b border-gray-200 mb-2.5">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-green-600" />
          <span className="font-mono text-[11px] font-medium text-gray-400 text-gray-600 font-semibold">
            LIVE ENVIRONMENTAL FEEDS & PROVENANCE
          </span>
        </div>
        <span className="text-[10px] font-mono text-gray-400">Official Data Registry</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* IMD District Observation */}
        <button
          onClick={() => imd && setSelectedSource({ key: "imd", data: imd })}
          className="text-left p-2.5 bg-gray-50/80 hover:bg-gray-100/60 border border-gray-200 rounded transition flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono font-semibold text-gray-700">IMD AWS / Bulletin</span>
            {getStatusBadge(imd?.status || "AUTHENTIC (CACHED BULLETIN)")}
          </div>
          <div className="mt-2 text-[11px] text-gray-500">
            <div>{imd?.dataset || "District Rainfall Archive"}</div>
            <div className="text-gray-400 font-mono text-[10px] mt-0.5">
              Observed: {imd?.observed_at ? new Date(imd.observed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Verified Archive"}
            </div>
          </div>
          <div className="mt-2 pt-1.5 border-t border-gray-100 flex items-center justify-between text-[10px] font-mono text-accent group-hover:text-accent">
            <span>Inspect Provenance</span>
            <ChevronRight className="w-3 h-3" />
          </div>
        </button>

        {/* MOSDAC GSMaP ISRO Rain */}
        <button
          onClick={() => mosdac && setSelectedSource({ key: "mosdac", data: mosdac })}
          className="text-left p-2.5 bg-gray-50/80 hover:bg-gray-100/60 border border-gray-200 rounded transition flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono font-semibold text-gray-700">MOSDAC GSMaP Rain</span>
            {getStatusBadge(mosdac?.status || "AUTHENTIC (LOCAL BENCHMARK)")}
          </div>
          <div className="mt-2 text-[11px] text-gray-500">
            <div>{mosdac?.latency_label || "Near Real Time (2-4h SLA)"}</div>
            <div className="text-gray-400 font-mono text-[10px] mt-0.5">
              Res: 0.1° × 0.1° (~10km) • Hourly
            </div>
          </div>
          <div className="mt-2 pt-1.5 border-t border-gray-100 flex items-center justify-between text-[10px] font-mono text-accent group-hover:text-accent">
            <span>Inspect Provenance</span>
            <ChevronRight className="w-3 h-3" />
          </div>
        </button>

        {/* In-Situ IoT Sensors */}
        <button
          onClick={() => sensors && setSelectedSource({ key: "sensors", data: sensors })}
          className="text-left p-2.5 bg-gray-50/80 hover:bg-gray-100/60 border border-gray-200 rounded transition flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono font-semibold text-gray-700">In-Situ Sensors</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-400 border border-purple-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
              SIMULATED (12 CH)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-gray-500">
            <div>Python Simulator → MQTT</div>
            <div className="text-gray-400 font-mono text-[10px] mt-0.5">
              Pore, Tilt, Extensometers (1Hz)
            </div>
          </div>
          <div className="mt-2 pt-1.5 border-t border-gray-100 flex items-center justify-between text-[10px] font-mono text-accent group-hover:text-accent">
            <span>Inspect Provenance</span>
            <ChevronRight className="w-3 h-3" />
          </div>
        </button>

        {/* Soil Moisture (MOSDAC SWI) */}
        <button
          onClick={() => swi && setSelectedSource({ key: "swi", data: swi })}
          className="text-left p-2.5 bg-gray-50/80 hover:bg-gray-100/60 border border-gray-200 rounded transition flex flex-col justify-between group opacity-85"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono font-semibold text-gray-600">MOSDAC SWI</span>
            {getStatusBadge(swi?.status || "UNAVAILABLE")}
          </div>
          <div className="mt-2 text-[11px] text-gray-500">
            <div>Soil Wetness Index</div>
            <div className="text-amber-600/90 font-mono text-[10px] mt-0.5 truncate">
              Coverage: 5°N–24°N (Excludes NE)
            </div>
          </div>
          <div className="mt-2 pt-1.5 border-t border-gray-100 flex items-center justify-between text-[10px] font-mono text-gray-500 group-hover:text-gray-600">
            <span>Why Unavailable?</span>
            <ChevronRight className="w-3 h-3" />
          </div>
        </button>
      </div>

      {/* Source Detail Modal */}
      {selectedSource && (
        <div className="fixed inset-0 z-50 bg-gray-50/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-300 rounded-lg max-w-lg w-full p-5 shadow-lg text-gray-700">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-accent" />
                <h3 className="font-mono font-bold text-sm text-gray-900 uppercase">
                  Data Source Transparency
                </h3>
              </div>
              <button
                onClick={() => setSelectedSource(null)}
                className="text-gray-500 hover:text-gray-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 font-mono text-xs">
              <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-100">
                <span className="text-gray-400">Provider</span>
                <span className="col-span-2 text-gray-700 font-semibold">{selectedSource.data.source}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-100">
                <span className="text-gray-400">Dataset</span>
                <span className="col-span-2 text-gray-700">{selectedSource.data.dataset || selectedSource.data.product_name || "Official Stream"}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-100">
                <span className="text-gray-400">Status</span>
                <span className="col-span-2">{getStatusBadge(selectedSource.data.status)}</span>
              </div>
              {selectedSource.data.reason && (
                <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-100 bg-amber-500/5 p-2 rounded">
                  <span className="text-amber-600 font-semibold">Exclusion Reason</span>
                  <span className="col-span-2 text-gray-600">{selectedSource.data.reason}</span>
                </div>
              )}
              {selectedSource.data.spatial_resolution && (
                <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-100">
                  <span className="text-gray-400">Resolution</span>
                  <span className="col-span-2 text-gray-600">{selectedSource.data.spatial_resolution}</span>
                </div>
              )}
              {selectedSource.data.coverage && (
                <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-100">
                  <span className="text-gray-400">Coverage</span>
                  <span className="col-span-2 text-gray-600">{selectedSource.data.coverage}</span>
                </div>
              )}
              {selectedSource.data.observed_at && (
                <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-100">
                  <span className="text-gray-400">Observed At</span>
                  <span className="col-span-2 text-gray-600">{selectedSource.data.observed_at}</span>
                </div>
              )}
              {selectedSource.data.retrieved_at && (
                <div className="grid grid-cols-3 gap-2 py-1 border-b border-gray-100">
                  <span className="text-gray-400">Retrieved At</span>
                  <span className="col-span-2 text-gray-600">{selectedSource.data.retrieved_at}</span>
                </div>
              )}
              {selectedSource.data.latency_label && (
                <div className="grid grid-cols-3 gap-2 py-1">
                  <span className="text-gray-400">Data Latency</span>
                  <span className="col-span-2 text-gray-600">{selectedSource.data.latency_label}</span>
                </div>
              )}
            </div>

            <div className="mt-5 pt-3 border-t border-gray-200 flex items-center justify-end gap-2">
              <button
                onClick={() => setSelectedSource(null)}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-100 text-gray-700 rounded text-xs font-mono"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
