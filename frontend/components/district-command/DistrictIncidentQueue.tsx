"use client";

import React, { useState } from "react";
import { DistrictIncident, VerificationStatus, IncidentLifecycleStage } from "../../lib/districtData";
import { useAuthority } from "../auth/AuthorityContext";

interface DistrictIncidentQueueProps {
  incidents: DistrictIncident[];
  selectedTalukaId?: string;
  onSelectIncident: (incident: DistrictIncident) => void;
  onVerifyIncident?: (incidentId: string, status: VerificationStatus) => void;
  onTransitionStage?: (incidentId: string, nextStage: IncidentLifecycleStage) => void;
  onEscalateToState?: (incidentId: string, reason: string) => void;
}

export const DistrictIncidentQueue: React.FC<DistrictIncidentQueueProps> = ({
  incidents,
  selectedTalukaId,
  onSelectIncident,
  onVerifyIncident,
  onTransitionStage,
  onEscalateToState,
}) => {
  const { canVerifyIncident, canTransitionIncident, canEscalateIncident } = useAuthority();
  const [filterSeverity, setFilterSeverity] = useState<string>("ALL");
  const [filterVerification, setFilterVerification] = useState<string>("ALL");
  const [filterStage, setFilterStage] = useState<string>("ALL");
  const [escalatingId, setEscalatingId] = useState<string | null>(null);
  const [escalationReason, setEscalationReason] = useState<string>("Inter-district escalation requested for heavy machinery / SDRF deployment.");

  // Filtering
  const filtered = incidents.filter((inc) => {
    if (selectedTalukaId && inc.taluka.toLowerCase() !== selectedTalukaId.toLowerCase()) {
      return false;
    }
    if (filterSeverity !== "ALL" && inc.severity !== filterSeverity) {
      return false;
    }
    if (filterVerification !== "ALL" && inc.verificationStatus !== filterVerification) {
      return false;
    }
    if (filterStage !== "ALL" && inc.stage !== filterStage) {
      return false;
    }
    return true;
  });

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]";
      case "HIGH":
        return "bg-[#FFEDD5] text-[#EA580C] border-[#FED7AA]";
      case "WARNING":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "ADVISORY":
        return "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]";
      default:
        return "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]";
    }
  };

  const getStageStyle = (stage: string) => {
    switch (stage) {
      case "REPORTED":
        return "bg-[#FEF3C7] text-[#D97706]";
      case "VERIFYING":
        return "bg-[#EFF6FF] text-[#2563EB]";
      case "CONFIRMED":
        return "bg-[#FFEDD5] text-[#EA580C]";
      case "RESPONDING":
        return "bg-[#FEE2E2] text-[#DC2626] font-bold";
      case "RESOLVED":
        return "bg-[#DCFCE7] text-[#16A34A]";
      default:
        return "bg-[#F5F6F8] text-[#5F6670]";
    }
  };

  return (
    <div className="bg-white rounded border border-[#D9DDE3] shadow-xs flex flex-col h-full font-sans text-xs text-[#171A1F]">
      {/* Top Filter & Operations Strip */}
      <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-xs uppercase tracking-wider text-[#171A1F]">
            OPERATIONAL INCIDENT QUEUE
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white text-[#171A1F] border border-[#D9DDE3] font-bold">
            {filtered.length} INCIDENTS
          </span>
          {selectedTalukaId && (
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] font-bold uppercase">
              TALUKA: {selectedTalukaId}
            </span>
          )}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1.5 text-[11px] font-mono">
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="px-2 py-1 rounded bg-white border border-[#D9DDE3] text-[#171A1F] focus:outline-none"
            aria-label="Filter incidents by severity"
          >
            <option value="ALL">Severity: ALL</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="WARNING">WARNING</option>
            <option value="ADVISORY">ADVISORY</option>
          </select>

          <select
            value={filterVerification}
            onChange={(e) => setFilterVerification(e.target.value)}
            className="px-2 py-1 rounded bg-white border border-[#D9DDE3] text-[#171A1F] focus:outline-none"
            aria-label="Filter incidents by verification status"
          >
            <option value="ALL">Verification: ALL</option>
            <option value="UNVERIFIED">UNVERIFIED</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="DISMISSED">DISMISSED</option>
          </select>

          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            className="px-2 py-1 rounded bg-white border border-[#D9DDE3] text-[#171A1F] focus:outline-none"
            aria-label="Filter incidents by stage"
          >
            <option value="ALL">Stage: ALL</option>
            <option value="REPORTED">REPORTED</option>
            <option value="VERIFYING">VERIFYING</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="RESPONDING">RESPONDING</option>
            <option value="RESOLVED">RESOLVED</option>
          </select>
        </div>
      </div>

      {/* Escalation Modal Dialog */}
      {escalatingId && (
        <div className="fixed inset-0 z-[700] flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4">
          <div className="bg-white rounded-lg border border-[#D9DDE3] shadow-2xl max-w-md w-full p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#D9DDE3]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-[#DC2626]">e911_emergency</span>
                <h3 className="font-bold text-sm uppercase font-mono text-[#171A1F]">
                  ESCALATE INCIDENT TO STATE SEOC
                </h3>
              </div>
              <button
                onClick={() => setEscalatingId(null)}
                className="text-[#5F6670] hover:text-[#171A1F]"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#5F6670]">
              Escalating <strong className="font-mono text-[#171A1F]">{escalatingId}</strong> will notify the Maharashtra State Emergency Operations Center in Mumbai for multi-district coordination and state reserve deployment.
            </p>

            <div>
              <label className="block text-[11px] font-mono font-bold text-[#5F6670] uppercase mb-1">
                OPERATIONAL JUSTIFICATION / RESOURCE REQUISITION:
              </label>
              <textarea
                value={escalationReason}
                onChange={(e) => setEscalationReason(e.target.value)}
                rows={3}
                className="w-full p-2 text-xs border border-[#D9DDE3] rounded font-sans focus:outline-none focus:border-[#1E40AF]"
                placeholder="Specify state-level assistance requested (e.g. heavy earthmovers, SDRF reinforcements, air reconnaissance)..."
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D9DDE3]">
              <button
                onClick={() => setEscalatingId(null)}
                className="px-3 py-1.5 rounded border border-[#D9DDE3] text-[#5F6670] text-xs font-mono font-bold hover:bg-[#F5F6F8]"
              >
                CANCEL
              </button>
              <button
                onClick={() => {
                  if (onEscalateToState) {
                    onEscalateToState(escalatingId, escalationReason);
                  }
                  setEscalatingId(null);
                }}
                className="px-3 py-1.5 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-mono font-bold transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <span className="material-symbols-outlined text-[14px]">send</span>
                CONFIRM STATE ESCALATION
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Incident Ledger Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-[10px] font-mono text-[#5F6670] uppercase tracking-wider">
              <th className="py-2.5 px-3 font-bold">ID / SEVERITY</th>
              <th className="py-2.5 px-3 font-bold">INCIDENT & LOCATION</th>
              <th className="py-2.5 px-2 font-bold">TALUKA</th>
              <th className="py-2.5 px-2 font-bold">VERIFICATION</th>
              <th className="py-2.5 px-2 font-bold">STAGE</th>
              <th className="py-2.5 px-3 font-bold">ASSIGNED FORCE</th>
              <th className="py-2.5 px-3 font-bold text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((inc) => {
              const isUnverified = inc.verificationStatus === "UNVERIFIED";
              return (
                <tr
                  key={inc.id}
                  onClick={() => onSelectIncident(inc)}
                  className="hover:bg-[#F9FAFB] transition-colors cursor-pointer group"
                >
                  {/* ID & Severity */}
                  <td className="py-2.5 px-3 align-top whitespace-nowrap">
                    <div className="font-mono font-bold text-[11px] text-[#171A1F] group-hover:text-[#1E40AF]">
                      {inc.id}
                    </div>
                    <div className="mt-1 flex items-center gap-1">
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${getSeverityStyle(inc.severity)}`}>
                        {inc.severity}
                      </span>
                      {inc.escalatedToState && (
                        <span className="text-[9px] font-mono font-bold px-1 py-0.2 rounded bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]" title="Escalated to State SEOC">
                          ↑ STATE
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Incident Title & Location */}
                  <td className="py-2.5 px-3 align-top max-w-xs">
                    <div className="font-bold text-[#171A1F] leading-snug group-hover:text-[#1E40AF] transition-colors">
                      {inc.title}
                    </div>
                    <div className="text-[11px] text-[#5F6670] mt-0.5 truncate" title={inc.locationName}>
                      {inc.locationName}
                    </div>
                    <div className="text-[10px] text-[#5F6670] mt-0.5 flex items-center gap-2">
                      <span>Observed: {inc.reportedAt}</span>
                      <span>•</span>
                      <span>Source: {inc.reporterType}</span>
                    </div>
                  </td>

                  {/* Taluka */}
                  <td className="py-2.5 px-2 align-top whitespace-nowrap">
                    <span className="font-mono text-[11px] font-bold text-[#171A1F] bg-[#F5F6F8] px-1.5 py-0.5 rounded border border-[#D9DDE3]">
                      {inc.taluka}
                    </span>
                  </td>

                  {/* Verification Status */}
                  <td className="py-2.5 px-2 align-top whitespace-nowrap">
                    {isUnverified ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D97706] animate-pulse"></span>
                        UNVERIFIED
                      </span>
                    ) : inc.verificationStatus === "VERIFIED" ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
                        <span className="material-symbols-outlined text-[12px]">verified</span>
                        VERIFIED
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#F3F4F6] text-[#6B7280]">
                        DISMISSED
                      </span>
                    )}
                  </td>

                  {/* Lifecycle Stage */}
                  <td className="py-2.5 px-2 align-top whitespace-nowrap">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase ${getStageStyle(inc.stage)}`}>
                      {inc.stage}
                    </span>
                  </td>

                  {/* Assigned Unit */}
                  <td className="py-2.5 px-3 align-top max-w-[180px]">
                    <div className="text-[11px] font-mono font-bold text-[#171A1F] truncate" title={inc.assignedUnit}>
                      {inc.assignedUnit}
                    </div>
                    <div className="text-[10px] text-[#5F6670] mt-0.5">
                      {inc.assignedPersonnelCount} field responders
                    </div>
                  </td>

                  {/* Interactive Action Buttons */}
                  <td className="py-2.5 px-3 align-top text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Verify Button */}
                      {isUnverified && canVerifyIncident() && (
                        <button
                          onClick={() => onVerifyIncident && onVerifyIncident(inc.id, "VERIFIED")}
                          className="px-2 py-1 rounded bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#16A34A] border border-[#BBF7D0] font-mono font-bold text-[10px] transition-colors"
                          title="Verify ground truth condition"
                        >
                          VERIFY
                        </button>
                      )}

                      {/* Advance Stage Button */}
                      {canTransitionIncident() && inc.stage !== "RESOLVED" && (
                        <button
                          onClick={() => {
                            if (!onTransitionStage) return;
                            const nextStage: Record<string, IncidentLifecycleStage> = {
                              REPORTED: "VERIFYING",
                              VERIFYING: "CONFIRMED",
                              CONFIRMED: "RESPONDING",
                              RESPONDING: "RESOLVED",
                            };
                            onTransitionStage(inc.id, nextStage[inc.stage] || "RESOLVED");
                          }}
                          className="px-2 py-1 rounded bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1E40AF] border border-[#BFDBFE] font-mono font-bold text-[10px] transition-colors"
                          title="Advance lifecycle stage"
                        >
                          {inc.stage === "CONFIRMED" ? "DISPATCH" : inc.stage === "RESPONDING" ? "RESOLVE" : "ADVANCE"}
                        </button>
                      )}

                      {/* Escalate to State Button */}
                      {canEscalateIncident() && !inc.escalatedToState && (
                        <button
                          onClick={() => setEscalatingId(inc.id)}
                          className="px-2 py-1 rounded bg-white hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] font-mono font-bold text-[10px] transition-colors"
                          title="Escalate to Maharashtra State Operations Center"
                        >
                          ↑ ESCALATE
                        </button>
                      )}

                      {/* Detail Drawer Trigger */}
                      <button
                        onClick={() => onSelectIncident(inc)}
                        className="px-2 py-1 rounded bg-white hover:bg-[#F5F6F8] text-[#5F6670] border border-[#D9DDE3] font-mono text-[10px] transition-colors"
                        title="View Full Incident File"
                      >
                        DETAILS →
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
