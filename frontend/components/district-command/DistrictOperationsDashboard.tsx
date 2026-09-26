"use client";

import React, { useState, useEffect } from "react";
import {
  getDistrictDataset,
  DistrictIncident,
  DistrictResource,
  DistrictInfrastructure,
  DistrictMobilityCorridor,
  DistrictShelter,
  DistrictTaluka,
  VerificationStatus,
  IncidentLifecycleStage,
} from "../../lib/districtData";
import { DistrictOperationsHeader } from "./DistrictOperationsHeader";
import { DistrictMap } from "./DistrictMap";
import { DistrictIncidentQueue } from "./DistrictIncidentQueue";
import { DistrictIncidentDrawer } from "./DistrictIncidentDrawer";
import { DistrictAlertQueue } from "./DistrictAlertQueue";
import { DistrictResourcesTable } from "./DistrictResourcesTable";
import { DistrictInfrastructureTable } from "./DistrictInfrastructureTable";
import { DistrictMobilityLedger } from "./DistrictMobilityLedger";
import { DistrictSheltersTable } from "./DistrictSheltersTable";
import { DistrictFieldIntelligence } from "./DistrictFieldIntelligence";
import { DistrictWeatherHydrologyPanel } from "./DistrictWeatherHydrologyPanel";
import { SafeRouteSimulation } from "../response-planning/SafeRouteSimulation";
import { CopilotDrawer } from "../state-command/CopilotDrawer";
import { useAuthority } from "../auth/AuthorityContext";

interface DistrictOperationsDashboardProps {
  districtId: string;
}

type DistrictOperationsTab =
  | "MAP_SITUATION"
  | "RESPONSE_PLANNING"
  | "INCIDENTS"
  | "ALERTS"
  | "RESOURCES"
  | "INFRASTRUCTURE"
  | "MOBILITY"
  | "SHELTERS"
  | "FIELD_REPORTS"
  | "WEATHER";

