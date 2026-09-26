"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useDashboard } from "../dashboard/DashboardContext";
import {
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_INCIDENTS,
  MaharashtraDistrict,
  MaharashtraIncident,
} from "../../lib/maharashtraData";
import { StateDistrictRecord, OperationalIncident, STATE_DISTRICTS } from "../../lib/stateCommandData";
import { StateSituationBrief } from "./StateSituationBrief";
import { FullAssessmentDrawer } from "./FullAssessmentDrawer";

interface StateIntelligencePanelProps {
  onOpenDistrictDrawer?: (district: StateDistrictRecord) => void;
  onOpenIncidentDrawer?: (incident: OperationalIncident) => void;
  onToggleCollapse?: () => void;
  onOpenCopilot?: () => void;
}

export const StateIntelligencePanel: React.FC<StateIntelligencePanelProps> = ({
  onOpenDistrictDrawer,
  onOpenIncidentDrawer,
  onToggleCollapse,
  onOpenCopilot,
}) => {
  const {
    selectedDistrict,
    setSelectedDistrict,
    selectedIncidentId,
    setSelectedIncidentId,
  } = useDashboard();

  const [assessmentDrawerOpen, setAssessmentDrawerOpen] = useState(false);

  // Find active district or incident object if selected
  const activeDistrictRecord = MAHARASHTRA_DISTRICTS.find(
    (d) => d.id === selectedDistrict || d.name === selectedDistrict
  );
  const activeIncidentRecord = MAHARASHTRA_INCIDENTS.find(
    (i) => i.id === selectedIncidentId
  );

  // Helper for severity badge in light theme
  const getSeverityBadge = (level: string) => {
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
    <>
      <aside className="w-full h-full bg-white border-l border-[#D9DDE3] flex flex-col justify-between overflow-hidden select-none font-sans text-xs text-[#171A1F]">
        {/* Console Top Header */}
        <div className="px-2.5 py-1.5 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <span className="material-symbols-outlined text-[16px] text-[#1E40AF] shrink-0">dashboard</span>
            <span className="font-bold text-[11px] uppercase tracking-wide text-[#171A1F] font-mono truncate">
              {activeIncidentRecord
                ? "INCIDENT INTELLIGENCE"
                : activeDistrictRecord
                ? `${activeDistrictRecord.name.toUpperCase()} INTELLIGENCE`
                : "STATE INTELLIGENCE"}
            </span>
            <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] font-mono font-bold shrink-0">
              ELEVATED
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onOpenCopilot && (
              <button
                onClick={onOpenCopilot}
                className="px-2 py-0.5 rounded bg-[#1E40AF] text-white hover:bg-[#1D4ED8] font-mono font-bold text-[10px] flex items-center gap-1 transition-colors shadow-2xs"
                title="Open Operational Intelligence Copilot"
              >
                <span className="material-symbols-outlined text-[13px]">smart_toy</span>
                <span>COPILOT</span>
              </button>
            )}

            {(selectedDistrict || selectedIncidentId) && (
              <button
                onClick={() => {
                  setSelectedDistrict(null);
                  setSelectedIncidentId(null);
                }}
                className="text-[10px] text-[#1E40AF] hover:underline font-bold font-mono px-1.5 py-0.5 rounded bg-white border border-[#D9DDE3]"
              >
                OVERVIEW
              </button>
            )}

            {onToggleCollapse && (
              <button
                onClick={onToggleCollapse}
                className="p-1 rounded text-[#5F6670] hover:text-[#171A1F] hover:bg-[#E5E7EB] transition-colors"
                title="Hide Intelligence Panel"
                aria-label="Hide Intelligence Panel"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Console Content Body */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
          {/* CASE 1: SPECIFIC INCIDENT SELECTED */}
          {activeIncidentRecord ? (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-[#F5F6F8] border border-[#D9DDE3] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-[#5F6670] font-bold font-mono">
                    {activeIncidentRecord.id}
                  </span>
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase border ${getSeverityBadge(
                      activeIncidentRecord.severity
                    )}`}
                  >
                    {activeIncidentRecord.severity}
                  </span>
                </div>

                <div className="font-bold text-sm text-[#171A1F] leading-tight">
                  {activeIncidentRecord.title}
                </div>

                <div className="text-[11px] text-[#5F6670] space-y-1">
                  <div>
                    <strong>Location:</strong> {activeIncidentRecord.locationName}
                  </div>
                  <div>
                    <strong>District:</strong> {activeIncidentRecord.district} ({activeIncidentRecord.division} Div.)
                  </div>
                  <div>
                    <strong>Road Access:</strong> {activeIncidentRecord.roadAccessibility}
                  </div>
                </div>

                <div className="text-[11px] text-[#171A1F] p-2 rounded bg-white border border-[#D9DDE3] leading-relaxed">
                  {activeIncidentRecord.summary}
                </div>
              </div>

              {/* Action Button to open full incident drawer */}
              <button
                onClick={() => {
                  const opInc: OperationalIncident = {
                    id: activeIncidentRecord.id,
                    title: activeIncidentRecord.title,
                    type: activeIncidentRecord.hazardType,
                    hazardType: activeIncidentRecord.hazardType,
                    severity: activeIncidentRecord.severity === "NORMAL" ? "LOW" : activeIncidentRecord.severity === "ADVISORY" ? "MODERATE" : activeIncidentRecord.severity as any,
                    district: activeIncidentRecord.district,
                    division: activeIncidentRecord.division,
                    state: "Maharashtra",
                    locationName: activeIncidentRecord.locationName,
                    coordinates: activeIncidentRecord.coordinates,
                    verificationState: activeIncidentRecord.verificationStatus as any,
                    firstObserved: activeIncidentRecord.firstObserved,
                    lastUpdate: activeIncidentRecord.lastUpdate,
                    affectedArea: activeIncidentRecord.affectedAreaDescription,
                    accessibility: activeIncidentRecord.roadAccessibility === "NORMAL" ? "ACCESSIBLE" : "RESTRICTED",
                    responseState: activeIncidentRecord.responseStatus === "TEAMS_DISPATCHED" ? "DISPATCHED" : "INVESTIGATING",
                    primaryDriver: activeIncidentRecord.summary,
                    assignedResources: activeIncidentRecord.dispatchedForces,
                    affectedInfrastructure: [activeIncidentRecord.locationName],
                    evidenceSummary: activeIncidentRecord.evidenceSignals.join(" • "),
                  };
                  onOpenIncidentDrawer?.(opInc);
                }}
                className="w-full py-2 px-3 rounded-md bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <span>OPEN INCIDENT LIFECYCLE</span>
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </button>
            </div>
          ) : activeDistrictRecord ? (
            /* CASE 2: SPECIFIC DISTRICT SELECTED (Section 20) */
            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-[#F5F6F8] border border-[#D9DDE3] space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-[#171A1F]">{activeDistrictRecord.name}</h3>
                    <span className="text-[10px] text-[#5F6670]">{activeDistrictRecord.marathiName} • {activeDistrictRecord.division} Division</span>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase border ${getSeverityBadge(
                      activeDistrictRecord.riskLevel
                    )}`}
                  >
                    {activeDistrictRecord.riskLevel} ({activeDistrictRecord.riskScore})
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  <div className="p-2 rounded bg-white border border-[#D9DDE3]">
                    <span className="text-[9px] text-[#5F6670] uppercase block">Active Incidents</span>
                    <span className="font-bold text-sm text-[#DC2626] font-mono">{activeDistrictRecord.activeIncidentsCount}</span>
                  </div>
                  <div className="p-2 rounded bg-white border border-[#D9DDE3]">
                    <span className="text-[9px] text-[#5F6670] uppercase block">Road Access</span>
                    <span className="font-bold text-xs text-[#D97706]">{activeDistrictRecord.roadAccess}</span>
                  </div>
                </div>

                <div className="text-[11px] text-[#5F6670] space-y-1 pt-1">
                  <div><strong>Primary Hazards:</strong> {activeDistrictRecord.primaryHazards.join(", ")}</div>
                  <div><strong>Weather:</strong> {activeDistrictRecord.weatherSummary}</div>
                  <div><strong>Assigned Force:</strong> {activeDistrictRecord.assignedSDRFForce}</div>
                </div>
              </div>

              {/* Action Button to open District Situation Drawer */}
              <button
                onClick={() => {
                  const match = STATE_DISTRICTS.find((d) => d.id === activeDistrictRecord.id);
                  if (match) {
                    onOpenDistrictDrawer?.(match);
                  }
                }}
                className="w-full py-2 px-3 rounded-md bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <span>OPEN DISTRICT OPERATIONS</span>
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </button>
            </div>
          ) : (
            /* CASE 3: DEFAULT STATE LEVEL BRIEF (Section 16) */
            <StateSituationBrief
              onOpenFullAssessment={() => setAssessmentDrawerOpen(true)}
            />
          )}
        </div>

        {/* Console Footer */}
        <div className="px-2.5 py-1.5 border-t border-[#D9DDE3] bg-[#F5F6F8] text-[10px] text-[#5F6670] flex items-center justify-between font-mono">
          <span>SDMA DIRECTIVE: ACTIVE</span>
          <span className="text-[#16A34A] font-bold">FEEDS VERIFIED</span>
        </div>
      </aside>

      {/* Full Assessment Drawer */}
      {assessmentDrawerOpen && (
        <FullAssessmentDrawer onClose={() => setAssessmentDrawerOpen(false)} />
      )}
    </>
  );
};
