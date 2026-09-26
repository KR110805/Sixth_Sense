"use client";

import React, { useState } from "react";
import { DistrictAlert } from "../../lib/districtData";
import { useAuthority } from "../auth/AuthorityContext";

interface DistrictAlertQueueProps {
  alerts: DistrictAlert[];
  selectedTalukaId?: string;
  onAcknowledgeAlert?: (alertId: string) => void;
  onEscalateAlert?: (alertId: string) => void;
}

export const DistrictAlertQueue: React.FC<DistrictAlertQueueProps> = ({
  alerts,
  selectedTalukaId,
  onAcknowledgeAlert,
  onEscalateAlert,
}) => {
  const { canManageAlert } = useAuthority();
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Record<string, boolean>>({});

  const filtered = alerts.filter((alt) => {
    if (selectedTalukaId && !alt.taluka.toLowerCase().includes(selectedTalukaId.toLowerCase())) {
      return false;
    }
    return true;
  });

  const handleAck = (id: string) => {
    setAcknowledgedAlerts((prev) => ({ ...prev, [id]: true }));
    if (onAcknowledgeAlert) onAcknowledgeAlert(id);
  };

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

  return (
    <div className="bg-white rounded border border-[#D9DDE3] shadow-xs flex flex-col h-full font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#EA580C]">notifications_active</span>
          <span className="font-mono font-bold text-xs uppercase tracking-wider text-[#171A1F]">
            DISTRICT HAZARD ALERT REGISTRY
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white text-[#171A1F] border border-[#D9DDE3] font-bold">
            {filtered.length} ACTIVE
          </span>
        </div>
        <span className="text-[10px] font-mono text-[#5F6670]">
          PROVENANCE: AUTHENTIC (IMD / CWC / WRD / SACHET)
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-[10px] font-mono text-[#5F6670] uppercase tracking-wider">
              <th className="py-2.5 px-3 font-bold">ALERT ID / SEVERITY</th>
              <th className="py-2.5 px-3 font-bold">HAZARD & TITLE</th>
              <th className="py-2.5 px-3 font-bold">TALUKA / CORRIDOR</th>
              <th className="py-2.5 px-2 font-bold">RISK SCORE</th>
              <th className="py-2.5 px-3 font-bold">ISSUING AUTHORITY</th>
              <th className="py-2.5 px-3 font-bold text-right">STATUS / ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((alt) => {
              const isAck = acknowledgedAlerts[alt.id] || alt.status === "ACKNOWLEDGED";
              return (
                <tr key={alt.id} className="hover:bg-[#F9FAFB] transition-colors">
                  <td className="py-2.5 px-3 align-top whitespace-nowrap">
                    <div className="font-mono font-bold text-[11px] text-[#171A1F]">{alt.id}</div>
                    <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border mt-1 inline-block ${getSeverityStyle(alt.severity)}`}>
                      {alt.severity}
                    </span>
                  </td>

                  <td className="py-2.5 px-3 align-top max-w-sm">
                    <div className="font-bold text-[#171A1F] leading-snug">{alt.title}</div>
                    <p className="text-[11px] text-[#5F6670] mt-1 leading-normal bg-[#F8F9FA] p-1.5 rounded border border-[#E5E7EB]">
                      {alt.instruction}
                    </p>
                    <div className="text-[10px] text-[#5F6670] mt-1 font-mono">
                      Issued: {alt.issuedAt} • Radius: {alt.affectedAreaRadiusKm} km
                    </div>
                  </td>

                  <td className="py-2.5 px-3 align-top">
                    <span className="font-mono text-[11px] font-bold text-[#171A1F] bg-[#F5F6F8] px-1.5 py-0.5 rounded border border-[#D9DDE3]">
                      {alt.taluka}
                    </span>
                    <div className="text-[10px] text-[#5F6670] mt-1">{alt.location}</div>
                  </td>

                  <td className="py-2.5 px-2 align-top whitespace-nowrap">
                    <div className="font-mono font-bold text-sm text-[#171A1F]">{alt.riskScore}</div>
                    <span className="text-[9px] font-mono text-[#5F6670]">/ 100</span>
                  </td>

                  <td className="py-2.5 px-3 align-top text-[11px] max-w-[180px]">
                    <div className="font-medium text-[#171A1F]">{alt.issuingAuthority}</div>
                    <span className="text-[9px] font-mono font-bold text-[#16A34A] bg-[#DCFCE7] px-1 py-0.2 rounded">
                      {alt.provenance}
                    </span>
                  </td>

                  <td className="py-2.5 px-3 align-top text-right whitespace-nowrap">
                    <div className="flex flex-col items-end gap-1.5">
                      {isAck ? (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0] inline-flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]">check</span>
                          ACKNOWLEDGED
                        </span>
                      ) : canManageAlert() ? (
                        <button
                          onClick={() => handleAck(alt.id)}
                          className="px-2.5 py-1 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono font-bold text-[10px] transition-colors shadow-xs"
                          title="Acknowledge alert and log DEOC action"
                        >
                          ACKNOWLEDGE
                        </button>
                      ) : (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
                          ACTIVE
                        </span>
                      )}

                      <button
                        onClick={() => onEscalateAlert && onEscalateAlert(alt.id)}
                        className="text-[10px] font-mono font-bold text-[#DC2626] hover:underline"
                        title="Broadcast alert through emergency sirens & SMS"
                      >
                        BROADCAST SIREN →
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
