"use client";

import React, { useState } from "react";
import { DistrictIncident, VerificationStatus, IncidentLifecycleStage } from "../../lib/districtData";
import { useAuthority } from "../auth/AuthorityContext";

interface DistrictIncidentDrawerProps {
  incident: DistrictIncident;
  onClose: () => void;
  onVerifyIncident?: (incidentId: string, status: VerificationStatus) => void;
  onTransitionStage?: (incidentId: string, nextStage: IncidentLifecycleStage) => void;
  onEscalateToState?: (incidentId: string, reason: string) => void;
}

export const DistrictIncidentDrawer: React.FC<DistrictIncidentDrawerProps> = ({
  incident,
  onClose,
  onVerifyIncident,
  onTransitionStage,
  onEscalateToState,
}) => {
  const { canVerifyIncident, canTransitionIncident, canEscalateIncident } = useAuthority();
  const [showEscalateInput, setShowEscalateInput] = useState(false);
  const [escalateReason, setEscalateReason] = useState(
    "Critical ghat corridor obstruction requiring inter-district SDRF/PWD machinery mobilization."
  );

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

  const getNextStage = (curr: IncidentLifecycleStage): IncidentLifecycleStage => {
    switch (curr) {
      case "REPORTED":
        return "VERIFYING";
      case "VERIFYING":
        return "CONFIRMED";
      case "CONFIRMED":
        return "RESPONDING";
      case "RESPONDING":
        return "RESOLVED";
      case "RESOLVED":
        return "RESOLVED";
    }
  };

  return (
    <div className="fixed inset-0 z-[600] flex justify-end select-none font-sans">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-2xs" onClick={onClose} />

      {/* Drawer */}
      <div className="relative w-full max-w-lg h-full bg-white border-l border-[#D9DDE3] shadow-2xl flex flex-col z-10 text-xs text-[#171A1F]">
        {/* Top Header */}
        <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#DC2626]">e911_emergency</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xs text-[#171A1F]">{incident.id}</span>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${getSeverityStyle(incident.severity)}`}>
                  {incident.severity}
                </span>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-white border border-[#D9DDE3] text-[#5F6670]">
                  {incident.stage}
                </span>
              </div>
              <h2 className="text-sm font-bold text-[#171A1F] mt-0.5 leading-snug">{incident.title}</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded hover:bg-[#E5E7EB] flex items-center justify-center text-[#5F6670] transition-colors"
          >
            ✕
          </button>
        </div>

        {/* State Escalation Banner */}
        {incident.escalatedToState && (
          <div className="p-2.5 bg-[#FEF2F2] border-b border-[#FECACA] flex items-start gap-2 text-[11px] text-[#991B1B]">
            <span className="material-symbols-outlined text-[16px] text-[#DC2626] shrink-0 mt-0.5">
              arrow_circle_up
            </span>
            <div>
              <div className="font-mono font-bold text-[10px] tracking-wider uppercase text-[#DC2626]">
                ESCALATED TO MAHARASHTRA STATE SEOC
              </div>
              <p className="mt-0.5 text-[#7F1D1D] leading-tight">
                {incident.escalationReason || "Inter-district state assistance coordinated."}
              </p>
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Section: Operational Summary */}
          <div>
            <h3 className="text-[10px] font-mono font-bold text-[#5F6670] uppercase tracking-wider mb-1">
              OPERATIONAL SITUATION SUMMARY
            </h3>
            <p className="text-xs text-[#171A1F] leading-relaxed bg-[#F8F9FA] p-2.5 rounded border border-[#E5E7EB]">
              {incident.summary}
            </p>
          </div>

          {/* Section: Geographic & Administrative Context */}
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 rounded bg-[#F8F9FA] border border-[#E5E7EB]">
              <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase block">TALUKA & SECTOR:</span>
              <strong className="text-[#171A1F] font-mono">{incident.taluka}</strong>
            </div>
            <div className="p-2 rounded bg-[#F8F9FA] border border-[#E5E7EB]">
              <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase block">COORDINATES:</span>
              <span className="font-mono text-[#171A1F]">{incident.latitude.toFixed(4)}°N, {incident.longitude.toFixed(4)}°E</span>
            </div>
            <div className="p-2 rounded bg-[#F8F9FA] border border-[#E5E7EB]">
              <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase block">REPORTED BY:</span>
              <span className="text-[#171A1F]">{incident.reporterName || incident.reporterType}</span>
            </div>
            <div className="p-2 rounded bg-[#F8F9FA] border border-[#E5E7EB]">
              <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase block">FIRST OBSERVED:</span>
              <span className="font-mono text-[#171A1F]">{incident.reportedAt}</span>
            </div>
          </div>

          {/* Section: Verification Status & Audit Gate */}
          <div className="p-3 rounded bg-white border border-[#D9DDE3]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase tracking-wider">
                GROUND-TRUTH VERIFICATION GATE
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  incident.verificationStatus === "VERIFIED"
                    ? "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]"
                    : incident.verificationStatus === "UNVERIFIED"
                    ? "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]"
                    : "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]"
                }`}
              >
                {incident.verificationStatus}
              </span>
            </div>

            <p className="text-[11px] text-[#5F6670] mb-2 leading-tight">
              In accordance with SIXTH SENSE verification principles, unverified alerts require local revenue or police physical confirmation before triggering automated state-wide siren sirens.
            </p>

            {canVerifyIncident() && incident.verificationStatus === "UNVERIFIED" && (
              <div className="flex items-center gap-2 pt-2 border-t border-[#E5E7EB]">
                <button
                  onClick={() => onVerifyIncident && onVerifyIncident(incident.id, "VERIFIED")}
                  className="px-2.5 py-1 rounded bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-mono font-bold transition-colors flex items-center gap-1 shadow-xs"
                >
                  <span className="material-symbols-outlined text-[13px]">check_circle</span>
                  OFFICIALLY VERIFY SITE
                </button>
                <button
                  onClick={() => onVerifyIncident && onVerifyIncident(incident.id, "DISMISSED")}
                  className="px-2.5 py-1 rounded bg-white hover:bg-[#F5F6F8] text-[#5F6670] border border-[#D9DDE3] text-[11px] font-mono font-bold transition-colors"
                >
                  DISMISS (FALSE ALARM)
                </button>
              </div>
            )}
          </div>

          {/* Section: Dispatched Teams & Response */}
          <div>
            <h3 className="text-[10px] font-mono font-bold text-[#5F6670] uppercase tracking-wider mb-1">
              ASSIGNED FIELD FORCES ({incident.dispatchedTeams.length})
            </h3>
            <div className="space-y-1.5">
              {incident.dispatchedTeams.map((team, idx) => (
                <div key={idx} className="p-2.5 rounded bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#16A34A]"></span>
                    <div>
                      <strong className="text-[#171A1F] font-mono">{team.team}</strong>
                      <div className="text-[10px] text-[#5F6670]">{team.strength} active responders deployed</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#DCFCE7] text-[#16A34A]">
                    {team.etaMins === 0 ? "ON SCENE" : `ETA ${team.etaMins}m`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Evidence Signals */}
          <div>
            <h3 className="text-[10px] font-mono font-bold text-[#5F6670] uppercase tracking-wider mb-1">
              GROUND & SENSOR EVIDENCE SIGNALS
            </h3>
            <ul className="space-y-1">
              {incident.evidenceSignals.map((signal, idx) => (
                <li key={idx} className="p-2 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] text-[#1E40AF] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[14px]">sensors</span>
                  <span>{signal}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Section: Escalate Form (if toggled) */}
          {showEscalateInput && !incident.escalatedToState && (
            <div className="p-3 rounded bg-[#FEF2F2] border border-[#FECACA] space-y-2">
              <label className="text-[10px] font-mono font-bold text-[#991B1B] uppercase block">
                JUSTIFICATION FOR STATE EMERGENCY CENTER MOBILIZATION:
              </label>
              <textarea
                value={escalateReason}
                onChange={(e) => setEscalateReason(e.target.value)}
                rows={2}
                className="w-full p-2 text-xs border border-[#FECACA] rounded bg-white font-sans focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => setShowEscalateInput(false)}
                  className="px-2 py-1 rounded border border-[#D9DDE3] bg-white text-[#5F6670] text-[10px] font-mono font-bold"
                >
                  CANCEL
                </button>
                <button
                  onClick={() => {
                    if (onEscalateToState) {
                      onEscalateToState(incident.id, escalateReason);
                    }
                    setShowEscalateInput(false);
                  }}
                  className="px-2.5 py-1 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[10px] font-mono font-bold transition-colors"
                >
                  SEND ESCALATION
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions Strip */}
        <div className="p-3 border-t border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between gap-2">
          {/* Advance Stage Button */}
          {canTransitionIncident() && incident.stage !== "RESOLVED" && (
            <button
              onClick={() => {
                if (onTransitionStage) {
                  onTransitionStage(incident.id, getNextStage(incident.stage));
                }
              }}
              className="px-3 py-1.5 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-mono font-bold transition-colors flex items-center gap-1 shadow-xs"
            >
              <span className="material-symbols-outlined text-[14px]">step_over</span>
              ADVANCE TO {getNextStage(incident.stage)}
            </button>
          )}

          {/* Escalate Button */}
          {canEscalateIncident() && !incident.escalatedToState && !showEscalateInput && (
            <button
              onClick={() => setShowEscalateInput(true)}
              className="px-2.5 py-1.5 rounded bg-white hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] text-xs font-mono font-bold transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">arrow_circle_up</span>
              ESCALATE TO STATE
            </button>
          )}

          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-[#D9DDE3] bg-white text-[#5F6670] text-xs font-mono font-bold hover:bg-[#F5F6F8] ml-auto"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
