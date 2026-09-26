"use client";

import React from "react";
import { useDashboard } from "../../components/dashboard/DashboardContext";
import { synthesizeOperationalIncidents } from "../../lib/stateCommandData";
import { StateMap } from "../../components/state-command/StateMap";

export default function LiveOperationsPage() {
  const { isWsConnected, isTelemetryStale, lastWsMessage, activeAlerts } = useDashboard();
  const incidents = synthesizeOperationalIncidents(activeAlerts || []);

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">radar</span>
            <h1 className="text-xl font-bold text-[#171A1F] uppercase tracking-wide font-mono">
              LIVE OPERATIONS WATCH
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1 font-sans">
            Real-time incident dispatch stream, WebSocket event receiver, and telemetry feed monitoring.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-xs font-mono">
            <span className={`w-2 h-2 rounded-full ${isWsConnected && !isTelemetryStale ? "bg-[#16A34A] animate-pulse" : "bg-[#D97706]"}`} />
            <span className="text-[#5F6670]">SOCKET:</span>
            <span className="font-bold text-[#171A1F]">
              {isWsConnected ? (isTelemetryStale ? "DELAYED STREAM" : "LIVE WS STREAM") : "OFFLINE"}
            </span>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Map + Live Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 h-[540px] bg-white rounded border border-[#D9DDE3] overflow-hidden shadow-xs">
          <StateMap heightClassName="h-full" />
        </div>

        <div className="lg:col-span-5 space-y-4">
          {/* Active Incidents Stream */}
          <div className="bg-white border border-[#D9DDE3] rounded shadow-xs p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6670] font-mono">
                ACTIVE DISPATCH SIGNALS ({incidents.length})
              </span>
              <span className="text-[10px] text-[#16A34A] font-bold font-mono">STREAM ACTIVE</span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {incidents.map((inc) => (
                <div key={inc.id} className="p-2.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className="font-bold text-[#EA580C]">{inc.id}</span>
                    <span className="text-[#5F6670]">{!isNaN(new Date(inc.lastUpdate).getTime()) ? new Date(inc.lastUpdate).toLocaleTimeString("en-IN") : inc.lastUpdate}</span>
                  </div>
                  <p className="text-xs text-[#171A1F] font-semibold">{inc.title}</p>
                  <span className="text-[10px] text-[#5F6670] block font-mono">
                    {inc.district} • Assigned: {inc.assignedResources[0]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* WebSocket Ingest Monitor */}
          <div className="bg-white border border-[#D9DDE3] rounded shadow-xs p-4 space-y-2">
            <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
              <span className="text-[10px] font-bold uppercase text-[#1E40AF] font-mono">
                LIVE TELEMETRIC INGESTION EVENT
              </span>
              <span className="text-[10px] text-[#5F6670] font-mono">NODE-LEVEL</span>
            </div>

            {lastWsMessage ? (
              <div className="p-2.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1 font-mono text-[11px]">
                <div className="text-[#16A34A] font-bold">Node ID: {lastWsMessage.sensor_id}</div>
                <div className="text-[#5F6670]">Rain Rate: {lastWsMessage.rainfall_mm_hr ?? "—"} mm/hr</div>
                <div className="text-[#5F6670]">Pore Pressure: {lastWsMessage.pore_pressure_kpa ?? "—"} kPa</div>
                <div className="text-[#5F6670]">Tilt Angle: {lastWsMessage.tilt_deg ?? "—"}&deg;</div>
                <div className="text-[#5F6670] pt-1 border-t border-[#D9DDE3] text-[10px]">Timestamp: {lastWsMessage.timestamp}</div>
              </div>
            ) : (
              <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-center text-[#5F6670] text-xs">
                Awaiting incoming WebSocket telemetry packet...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
