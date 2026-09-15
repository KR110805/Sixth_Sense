"use client";

import React from "react";
import { Radio, ShieldCheck, AlertTriangle, Clock, RefreshCw } from "lucide-react";
import { useDashboard } from "../dashboard/DashboardContext";

export const SensorNetwork: React.FC = () => {
  const { isWsConnected, isTelemetryStale, lastWsMessage } = useDashboard();

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 select-none">
      {/* Online */}
      <div className="p-3 bg-white border border-gray-200 rounded">
        <div className="flex items-center justify-between text-gray-500 text-xs font-mono">
          <span>ONLINE</span>
          <Radio className="w-3.5 h-3.5 text-green-600" />
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl font-bold font-mono text-green-600">3</span>
          <span className="text-xs text-gray-500 font-mono">Nodes Active</span>
        </div>
        <p className="text-[10px] text-gray-500 mt-0.5">GHY-01, SLG-02, TWA-03</p>
      </div>

      {/* Warning / Anomaly */}
      <div className="p-3 bg-white border border-gray-200 rounded">
        <div className="flex items-center justify-between text-gray-500 text-xs font-mono">
          <span>WARNING / ANOMALY</span>
          <AlertTriangle className="w-3.5 h-3.5 text-gray-400" />
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl font-bold font-mono text-gray-700">0</span>
          <span className="text-xs text-gray-500 font-mono">Sensors</span>
        </div>
        <p className="text-[10px] text-gray-500 mt-0.5">Nominal shear strain</p>
      </div>

      {/* Offline */}
      <div className="p-3 bg-white border border-gray-200 rounded">
        <div className="flex items-center justify-between text-gray-500 text-xs font-mono">
          <span>OFFLINE</span>
          <ShieldCheck className="w-3.5 h-3.5 text-gray-400" />
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl font-bold font-mono text-gray-700">0</span>
          <span className="text-xs text-gray-500 font-mono">Sensors</span>
        </div>
        <p className="text-[10px] text-gray-500 mt-0.5">Zero network drops</p>
      </div>

      {/* Stale Telemetry */}
      <div className="p-3 bg-white border border-gray-200 rounded">
        <div className="flex items-center justify-between text-gray-500 text-xs font-mono">
          <span>STALE TELEMETRY</span>
          <Clock className={`w-3.5 h-3.5 ${isTelemetryStale ? "text-amber-600" : "text-gray-400"}`} />
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className={`text-2xl font-bold font-mono ${isTelemetryStale ? "text-amber-600" : "text-gray-700"}`}>
            {isTelemetryStale ? "ACTIVE" : "0"}
          </span>
          <span className="text-xs text-gray-500 font-mono">Lag &gt; 30s</span>
        </div>
        <p className="text-[10px] text-gray-500 mt-0.5">
          {isWsConnected ? "1Hz WebSocket pipeline" : "Connecting..."}
        </p>
      </div>
    </div>
  );
};
