"use client";

import React, { useState } from "react";
import { useDashboard } from "../dashboard/DashboardContext";
import {
  MAHARASHTRA_INCIDENTS,
  MaharashtraIncident,
} from "../../lib/maharashtraData";
import { OperationalIncident } from "../../lib/stateCommandData";

export const StateIncidentPanel: React.FC = () => {
  const { activeAlerts } = useDashboard();
  const [selectedIncident, setSelectedIncident] = useState<MaharashtraIncident | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>("ALL");
  const [drawerTab, setDrawerTab] = useState<"OVERVIEW" | "EVIDENCE" | "ASSETS" | "TIMELINE" | "BRIEF">("OVERVIEW");

  const filteredIncidents = MAHARASHTRA_INCIDENTS.filter((inc) => {
    if (activeFilter === "ALL") return true;
    if (activeFilter === "CRITICAL") return inc.severity === "CRITICAL";
    if (activeFilter === "HIGH") return inc.severity === "HIGH";
    if (activeFilter === "WARNING") return inc.severity === "WARNING";
    if (activeFilter === "ADVISORY") return inc.severity === "ADVISORY";
    if (activeFilter === "VERIFIED") return inc.verificationStatus === "VERIFIED";
    if (activeFilter === "UNDER_REVIEW") return inc.verificationStatus === "UNDER_REVIEW";
    return true;
  });

  const getSeverityStyle = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]";
      case "HIGH":
        return "bg-[#FFEDD5] text-[#EA580C] border-[#FED7AA]";
      case "WARNING":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "ADVISORY":
        return "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]";
      case "NORMAL":
      default:
        return "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]";
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Incident Command Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#DC2626]">crisis_alert</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA INCIDENT COMMAND
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] font-mono">
              {MAHARASHTRA_INCIDENTS.length} ACTIVE
            </span>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Authoritative state-level multi-hazard incident dispatch, verification, and inter-agency coordination tracking
          </p>
        </div>

        {/* Severity Filters Bar */}
        <div className="flex items-center gap-1 overflow-x-auto bg-[#F5F6F8] p-1 rounded border border-[#D9DDE3] text-xs">
          {["ALL", "HIGH", "WARNING", "ADVISORY", "VERIFIED", "UNDER_REVIEW"].map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-3 py-1.5 rounded uppercase font-semibold transition-colors whitespace-nowrap text-[11px] ${
                activeFilter === f
                  ? "bg-[#1E40AF] text-white"
                  : "text-[#5F6670] hover:text-[#171A1F]"
              }`}
            >
              {f.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Incidents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredIncidents.map((inc) => (
          <div
            key={inc.id}
            onClick={() => setSelectedIncident(inc)}
            className="p-4 rounded bg-white border border-[#D9DDE3] hover:border-[#1E40AF] hover:shadow-sm transition-all cursor-pointer space-y-3 flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-[#5F6670] font-bold font-mono">
                  {inc.id}
                </span>
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase font-mono border ${getSeverityStyle(
                    inc.severity
                  )}`}
                >
                  {inc.severity}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#171A1F] group-hover:text-[#1E40AF] transition-colors mt-2 leading-snug">
                {inc.title}
              </h3>
              <p className="text-[11px] text-[#5F6670] mt-1 line-clamp-2">
                {inc.summary}
              </p>
            </div>

            <div className="space-y-2 border-t border-[#D9DDE3] pt-2 text-[11px] text-[#5F6670]">
              <div className="flex items-center justify-between">
                <span>District:</span>
                <strong className="text-[#171A1F]">{inc.district} ({inc.division})</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Road Access:</span>
                <strong className={inc.roadAccessibility === "NORMAL" ? "text-[#16A34A]" : "text-[#D97706]"}>
                  {inc.roadAccessibility}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Verification:</span>
                <strong className="text-[#1E40AF]">{inc.verificationStatus}</strong>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] text-[#5F6670] font-mono">
                {inc.lastUpdate}
              </span>
              <span className="text-[11px] font-bold text-[#1E40AF] group-hover:underline flex items-center gap-0.5">
                Inspect Incident
                <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* DETAILED INCIDENT DRAWER */}
      {selectedIncident && (
        <div className="fixed inset-0 z-[600] flex justify-end select-none">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setSelectedIncident(null)} />
          <div className="relative w-full max-w-2xl h-full bg-white border-l border-[#D9DDE3] shadow-2xl flex flex-col z-10 text-xs text-[#171A1F]">
            {/* Drawer Header */}
            <div className="p-4 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#5F6670] font-mono">{selectedIncident.id}</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase font-mono border ${getSeverityStyle(
                      selectedIncident.severity
                    )}`}
                  >
                    {selectedIncident.severity}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded font-bold uppercase bg-[#EFF6FF] text-[#1E40AF] font-mono">
                    {selectedIncident.verificationStatus}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#171A1F] mt-1">{selectedIncident.title}</h2>
              </div>
              <button
                onClick={() => setSelectedIncident(null)}
                className="p-1.5 text-[#5F6670] hover:text-[#171A1F] rounded bg-white border border-[#D9DDE3]"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-[#D9DDE3] bg-[#F5F6F8] px-3">
              {[
                { key: "OVERVIEW", label: "Overview", icon: "info" },
                { key: "EVIDENCE", label: "Evidence Signals", icon: "science" },
                { key: "ASSETS", label: "Forces & Roads", icon: "alt_route" },
                { key: "TIMELINE", label: "Timeline", icon: "schedule" },
                { key: "BRIEF", label: "Situation Brief", icon: "assignment" },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setDrawerTab(t.key as any)}
                  className={`px-3 py-2 text-[11px] font-bold uppercase transition-colors border-b-2 flex items-center gap-1.5 ${
                    drawerTab === t.key
                      ? "border-[#1E40AF] text-[#1E40AF] bg-white"
                      : "border-transparent text-[#5F6670] hover:text-[#171A1F]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* Tab Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {drawerTab === "OVERVIEW" && (
                <div className="space-y-3">
                  <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
                    <span className="text-[10px] font-bold text-[#1E40AF] uppercase font-mono block">
                      INCIDENT LOCATION &amp; EXTENT
                    </span>
                    <div className="text-xs font-semibold text-[#171A1F]">{selectedIncident.locationName}</div>
                    <div className="text-[11px] text-[#5F6670]">
                      District: {selectedIncident.district} ({selectedIncident.division} Div.) • Road Access: {selectedIncident.roadAccessibility}
                    </div>
                    <div className="text-[11px] text-[#5F6670] mt-1">
                      {selectedIncident.affectedAreaDescription}
                    </div>
                  </div>

                  <div className="p-3 rounded bg-white border border-[#D9DDE3] space-y-1">
                    <span className="text-[10px] font-bold text-[#5F6670] uppercase font-mono block">
                      OFFICIAL SUMMARY
                    </span>
                    <p className="text-xs leading-relaxed text-[#171A1F]">{selectedIncident.summary}</p>
                  </div>
                </div>
              )}

              {drawerTab === "EVIDENCE" && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-[#5F6670] uppercase font-mono block">
                    CORROBORATING TELEMETRY &amp; GAUGES
                  </span>
                  {selectedIncident.evidenceSignals.map((ev, idx) => (
                    <div key={idx} className="p-2.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] flex items-start gap-2">
                      <span className="material-symbols-outlined text-[16px] text-[#1E40AF] mt-0.5">verified</span>
                      <span className="text-xs text-[#171A1F]">{ev}</span>
                    </div>
                  ))}
                </div>
              )}

              {drawerTab === "ASSETS" && (
                <div className="space-y-3">
                  <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
                    <span className="text-[10px] font-bold text-[#5F6670] uppercase font-mono block">
                      DISPATCHED RESPONSE FORCES
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedIncident.dispatchedForces.map((f, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded bg-white text-[#171A1F] border border-[#D9DDE3] text-xs font-medium">
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {drawerTab === "TIMELINE" && (
                <div className="space-y-2 p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                  <div className="text-[10px] font-mono text-[#5F6670]">FIRST OBSERVED: {selectedIncident.firstObserved}</div>
                  <div className="text-[10px] font-mono text-[#1E40AF]">LAST VERIFIED: {selectedIncident.lastUpdate}</div>
                </div>
              )}

              {drawerTab === "BRIEF" && (
                <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-xs leading-relaxed text-[#171A1F]">
                  State Emergency Operations Center (SEOC) logged this incident through multi-agency corroboration. Continuous communication active with local District Emergency Operations Center (DEOC).
                </div>
              )}
            </div>

            <div className="p-3 border-t border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
              <span className="text-[10px] text-[#5F6670] font-mono">
                COORDINATES: {selectedIncident.coordinates[0].toFixed(4)}°N, {selectedIncident.coordinates[1].toFixed(4)}°E
              </span>
              <button
                onClick={() => setSelectedIncident(null)}
                className="px-3 py-1.5 rounded bg-white hover:bg-[#F5F6F8] text-[#171A1F] border border-[#D9DDE3] font-medium text-xs transition-colors"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
