"use client";

import React, { useState } from "react";
import { useDashboard } from "../dashboard/DashboardContext";
import {
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_INCIDENTS,
  MAHARASHTRA_CORRIDORS,
  MAHARASHTRA_RESPONSE_FORCES,
  MAHARASHTRA_FIELD_REPORTS,
  MAHARASHTRA_INFRASTRUCTURE,
} from "../../lib/maharashtraData";

export const StateSituationStrip: React.FC = () => {
  const { activeAlerts } = useDashboard();
  const [moreExpanded, setMoreExpanded] = useState<boolean>(false);

  // 1. Operational Incidents
  const totalIncidents = MAHARASHTRA_INCIDENTS.length;
  const highIncidents = MAHARASHTRA_INCIDENTS.filter((i) => i.severity === "HIGH").length;

  // 2. Districts Requiring Attention
  const attentionDistricts = MAHARASHTRA_DISTRICTS.filter(
    (d) => d.riskLevel === "HIGH" || d.riskLevel === "WARNING"
  );

  // 3. Critical Alerts
  const alertCount = activeAlerts?.length || 2;

  // 4. Road Disruptions
  const roadDisruptions = MAHARASHTRA_CORRIDORS.filter((c) => c.status !== "NORMAL").length;

  // 5. Field Reports
  const fieldReportsCount = MAHARASHTRA_FIELD_REPORTS.length;
  const verifiedReportsCount = MAHARASHTRA_FIELD_REPORTS.filter((r) => r.verificationStage === "VERIFIED" || r.verificationStage === "ACTIONED").length;

  // Secondary metrics for expandable drawer
  const totalForces = MAHARASHTRA_RESPONSE_FORCES.reduce((acc, f) => acc + f.personnelStrength, 0);

  return (
    <section
      aria-label="State Situation Intelligence Strip"
      className="bg-white border-b border-[#D9DDE3] px-4 py-2 select-none font-sans"
    >
      <div className="flex flex-row items-center gap-3 overflow-x-auto whitespace-nowrap scrollbar-hide">
        {/* 1. ACTIVE INCIDENTS */}
        <div className="flex items-center gap-2 shrink-0">
          <label className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">ACTIVE INCIDENTS:</label>
          <span className="text-sm font-bold font-mono text-[#171A1F]">{totalIncidents}</span>
          <span className="text-[9px] px-1 py-0.5 rounded font-bold uppercase bg-[#FFEDD5] text-[#EA580C] border border-[#FED7AA]">
            {highIncidents} HIGH
          </span>
        </div>

        <div className="h-4 w-px bg-[#D9DDE3] shrink-0" />

        {/* 2. DISTRICTS AT RISK */}
        <div className="flex items-center gap-2 shrink-0">
          <label className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">DISTRICTS AT RISK:</label>
          <span className="text-sm font-bold font-mono text-[#EA580C]">{attentionDistricts.length}/36</span>
        </div>

        <div className="h-4 w-px bg-[#D9DDE3] shrink-0" />

        {/* 3. ALERTS */}
        <div className="flex items-center gap-2 shrink-0">
          <label className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">ALERTS:</label>
          <span className="text-sm font-bold font-mono text-[#DC2626]">{alertCount}</span>
        </div>

        <div className="h-4 w-px bg-[#D9DDE3] shrink-0" />

        {/* 4. ROAD DISRUPTIONS */}
        <div className="flex items-center gap-2 shrink-0">
          <label className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">ROAD DISRUPTIONS:</label>
          <span className="text-sm font-bold font-mono text-[#D97706]">{roadDisruptions}</span>
        </div>

        <div className="h-4 w-px bg-[#D9DDE3] shrink-0" />

        {/* 5. FIELD REPORTS */}
        <div className="flex items-center gap-2 shrink-0">
          <label className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">FIELD REPORTS:</label>
          <span className="text-sm font-bold font-mono text-[#16A34A]">{fieldReportsCount}</span>
          <span className="text-[9px] px-1 py-0.5 rounded font-bold uppercase bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]">
            {verifiedReportsCount} VERIFIED
          </span>
        </div>

        <div className="flex-1 min-w-[16px]" />

        {/* Action button */}
        <button
          onClick={() => setMoreExpanded(!moreExpanded)}
          className="text-[10px] text-[#1E40AF] font-bold font-mono uppercase flex items-center gap-1 hover:underline shrink-0"
        >
          {moreExpanded ? "LESS" : "MORE"}
          <span className="material-symbols-outlined text-[14px]">
            {moreExpanded ? "expand_less" : "expand_more"}
          </span>
        </button>
      </div>

      {/* SECONDARY EXPANDABLE PANEL */}
      {moreExpanded && (
        <div className="flex flex-row items-center gap-4 overflow-x-auto whitespace-nowrap scrollbar-hide mt-2 pt-2 border-t border-[#D9DDE3]">
          <div className="flex items-center gap-2 shrink-0">
            <label className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">DAM:</label>
            <span className="text-xs font-bold font-mono text-[#1E40AF]">84.2%</span>
          </div>
          <div className="h-3 w-px bg-[#D9DDE3] shrink-0" />
          <div className="flex items-center gap-2 shrink-0">
            <label className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">FORCES:</label>
            <span className="text-xs font-bold font-mono text-[#16A34A]">{totalForces.toLocaleString()}</span>
          </div>
          <div className="h-3 w-px bg-[#D9DDE3] shrink-0" />
          <div className="flex items-center gap-2 shrink-0">
            <label className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">SHELTERS:</label>
            <span className="text-xs font-bold font-mono text-[#0D9488]">8,700</span>
          </div>
          <div className="h-3 w-px bg-[#D9DDE3] shrink-0" />
          <div className="flex items-center gap-2 shrink-0">
            <label className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">FEEDS:</label>
            <span className="text-xs font-bold font-mono text-[#171A1F]">36/36</span>
          </div>
        </div>
      )}
    </section>
  );
};