export const DistrictOperationsDashboard: React.FC<DistrictOperationsDashboardProps> = ({
  districtId,
}) => {
  const { user } = useAuthority();
  const dataset = getDistrictDataset(districtId);

  const [activeTab, setActiveTab] = useState<DistrictOperationsTab>("MAP_SITUATION");
  const [selectedTalukaId, setSelectedTalukaId] = useState<string>("ALL");
  const [localIncidents, setLocalIncidents] = useState<DistrictIncident[]>(dataset.incidents);
  const [selectedIncident, setSelectedIncident] = useState<DistrictIncident | null>(null);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [actionSuccessNotice, setActionSuccessNotice] = useState<string | null>(null);

  // Sync dataset if districtId changes
  useEffect(() => {
    setLocalIncidents(dataset.incidents);
    setSelectedTalukaId("ALL");
    setSelectedIncident(null);
  }, [districtId]);

  // Handle Local Incident Verification
  const handleVerifyIncident = async (incidentId: string, status: VerificationStatus) => {
    setLocalIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id === incidentId) {
          return {
            ...inc,
            verificationStatus: status,
            stage: status === "VERIFIED" && (inc.stage === "REPORTED" || inc.stage === "VERIFYING") ? "CONFIRMED" : inc.stage,
            lastUpdate: "Just now",
          };
        }
        return inc;
      })
    );

    if (selectedIncident && selectedIncident.id === incidentId) {
      setSelectedIncident((prev) =>
        prev
          ? {
              ...prev,
              verificationStatus: status,
              stage: status === "VERIFIED" && (prev.stage === "REPORTED" || prev.stage === "VERIFYING") ? "CONFIRMED" : prev.stage,
              lastUpdate: "Just now",
            }
          : null
      );
    }

    setActionSuccessNotice(`Incident ${incidentId} marked as ${status} by ${user.displayName}`);
    setTimeout(() => setActionSuccessNotice(null), 4000);

    // Call backend API if available
    try {
      await fetch(
        `http://localhost:8000/api/v1/maharashtra/incidents/${incidentId}/verify?verification_status=${status}&officer_name=${encodeURIComponent(
          user.displayName
        )}`,
        { method: "POST" }
      );
    } catch (e) {
      // Handled gracefully
    }
  };

  // Handle Lifecycle Stage Transition
  const handleTransitionStage = async (incidentId: string, nextStage: IncidentLifecycleStage) => {
    setLocalIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id === incidentId) {
          return {
            ...inc,
            stage: nextStage,
            lastUpdate: "Just now",
          };
        }
        return inc;
      })
    );

    if (selectedIncident && selectedIncident.id === incidentId) {
      setSelectedIncident((prev) =>
        prev ? { ...prev, stage: nextStage, lastUpdate: "Just now" } : null
      );
    }

    setActionSuccessNotice(`Incident ${incidentId} advanced to ${nextStage}`);
    setTimeout(() => setActionSuccessNotice(null), 4000);

    // Call backend API if available
    try {
      await fetch(
        `http://localhost:8000/api/v1/maharashtra/incidents/${incidentId}/stage?stage=${nextStage}&notes=${encodeURIComponent(
          "Advanced by " + user.displayName
        )}`,
        { method: "PATCH" }
      );
    } catch (e) {
      // Handled gracefully
    }
  };

  // Handle State Escalation
  const handleEscalateToState = async (incidentId: string, reason: string) => {
    setLocalIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id === incidentId) {
          return {
            ...inc,
            escalatedToState: true,
            escalationReason: reason,
            lastUpdate: "Just now",
          };
        }
        return inc;
      })
    );

    if (selectedIncident && selectedIncident.id === incidentId) {
      setSelectedIncident((prev) =>
        prev
          ? {
              ...prev,
              escalatedToState: true,
              escalationReason: reason,
              lastUpdate: "Just now",
            }
          : null
      );
    }

    setActionSuccessNotice(`Incident ${incidentId} officially escalated to Maharashtra State SEOC`);
    setTimeout(() => setActionSuccessNotice(null), 4000);

    // Call backend API if available
    try {
      await fetch(
        `http://localhost:8000/api/v1/maharashtra/incidents/${incidentId}/escalate?reason=${encodeURIComponent(
          reason
        )}&officer_name=${encodeURIComponent(user.displayName)}`,
        { method: "POST" }
      );
    } catch (e) {
      // Handled gracefully
    }
  };

  const unverifiedCount = localIncidents.filter((i) => i.verificationStatus === "UNVERIFIED").length;
  const activeRestrictions = dataset.corridors.filter((c) => c.currentStatus !== "OPEN").length;

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex flex-col font-sans text-xs text-[#171A1F]">
      {/* 1. District Operational Header */}
      <DistrictOperationsHeader
        district={{
          districtId: dataset.districtId,
          name: dataset.name,
          marathiName: dataset.marathiName,
          division: dataset.division,
          headquarters: dataset.headquarters,
          riskScore: dataset.riskScore,
          riskLevel: dataset.riskLevel,
          activeIncidentsCount: localIncidents.length,
          unverifiedIncidentsCount: unverifiedCount,
          activeAlertsCount: dataset.alerts.length,
          activeRestrictionsCount: activeRestrictions,
        }}
        onOpenCopilot={() => setIsCopilotOpen(true)}
        onOpenResponsePlanning={() => setActiveTab("RESPONSE_PLANNING")}
      />

      {/* Action Notice Toast */}
      {actionSuccessNotice && (
        <div className="bg-[#DCFCE7] border-b border-[#BBF7D0] px-4 py-2 text-xs font-mono font-bold text-[#16A34A] flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">verified</span>
            <span>{actionSuccessNotice}</span>
          </div>
          <button onClick={() => setActionSuccessNotice(null)} className="text-[#16A34A] hover:opacity-75">
            ✕
          </button>
        </div>
      )}

      {/* 2. Operational Control & Sub-Navigation Strip */}
      <div className="bg-white border-b border-[#D9DDE3] px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
        {/* Taluka Selector */}
        <div className="flex items-center gap-2">
          <label className="text-[10px] font-mono font-bold text-[#5F6670] uppercase flex items-center gap-1">
            <span className="material-symbols-outlined text-[13px]">tune</span>
            TALUKA SECTOR:
          </label>
          <select
            value={selectedTalukaId}
            onChange={(e) => setSelectedTalukaId(e.target.value)}
            className="px-2 py-1 rounded bg-[#F5F6F8] border border-[#D9DDE3] font-mono font-bold text-[11px] text-[#171A1F] focus:outline-none"
            aria-label="Filter district by taluka"
          >
            <option value="ALL">ALL TALUKAS ({dataset.talukas.length})</option>
            {dataset.talukas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.marathiName}) • Risk: {t.riskScore}
              </option>
            ))}
          </select>
        </div>

        {/* Tab Navigation Buttons */}
        <div className="flex items-center gap-1 overflow-x-auto text-[11px] font-mono font-bold">
          <button
            onClick={() => setActiveTab("MAP_SITUATION")}
            className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
              activeTab === "MAP_SITUATION"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "bg-white text-[#5F6670] hover:bg-[#F5F6F8] border border-[#D9DDE3]"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">map</span>
            MAP & SITUATION
          </button>

          <button
            id="tab-response-planning"
            onClick={() => setActiveTab("RESPONSE_PLANNING")}
            className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
              activeTab === "RESPONSE_PLANNING"
                ? "bg-[#0D9488] text-white shadow-xs"
                : "bg-white text-[#0D9488] hover:bg-[#F0FDFA] border border-[#99F6E4]"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">alt_route</span>
            RESPONSE PLANNING
          </button>

          <button
            onClick={() => setActiveTab("INCIDENTS")}
            className={`px-2 py-1 rounded transition-colors flex items-center gap-1 ${
              activeTab === "INCIDENTS"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "bg-white text-[#5F6670] hover:bg-[#F5F6F8] border border-[#D9DDE3]"
            }`}
          >
            INCIDENTS ({localIncidents.length})
            {unverifiedCount > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C] animate-pulse"></span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("ALERTS")}
            className={`px-2 py-1 rounded transition-colors ${
              activeTab === "ALERTS"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "bg-white text-[#5F6670] hover:bg-[#F5F6F8] border border-[#D9DDE3]"
            }`}
          >
            ALERTS ({dataset.alerts.length})
          </button>

          <button
            onClick={() => setActiveTab("RESOURCES")}
            className={`px-2 py-1 rounded transition-colors ${
              activeTab === "RESOURCES"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "bg-white text-[#5F6670] hover:bg-[#F5F6F8] border border-[#D9DDE3]"
            }`}
          >
            FORCES ({dataset.resources.length})
          </button>

          <button
            onClick={() => setActiveTab("INFRASTRUCTURE")}
            className={`px-2 py-1 rounded transition-colors ${
              activeTab === "INFRASTRUCTURE"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "bg-white text-[#5F6670] hover:bg-[#F5F6F8] border border-[#D9DDE3]"
            }`}
          >
            INFRA ({dataset.infrastructure.length})
          </button>

          <button
            onClick={() => setActiveTab("MOBILITY")}
            className={`px-2 py-1 rounded transition-colors ${
              activeTab === "MOBILITY"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "bg-white text-[#5F6670] hover:bg-[#F5F6F8] border border-[#D9DDE3]"
            }`}
          >
            ROADS ({dataset.corridors.length})
          </button>

          <button
            onClick={() => setActiveTab("SHELTERS")}
            className={`px-2 py-1 rounded transition-colors ${
              activeTab === "SHELTERS"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "bg-white text-[#5F6670] hover:bg-[#F5F6F8] border border-[#D9DDE3]"
            }`}
          >
            SHELTERS ({dataset.shelters.length})
          </button>

          <button
            onClick={() => setActiveTab("FIELD_REPORTS")}
            className={`px-2 py-1 rounded transition-colors ${
              activeTab === "FIELD_REPORTS"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "bg-white text-[#5F6670] hover:bg-[#F5F6F8] border border-[#D9DDE3]"
            }`}
          >
            FIELD ({dataset.fieldReports.length})
          </button>

          <button
            onClick={() => setActiveTab("WEATHER")}
            className={`px-2 py-1 rounded transition-colors ${
              activeTab === "WEATHER"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "bg-white text-[#5F6670] hover:bg-[#F5F6F8] border border-[#D9DDE3]"
            }`}
          >
            WEATHER & DAMS
          </button>
        </div>
      </div>

      {/* 3. Main Operational Content Body */}
      <main className="flex-1 p-3 overflow-hidden flex flex-col">
        {activeTab === "MAP_SITUATION" && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[580px]">
            {/* GIS MAP Workspace (70% on desktop) */}
            <div className="lg:col-span-8 xl:col-span-9 h-full flex flex-col min-h-[500px]">
              <DistrictMap
                districtId={dataset.districtId}
                districtCoordinates={dataset.coordinates}
                talukas={dataset.talukas}
                incidents={localIncidents}
                resources={dataset.resources}
                infrastructure={dataset.infrastructure}
                corridors={dataset.corridors}
                shelters={dataset.shelters}
                fieldReports={dataset.fieldReports}
                selectedTalukaId={selectedTalukaId === "ALL" ? undefined : selectedTalukaId}
                onSelectIncident={(inc) => setSelectedIncident(inc)}
                onSelectTaluka={(t) => setSelectedTalukaId(t.id)}
                heightClassName="h-full min-h-[520px]"
              />
            </div>

            {/* Right Attention & Command Ledger (30% on desktop) */}
            <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-2.5 overflow-y-auto max-h-[calc(100vh-140px)]">
              {/* Critical Attention Strip */}
              <div className="bg-white p-3 rounded border border-[#D9DDE3] shadow-xs">
                <div className="flex items-center justify-between pb-1.5 border-b border-[#D9DDE3]">
                  <span className="font-mono font-bold text-[10px] text-[#DC2626] uppercase tracking-wider flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626] animate-ping"></span>
                    PRIORITY OPERATIONAL ATTENTION
                  </span>
                  <span className="text-[10px] font-mono text-[#5F6670]">{localIncidents.length} INCIDENTS</span>
                </div>

                <div className="divide-y divide-[#E5E7EB] mt-1">
                  {localIncidents.slice(0, 3).map((inc) => (
                    <div
                      key={inc.id}
                      onClick={() => setSelectedIncident(inc)}
                      className="py-2 hover:bg-[#F9FAFB] cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="font-mono font-bold text-[10px] text-[#171A1F]">{inc.id}</span>
                        <span
                          className={`text-[9px] font-mono font-bold px-1 rounded ${
                            inc.severity === "HIGH" || inc.severity === "CRITICAL"
                              ? "bg-[#FEE2E2] text-[#DC2626]"
                              : "bg-[#FEF3C7] text-[#D97706]"
                          }`}
                        >
                          {inc.severity}
                        </span>
                      </div>
                      <div className="font-bold text-[#171A1F] text-[11px] leading-snug">{inc.title}</div>
                      <div className="text-[10px] text-[#5F6670] mt-0.5">
                        {inc.taluka} • <strong className="text-[#1E40AF]">{inc.stage}</strong>
                        {inc.verificationStatus === "UNVERIFIED" && (
                          <span className="text-[#D97706] font-bold ml-1">• UNVERIFIED</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dam & Outflow Telemetry */}
              <div className="bg-white p-3 rounded border border-[#D9DDE3] shadow-xs">
                <div className="flex items-center justify-between pb-1.5 border-b border-[#D9DDE3]">
                  <span className="font-mono font-bold text-[10px] text-[#1E40AF] uppercase tracking-wider">
                    DAM STORAGE & DISCHARGE
                  </span>
                  <span className="text-[10px] font-mono text-[#16A34A] font-bold">AUTHENTIC WRD</span>
                </div>
                <div className="mt-2 space-y-2 text-[11px]">
                  <div>
                    <div className="flex justify-between font-mono">
                      <span>Khadakwasla Dam</span>
                      <strong className="text-[#DC2626]">4,200 CUSECS (98.4%)</strong>
                    </div>
                    <div className="w-full bg-[#E5E7EB] h-1.5 rounded-full overflow-hidden mt-1">
                      <div className="bg-[#DC2626] h-full" style={{ width: "98.4%" }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between font-mono">
                      <span>Panshet Dam</span>
                      <strong>96.8% (10.65 TMC)</strong>
                    </div>
                    <div className="w-full bg-[#E5E7EB] h-1.5 rounded-full overflow-hidden mt-1">
                      <div className="bg-[#1E40AF] h-full" style={{ width: "96.8%" }}></div>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between font-mono">
                      <span>Mulshi Hydro Dam</span>
                      <strong>94.2% (20.5 TMC)</strong>
                    </div>
                    <div className="w-full bg-[#E5E7EB] h-1.5 rounded-full overflow-hidden mt-1">
                      <div className="bg-[#1E40AF] h-full" style={{ width: "94.2%" }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Road Chokepoints */}
              <div className="bg-white p-3 rounded border border-[#D9DDE3] shadow-xs">
                <div className="flex items-center justify-between pb-1.5 border-b border-[#D9DDE3]">
                  <span className="font-mono font-bold text-[10px] text-[#D97706] uppercase tracking-wider">
                    ACTIVE GHAT RESTRICTIONS
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[#DC2626]">{activeRestrictions} ACTIVE</span>
                </div>
                <div className="mt-2 space-y-1.5 text-[11px]">
                  {dataset.corridors
                    .filter((c) => c.currentStatus !== "OPEN")
                    .map((c) => (
                      <div key={c.id} className="p-1.5 rounded bg-[#FEF3C7] border border-[#FDE68A]">
                        <strong className="text-[#92400E] block">{c.corridorName}</strong>
                        <span className="text-[10px] text-[#78350F] mt-0.5 block">{c.activeRestriction}</span>
                      </div>
                    ))}
                </div>
              </div>

              {/* Rapid Action Buttons */}
              <div className="bg-white p-3 rounded border border-[#D9DDE3] shadow-xs space-y-1.5">
                <span className="font-mono font-bold text-[10px] text-[#5F6670] uppercase tracking-wider block">
                  DISTRICT DISPATCH ACTIONS
                </span>
                <button
                  onClick={() => setActiveTab("RESPONSE_PLANNING")}
                  className="w-full py-1.5 rounded bg-[#0D9488] hover:bg-[#0F766E] text-white font-mono font-bold text-[11px] transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[15px]">alt_route</span>
                  SIMULATE SAFE ROUTE
                </button>
                <button
                  onClick={() => setIsCopilotOpen(true)}
                  className="w-full py-1.5 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono font-bold text-[11px] transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[15px]">smart_toy</span>
                  ASK DISTRICT COPILOT
                </button>
                <button
                  onClick={() => setActiveTab("INCIDENTS")}
                  className="w-full py-1.5 rounded bg-white hover:bg-[#F5F6F8] text-[#171A1F] border border-[#D9DDE3] font-mono font-bold text-[11px] transition-colors"
                >
                  MANAGE INCIDENT QUEUE →
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "RESPONSE_PLANNING" && (
          <div className="flex-1 overflow-hidden min-h-[640px]">
            <SafeRouteSimulation
              initialDistrictId={dataset.districtId}
              initialIncidentId={selectedIncident?.id}
            />
          </div>
        )}

        {activeTab === "INCIDENTS" && (
          <div className="flex-1 overflow-hidden">
            <DistrictIncidentQueue
              incidents={localIncidents}
              selectedTalukaId={selectedTalukaId === "ALL" ? undefined : selectedTalukaId}
              onSelectIncident={(inc) => setSelectedIncident(inc)}
              onVerifyIncident={handleVerifyIncident}
              onTransitionStage={handleTransitionStage}
              onEscalateToState={handleEscalateToState}
            />
          </div>
        )}

        {activeTab === "ALERTS" && (
          <div className="flex-1 overflow-hidden">
            <DistrictAlertQueue
              alerts={dataset.alerts}
              selectedTalukaId={selectedTalukaId === "ALL" ? undefined : selectedTalukaId}
            />
          </div>
        )}

        {activeTab === "RESOURCES" && (
          <div className="flex-1 overflow-hidden">
            <DistrictResourcesTable
              resources={dataset.resources}
              selectedTalukaId={selectedTalukaId === "ALL" ? undefined : selectedTalukaId}
            />
          </div>
        )}

        {activeTab === "INFRASTRUCTURE" && (
          <div className="flex-1 overflow-hidden">
            <DistrictInfrastructureTable
              infrastructure={dataset.infrastructure}
              selectedTalukaId={selectedTalukaId === "ALL" ? undefined : selectedTalukaId}
            />
          </div>
        )}

        {activeTab === "MOBILITY" && (
          <div className="flex-1 overflow-hidden">
            <DistrictMobilityLedger
              corridors={dataset.corridors}
              selectedTalukaId={selectedTalukaId === "ALL" ? undefined : selectedTalukaId}
            />
          </div>
        )}

        {activeTab === "SHELTERS" && (
          <div className="flex-1 overflow-hidden">
            <DistrictSheltersTable
              shelters={dataset.shelters}
              selectedTalukaId={selectedTalukaId === "ALL" ? undefined : selectedTalukaId}
            />
          </div>
        )}

        {activeTab === "FIELD_REPORTS" && (
          <div className="flex-1 overflow-hidden">
            <DistrictFieldIntelligence
              reports={dataset.fieldReports}
              selectedTalukaId={selectedTalukaId === "ALL" ? undefined : selectedTalukaId}
            />
          </div>
        )}

        {activeTab === "WEATHER" && (
          <div className="flex-1 overflow-y-auto">
            <DistrictWeatherHydrologyPanel
              weather={dataset.weather}
              hydrology={dataset.hydrology}
            />
          </div>
        )}
      </main>

      {/* Incident Detail Drawer */}
      {selectedIncident && (
        <DistrictIncidentDrawer
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
          onVerifyIncident={handleVerifyIncident}
          onTransitionStage={handleTransitionStage}
          onEscalateToState={handleEscalateToState}
        />
      )}

      {/* District-Scoped Copilot Drawer */}
      {isCopilotOpen && (
        <CopilotDrawer
          districtId={dataset.districtId}
          onClose={() => setIsCopilotOpen(false)}
        />
      )}
    </div>
  );
};
