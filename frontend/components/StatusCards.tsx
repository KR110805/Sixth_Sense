"use client";

import React from "react";
import { Server, Database, Radio, Cpu, RefreshCw, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { SystemStatusResponse } from "../lib/api";

interface StatusCardsProps {
  status: SystemStatusResponse | null;
  loading: boolean;
  onRefresh: () => void;
}

export const StatusCards: React.FC<StatusCardsProps> = ({
  status,
  loading,
  onRefresh,
}) => {
  const getBadge = (
    val: string | undefined,
    fallbackText: string = "Awaiting data"
  ) => {
    switch (val) {
      case "ok":
        return {
          label: "OPERATIONAL",
          bg: "bg-emerald-950/80 border-emerald-800 text-emerald-300",
          dot: "bg-emerald-400",
          icon: CheckCircle2,
        };
      case "degraded":
        return {
          label: "DEGRADED",
          bg: "bg-amber-950/80 border-amber-800 text-amber-300",
          dot: "bg-amber-400",
          icon: AlertCircle,
        };
      case "unavailable":
        return {
          label: "OFFLINE",
          bg: "bg-rose-950/80 border-rose-800 text-rose-300",
          dot: "bg-rose-400",
          icon: AlertCircle,
        };
      case "not_initialized":
      default:
        return {
          label: fallbackText.toUpperCase(),
          bg: "bg-white border-gray-300 text-gray-500",
          dot: "bg-gray-400",
          icon: Clock,
        };
    }
  };

  const apiBadge = status ? getBadge(status.api.status) : getBadge("unavailable", "OFFLINE");
  const dbBadge = status ? getBadge(status.database.status) : getBadge("unavailable", "CHECKING");
  const pipelineBadge = status
    ? getBadge(status.sensor_pipeline.status, "Awaiting data")
    : getBadge("not_initialized", "Awaiting data");
  const riskBadge = status
    ? getBadge(status.risk_engine.status, "Not initialized")
    : getBadge("not_initialized", "Not initialized");

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-medium text-gray-400 text-gray-500 font-semibold flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
          Subsystem Diagnostics & Health
        </h2>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="text-xs font-mono text-gray-500 hover:text-gray-700 flex items-center gap-1 px-2.5 py-1 rounded bg-surface-raised border border-surface-border transition disabled:opacity-50"
          title="Refresh live system status"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: System / API Status */}
        <div className="bg-surface border border-surface-border rounded-lg p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded bg-surface-raised border border-surface-border text-gray-700">
                <Server className="w-4 h-4 text-sky-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">System Status</h3>
                <p className="text-xs text-gray-500">FastAPI Gateway</p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border ${apiBadge.bg}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${apiBadge.dot}`} />
              {apiBadge.label}
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-surface-border/50 text-xs font-mono text-gray-500 space-y-1">
            <div className="flex justify-between">
              <span>Endpoint:</span>
              <span className="text-gray-700">/api/v1/system/status</span>
            </div>
            <div className="flex justify-between">
              <span>DB Bridge:</span>
              <span className={status?.database.status === "ok" ? "text-green-600" : "text-amber-600"}>
                {status?.database.status === "ok"
                  ? "PostGIS Connected"
                  : status?.database.status === "degraded"
                  ? "PostGIS Missing"
                  : "Database Offline"}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Data Pipeline */}
        <div className="bg-surface border border-surface-border rounded-lg p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded bg-surface-raised border border-surface-border text-gray-700">
                <Database className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Data Pipeline</h3>
                <p className="text-xs text-gray-500">Ingestion Architecture</p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border ${pipelineBadge.bg}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${pipelineBadge.dot}`} />
              {pipelineBadge.label}
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-surface-border/50 text-xs font-mono text-gray-500 space-y-1">
            <div className="flex justify-between">
              <span>Pipeline State:</span>
              <span className="text-gray-600">Awaiting data</span>
            </div>
            <div className="flex justify-between">
              <span>Target Phase:</span>
              <span className="text-gray-600">Phase 2 Ingestion</span>
            </div>
          </div>
        </div>

        {/* Card 3: Sensor Network */}
        <div className="bg-surface border border-surface-border rounded-lg p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded bg-surface-raised border border-surface-border text-gray-700">
                <Radio className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Sensor Network</h3>
                <p className="text-xs text-gray-500">Edge & Telemetry Nodes</p>
              </div>
            </div>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border bg-white border-gray-300 text-gray-500"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
              AWAITING DATA
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-surface-border/50 text-xs font-mono text-gray-500 space-y-1">
            <div className="flex justify-between">
              <span>Connected Nodes:</span>
              <span className="text-gray-600">0 (Sim / HW)</span>
            </div>
            <div className="flex justify-between">
              <span>Protocol Broker:</span>
              <span className="text-gray-600">Decoupled REST</span>
            </div>
          </div>
        </div>

        {/* Card 4: Risk Engine */}
        <div className="bg-surface border border-surface-border rounded-lg p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded bg-surface-raised border border-surface-border text-gray-700">
                <Cpu className="w-4 h-4 text-purple-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Risk Engine</h3>
                <p className="text-xs text-gray-500">Multi-Agent Intelligence</p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border ${riskBadge.bg}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${riskBadge.dot}`} />
              {riskBadge.label}
            </span>
          </div>
          <div className="mt-4 pt-3 border-t border-surface-border/50 text-xs font-mono text-gray-500 space-y-1">
            <div className="flex justify-between">
              <span>Engine State:</span>
              <span className="text-gray-600">not_initialized</span>
            </div>
            <div className="flex justify-between">
              <span>Analysis Units:</span>
              <span className="text-gray-600">6 Agents + Super</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
