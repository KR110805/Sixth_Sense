"use client";

import React, { useState } from "react";
import { DistrictInfrastructure } from "../../lib/districtData";

interface DistrictInfrastructureTableProps {
  infrastructure: DistrictInfrastructure[];
  selectedTalukaId?: string;
  onSelectInfrastructure?: (infra: DistrictInfrastructure) => void;
}

export const DistrictInfrastructureTable: React.FC<DistrictInfrastructureTableProps> = ({
  infrastructure,
  selectedTalukaId,
}) => {
  const [selectedDrawerInfra, setSelectedDrawerInfra] = useState<DistrictInfrastructure | null>(null);

  const filtered = infrastructure.filter((inf) => {
    if (selectedTalukaId && inf.taluka.toLowerCase() !== selectedTalukaId.toLowerCase()) {
      return false;
    }
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "DISCHARGE_ACTIVE":
      case "CRITICAL":
        return "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]";
      case "RESTRICTED":
      case "WARNING":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "OPERATIONAL":
      default:
        return "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]";
    }
  };

  return (
    <div className="bg-white rounded border border-[#D9DDE3] shadow-xs flex flex-col h-full font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#1E40AF]">domain</span>
          <span className="font-mono font-bold text-xs uppercase tracking-wider text-[#171A1F]">
            CRITICAL INFRASTRUCTURE & LIFELINE REGISTRY
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white text-[#171A1F] border border-[#D9DDE3] font-bold">
            {filtered.length} ASSETS
          </span>
        </div>
        <span className="text-[10px] font-mono text-[#5F6670]">
          SECTOR: PUNE DISTRICT
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-[10px] font-mono text-[#5F6670] uppercase tracking-wider">
              <th className="py-2.5 px-3 font-bold">ASSET & CATEGORY</th>
              <th className="py-2.5 px-2 font-bold">TALUKA</th>
              <th className="py-2.5 px-2 font-bold">STATUS</th>
              <th className="py-2.5 px-3 font-bold">CAPACITY / STORAGE TELEMETRY</th>
              <th className="py-2.5 px-3 font-bold">VULNERABILITY & RISK POSTURE</th>
              <th className="py-2.5 px-3 font-bold text-right">EMERGENCY CONTACT</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((inf) => (
              <tr
                key={inf.id}
                onClick={() => setSelectedDrawerInfra(inf)}
                className="hover:bg-[#F9FAFB] transition-colors cursor-pointer group"
              >
                <td className="py-2.5 px-3 align-top">
                  <div className="font-bold text-[#171A1F] group-hover:text-[#1E40AF] transition-colors">
                    {inf.asset}
                  </div>
                  <div className="text-[10px] font-mono font-bold text-[#5F6670] mt-0.5">
                    {inf.category} • {inf.id}
                  </div>
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  <span className="font-mono text-[11px] font-bold text-[#171A1F] bg-[#F5F6F8] px-1.5 py-0.5 rounded border border-[#D9DDE3]">
                    {inf.taluka}
                  </span>
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getStatusBadge(inf.status)}`}>
                    {inf.status}
                  </span>
                </td>

                <td className="py-2.5 px-3 align-top max-w-xs text-[11px]">
                  <div className="font-medium text-[#171A1F]">{inf.capacityInfo}</div>
                </td>

                <td className="py-2.5 px-3 align-top max-w-xs text-[11px] text-[#5F6670]">
                  <div>{inf.riskAssessment}</div>
                </td>

                <td className="py-2.5 px-3 align-top text-right whitespace-nowrap font-mono text-[11px]">
                  <div className="text-[#171A1F]">{inf.emergencyContact.split(":")[1] || inf.emergencyContact}</div>
                  <span className="text-[9px] text-[#1E40AF] hover:underline font-bold mt-0.5 block">
                    INSPECT ASSET →
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Infrastructure Drawer */}
      {selectedDrawerInfra && (
        <div className="fixed inset-0 z-[600] flex justify-end select-none font-sans">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-2xs" onClick={() => setSelectedDrawerInfra(null)} />
          <div className="relative w-full max-w-md h-full bg-white border-l border-[#D9DDE3] shadow-2xl flex flex-col z-10 text-xs text-[#171A1F]">
            <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold text-[#1E40AF] uppercase">
                  {selectedDrawerInfra.category} LIFELINE
                </span>
                <h3 className="text-sm font-bold text-[#171A1F] mt-0.5">{selectedDrawerInfra.asset}</h3>
              </div>
              <button
                onClick={() => setSelectedDrawerInfra(null)}
                className="w-7 h-7 rounded hover:bg-[#E5E7EB] flex items-center justify-center text-[#5F6670]"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="p-3 rounded bg-[#F8F9FA] border border-[#E5E7EB] space-y-1.5 text-[11px]">
                <div>Category: <strong className="font-mono text-[#171A1F]">{selectedDrawerInfra.category}</strong></div>
                <div>Taluka: <strong className="text-[#171A1F]">{selectedDrawerInfra.taluka}</strong></div>
                <div>Status: <span className={`font-mono font-bold px-1.5 py-0.2 rounded border ${getStatusBadge(selectedDrawerInfra.status)}`}>{selectedDrawerInfra.status}</span></div>
                <div>Emergency Contact: <strong className="font-mono text-[#1E40AF]">{selectedDrawerInfra.emergencyContact}</strong></div>
                <div>Data Source: <strong className="font-mono text-[#16A34A]">{selectedDrawerInfra.provenance} (WRD / Health Dept)</strong></div>
              </div>

              <div>
                <h4 className="text-[10px] font-mono font-bold text-[#5F6670] uppercase mb-1">
                  CAPACITY & OPERATIONAL TELEMETRY
                </h4>
                <div className="p-2.5 rounded bg-white border border-[#D9DDE3] text-xs leading-relaxed text-[#171A1F]">
                  {selectedDrawerInfra.capacityInfo}
                </div>
              </div>

              <div>
                <h4 className="text-[10px] font-mono font-bold text-[#5F6670] uppercase mb-1">
                  ENGINEERING RISK & SAFETY EVALUATION
                </h4>
                <div className="p-2.5 rounded bg-[#FEF3C7] border border-[#FDE68A] text-xs text-[#92400E] leading-relaxed">
                  {selectedDrawerInfra.riskAssessment}
                </div>
              </div>
            </div>

            <div className="p-3 border-t border-[#D9DDE3] bg-[#F5F6F8]">
              <button
                onClick={() => setSelectedDrawerInfra(null)}
                className="w-full py-1.5 rounded border border-[#D9DDE3] bg-white text-[#5F6670] font-mono font-bold text-xs hover:bg-[#F5F6F8]"
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
