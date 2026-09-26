"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useDashboard } from "../dashboard/DashboardContext";
import {
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_CORRIDORS,
  MAHARASHTRA_RESPONSE_FORCES,
  MAHARASHTRA_FIELD_REPORTS,
  MAHARASHTRA_INCIDENTS,
} from "../../lib/maharashtraData";
import { OperationalIncident } from "../../lib/stateCommandData";

interface OperationalStatusBarProps {
  onSelectIncident?: (inc: OperationalIncident) => void;
}

export const OperationalStatusBar: React.FC<OperationalStatusBarProps> = ({
  onSelectIncident,
}) => {
  const { activeAlerts } = useDashboard();
  const [expanded, setExpanded] = useState<boolean>(false);

  // Top 3 incidents for quick feed
  const topIncidents = MAHARASHTRA_INCIDENTS.slice(0, 3);

  // Constrained corridors
  const constrainedCorridors = MAHARASHTRA_CORRIDORS
    .filter((c) => c.status !== "NORMAL")
    .slice(0, 3);

  // Top risk districts
  const topRiskDistricts = [...MAHARASHTRA_DISTRICTS]
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 3);

  // Top resources
  const topResources = MAHARASHTRA_RESPONSE_FORCES.slice(0, 3);

  // Top field reports
  const topFieldReports = MAHARASHTRA_FIELD_REPORTS.slice(0, 3);

  return (
    <footer className="bg-white border-t border-[#D9DDE3] select-none text-xs font-sans text-[#171A1F]">
      {/* COMPACT SINGLE-LINE TICKER with incident highlights */}
      <div className="flex items-center justify-between px-3 py-1.5 gap-3">
        {/* Left: Scrollable incident ticker */}
        <div className="flex items-center gap-3 overflow-x-auto min-w-0 flex-1">
          <span className="text-[10px] font-bold text-[#5F6670] uppercase font-mono shrink-0 flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px] text-[#1E40AF]">notifications_active</span>
            LIVE FEED
          </span>

          <div className="h-3.5 w-px bg-[#D9DDE3] shrink-0" />

          {topIncidents.map((inc, idx) => (
            <button
              key={inc.id}
              onClick={() => {
                const opInc: OperationalIncident = {
                  id: inc.id,
                  title: inc.title,
                  type: inc.hazardType,
                  hazardType: inc.hazardType,
                  severity: inc.severity === "NORMAL" ? "LOW" : inc.severity === "ADVISORY" ? "MODERATE" : inc.severity as any,
                  district: inc.district,
                  division: inc.division,
                  state: "Maharashtra",
                  locationName: inc.locationName,
                  coordinates: inc.coordinates,
                  verificationState: inc.verificationStatus as any,
                  firstObserved: inc.firstObserved,
                  lastUpdate: inc.lastUpdate,
                  affectedArea: inc.affectedAreaDescription,
                  accessibility: inc.roadAccessibility === "NORMAL" ? "ACCESSIBLE" : "RESTRICTED",
                  responseState: inc.responseStatus === "TEAMS_DISPATCHED" ? "DISPATCHED" : "INVESTIGATING",
                  primaryDriver: inc.summary,
                  assignedResources: inc.dispatchedForces,
                  affectedInfrastructure: [inc.locationName],
                  evidenceSummary: inc.evidenceSignals.join(" • "),
                };
                onSelectIncident?.(opInc);
              }}
              className="flex items-center gap-1.5 shrink-0 hover:text-[#1E40AF] transition-colors group"
            >
              <span className={`text-[9px] font-mono font-bold px-1 py-0.5 rounded ${
                inc.severity === "HIGH" ? "bg-[#FEE2E2] text-[#DC2626]" : "bg-[#FEF3C7] text-[#D97706]"
              }`}>
                {inc.severity}
              </span>
              <span className="text-[11px] font-medium text-[#171A1F] group-hover:text-[#1E40AF] truncate max-w-[180px]">
                {inc.locationName}
              </span>
              <span className="text-[10px] text-[#5F6670]">{inc.hazardType}</span>
              {idx < topIncidents.length - 1 && (
                <span className="text-[#D9DDE3] mx-0.5">•</span>
              )}
            </button>
          ))}
        </div>

        {/* Right: Quick links + expand */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/incidents"
            className="text-[10px] font-mono font-bold text-[#1E40AF] hover:underline shrink-0"
          >
            ALL {MAHARASHTRA_INCIDENTS.length} EVENTS →
          </Link>

          <div className="h-3.5 w-px bg-[#D9DDE3]" />

          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-[10px] font-mono font-bold text-[#5F6670] hover:text-[#171A1F] transition-colors"
          >
            <span className="material-symbols-outlined text-[14px]">
              {expanded ? "expand_more" : "expand_less"}
            </span>
          </button>
        </div>
      </div>

      {/* EXPANDED DETAILS — tabbed quick view */}
      {expanded && (
        <div className="px-3 py-2 border-t border-[#D9DDE3] bg-[#F5F6F8]">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* Risk Districts */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-[#5F6670] uppercase font-mono">TOP RISK</span>
                <Link href="/state-risk" className="text-[9px] font-bold text-[#1E40AF] hover:underline">VIEW ALL →</Link>
              </div>
              {topRiskDistricts.map((d) => (
                <div key={d.id} className="flex items-center justify-between text-[11px]">
                  <span className="text-[#171A1F] font-medium">{d.name}</span>
                  <span className="font-mono font-bold text-[#DC2626]">{d.riskScore}</span>
                </div>
              ))}
            </div>

            {/* Mobility */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-[#5F6670] uppercase font-mono">MOBILITY</span>
                <Link href="/mobility" className="text-[9px] font-bold text-[#1E40AF] hover:underline">VIEW ALL →</Link>
              </div>
              {constrainedCorridors.map((c) => (
                <div key={c.id} className="flex items-center justify-between text-[11px]">
                  <span className="text-[#171A1F] font-medium truncate max-w-[130px]">{c.name}</span>
                  <span className="text-[10px] font-mono text-[#D97706]">{c.averageSpeedKmph} km/h</span>
                </div>
              ))}
            </div>

            {/* Resources */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-[#5F6670] uppercase font-mono">FORCES</span>
                <Link href="/resources" className="text-[9px] font-bold text-[#1E40AF] hover:underline">VIEW ALL →</Link>
              </div>
              {topResources.map((r) => (
                <div key={r.id} className="flex items-center justify-between text-[11px]">
                  <span className="text-[#171A1F] font-medium truncate max-w-[130px]">{r.name}</span>
                  <span className="text-[10px] font-mono text-[#16A34A]">{r.personnelStrength} Px</span>
                </div>
              ))}
            </div>

            {/* Field Reports */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-[#5F6670] uppercase font-mono">FIELD</span>
                <Link href="/field-reports" className="text-[9px] font-bold text-[#1E40AF] hover:underline">VIEW ALL →</Link>
              </div>
              {topFieldReports.map((f) => (
                <div key={f.id} className="flex items-center justify-between text-[11px]">
                  <span className="text-[#171A1F] font-medium truncate max-w-[130px]">{f.sourceName}</span>
                  <span className="text-[9px] font-mono font-bold px-1 py-0.5 rounded bg-[#DCFCE7] text-[#166534]">
                    {f.verificationStage}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
