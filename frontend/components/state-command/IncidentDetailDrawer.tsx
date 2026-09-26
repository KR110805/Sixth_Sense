"use client";

import React from "react";
import Link from "next/link";
import { MaharashtraIncident } from "../../lib/maharashtraData";
import { OperationalIncident } from "../../lib/stateCommandData";

interface IncidentDetailDrawerProps {
  incident: OperationalIncident | MaharashtraIncident | null;
  onClose: () => void;
}

export const IncidentDetailDrawer: React.FC<IncidentDetailDrawerProps> = ({
  incident,
  onClose,
}) => {
  if (!incident) return null;

  const anyInc = incident as any;
  const vState = anyInc.verificationStatus || anyInc.verificationState || "VERIFIED";
  const hazardName = anyInc.hazardType || anyInc.type || "Multi-Hazard";
  const roadStatus = anyInc.roadAccessibility || anyInc.accessibility || "NORMAL";
  const affectedScope = anyInc.affectedAreaDescription || anyInc.affectedArea || "District sector";
  const resourcesList: string[] = Array.isArray(anyInc.dispatchedForces)
    ? anyInc.dispatchedForces
    : Array.isArray(anyInc.assignedResources)
    ? anyInc.assignedResources
    : ["5th Bn NDRF Pune & SDRF QRT Dispatched"];
  const narrative = anyInc.summary || anyInc.primaryDriver || anyInc.evidenceSummary || "Monitoring active sector";

  const steps = ["DETECTED", "UNDER REVIEW", "VERIFIED", "RESPONSE", "RESOLVED"];
  const currentStep =
    vState === "CONFIRMED" || vState === "VERIFIED" || vState === "ACTIONED"
      ? "RESPONSE"
      : vState === "INVESTIGATING" || vState === "UNDER_REVIEW" || vState === "UNDER REVIEW"
      ? "UNDER REVIEW"
      : "VERIFIED";

  const getStepIdx = (step: string) => {
    switch (step) {
      case "DETECTED": return 0;
      case "UNDER REVIEW": return 1;
      case "VERIFIED": return 2;
      case "RESPONSE": return 3;
      case "RESOLVED": return 4;
      default: return 2;
    }
  };

  const currentIdx = getStepIdx(currentStep);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex justify-end backdrop-blur-xs select-none font-sans text-xs text-[#171A1F]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-[#D9DDE3] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#DC2626]">crisis_alert</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-[#171A1F]">
                  {incident.id}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.2 rounded font-bold uppercase bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
                  {incident.severity}
                </span>
              </div>
              <span className="text-[11px] text-[#5F6670]">{incident.title}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-[#5F6670] hover:text-[#171A1F] hover:bg-[#E5E7EB]"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* LIFECYCLE BAR (Section 19) */}
          <div className="p-3 rounded-lg bg-[#F5F6F8] border border-[#D9DDE3] space-y-2">
            <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase block">
              OPERATIONAL LIFECYCLE
            </span>
            <div className="flex items-center justify-between relative">
              <div className="absolute top-2 left-0 right-0 h-0.5 bg-[#D9DDE3] z-0" />
              {steps.map((st, i) => {
                const isPassed = i <= currentIdx;
                const isCurrent = i === currentIdx;
                return (
                  <div key={st} className="flex flex-col items-center relative z-10">
                    <div
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold ${
                        isCurrent
                          ? "bg-[#1E40AF] text-white ring-4 ring-[#DBEAFE]"
                          : isPassed
                          ? "bg-[#16A34A] text-white"
                          : "bg-white border-2 border-[#D9DDE3] text-[#5F6670]"
                      }`}
                    >
                      {isPassed ? "✓" : i + 1}
                    </div>
                    <span
                      className={`text-[8px] font-mono mt-1 uppercase ${
                        isCurrent ? "font-bold text-[#1E40AF]" : "text-[#5F6670]"
                      }`}
                    >
                      {st}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Core Specifications */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded bg-white border border-[#D9DDE3]">
              <span className="text-[10px] font-mono text-[#5F6670] block uppercase">Hazard Category</span>
              <span className="font-bold text-[#171A1F] block mt-0.5">{hazardName}</span>
            </div>
            <div className="p-2.5 rounded bg-white border border-[#D9DDE3]">
              <span className="text-[10px] font-mono text-[#5F6670] block uppercase">District &amp; Division</span>
              <span className="font-bold text-[#171A1F] block mt-0.5">{incident.district} {anyInc.division ? `(${anyInc.division})` : ""}</span>
            </div>
            <div className="p-2.5 rounded bg-white border border-[#D9DDE3]">
              <span className="text-[10px] font-mono text-[#5F6670] block uppercase">First Detected</span>
              <span className="font-mono text-[#171A1F] block mt-0.5">{incident.firstObserved}</span>
            </div>
            <div className="p-2.5 rounded bg-white border border-[#D9DDE3]">
              <span className="text-[10px] font-mono text-[#5F6670] block uppercase">Road Accessibility</span>
              <span className="font-bold text-[#D97706] block mt-0.5">{roadStatus}</span>
            </div>
          </div>

          {/* Location & Impact */}
          <div className="p-3.5 rounded-lg bg-white border border-[#D9DDE3] space-y-2">
            <span className="font-mono font-bold text-[11px] uppercase text-[#171A1F] block">
              LOCATION &amp; GEOMETRIC IMPACT
            </span>
            <div className="text-[12px] text-[#5F6670] space-y-1">
              <div><strong>Exact Sector:</strong> {incident.locationName}</div>
              <div><strong>Coordinates:</strong> {incident.coordinates[0].toFixed(4)}°N, {incident.coordinates[1].toFixed(4)}°E</div>
              <div><strong>Affected Scope:</strong> {affectedScope}</div>
            </div>
          </div>

          {/* Assigned Response Units */}
          <div className="p-3.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] space-y-2">
            <span className="font-mono font-bold text-[11px] uppercase text-[#1E40AF] block">
              DEPLOYED RESPONSE FORCES
            </span>
            <div className="text-[11px] text-[#1E40AF]">
              {resourcesList.join(" • ")}
            </div>
          </div>

          {/* Operational Narrative */}
          <div className="p-3.5 rounded-lg bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
            <span className="font-mono font-bold text-[10px] uppercase text-[#5F6670] block">
              INTELLIGENCE SUMMARY &amp; DIRECTIVE
            </span>
            <p className="text-[12px] text-[#171A1F] leading-relaxed">
              {narrative}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3 border-t border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
          <span className="text-[11px] font-mono text-[#5F6670]">
            Last sync: {incident.lastUpdate}
          </span>
          <div className="flex items-center gap-2">
            <Link
              href={`/scenario-lab/response-simulation?incidentId=${encodeURIComponent(incident.id)}&district=${encodeURIComponent((incident as any).district || "Pune")}`}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0D9488] hover:bg-[#0F766E] text-white font-mono text-xs font-bold transition-colors shadow-xs"
              onClick={onClose}
            >
              <span className="material-symbols-outlined text-[15px]">alt_route</span>
              SIMULATE ROUTE
            </Link>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded bg-white border border-[#D9DDE3] text-[#171A1F] font-mono text-xs font-bold hover:bg-[#F0F2F5]"
            >
              Close Drawer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
