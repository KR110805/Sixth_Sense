"use client";

import React, { useState } from "react";
import { DistrictResource } from "../../lib/districtData";
import { useAuthority } from "../auth/AuthorityContext";

interface DistrictResourcesTableProps {
  resources: DistrictResource[];
  selectedTalukaId?: string;
  onSelectResource?: (resource: DistrictResource) => void;
}

export const DistrictResourcesTable: React.FC<DistrictResourcesTableProps> = ({
  resources,
  selectedTalukaId,
  onSelectResource,
}) => {
  const { canAssignResource } = useAuthority();
  const [selectedDrawerRes, setSelectedDrawerRes] = useState<DistrictResource | null>(null);

  const filtered = resources.filter((r) => {
    if (selectedTalukaId && r.taluka.toLowerCase() !== selectedTalukaId.toLowerCase()) {
      return false;
    }
    return true;
  });

  const getReadinessBadge = (readiness: string) => {
    switch (readiness) {
      case "AVAILABLE":
        return "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]";
      case "DEPLOYED":
        return "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]";
      case "STANDBY":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "BUSY":
        return "bg-[#FFEDD5] text-[#EA580C] border-[#FED7AA]";
      default:
        return "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]";
    }
  };

  return (
    <div className="bg-white rounded border border-[#D9DDE3] shadow-xs flex flex-col h-full font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#1E40AF]">shield</span>
          <span className="font-mono font-bold text-xs uppercase tracking-wider text-[#171A1F]">
            EMERGENCY RESPONSE FORCES & RESOURCE MANIFEST
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white text-[#171A1F] border border-[#D9DDE3] font-bold">
            {filtered.length} UNITS
          </span>
        </div>
        <span className="text-[10px] font-mono text-[#5F6670]">
          HQ: PUNE METROPOLITAN REGION
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-[10px] font-mono text-[#5F6670] uppercase tracking-wider">
              <th className="py-2.5 px-3 font-bold">UNIT & FORCE TYPE</th>
              <th className="py-2.5 px-3 font-bold">STATION / BASE CAMP</th>
              <th className="py-2.5 px-2 font-bold">TALUKA</th>
              <th className="py-2.5 px-2 font-bold">PERSONNEL</th>
              <th className="py-2.5 px-3 font-bold">EQUIPMENT & ASSETS</th>
              <th className="py-2.5 px-2 font-bold">READINESS</th>
              <th className="py-2.5 px-3 font-bold text-right">CONTACT / DISPATCH</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((r) => (
              <tr
                key={r.id}
                onClick={() => setSelectedDrawerRes(r)}
                className="hover:bg-[#F9FAFB] transition-colors cursor-pointer group"
              >
                <td className="py-2.5 px-3 align-top">
                  <div className="font-bold text-[#171A1F] group-hover:text-[#1E40AF] transition-colors">
                    {r.unit}
                  </div>
                  <div className="text-[10px] font-mono font-bold text-[#1E40AF] mt-0.5">
                    {r.forceType}
                  </div>
                </td>

                <td className="py-2.5 px-3 align-top max-w-xs">
                  <div className="text-[11px] text-[#171A1F] leading-snug">{r.stationHQ}</div>
                  {r.currentAssignment && (
                    <div className="text-[10px] text-[#5F6670] mt-0.5 italic">
                      Current: {r.currentAssignment}
                    </div>
                  )}
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  <span className="font-mono text-[11px] font-bold text-[#171A1F] bg-[#F5F6F8] px-1.5 py-0.5 rounded border border-[#D9DDE3]">
                    {r.taluka}
                  </span>
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap font-mono text-[11px]">
                  <strong className="text-[#171A1F]">{r.totalPersonnel}</strong> total
                  <div className="text-[10px] text-[#DC2626] font-bold">
                    {r.deployedPersonnel} deployed
                  </div>
                </td>

                <td className="py-2.5 px-3 align-top max-w-xs">
                  <div className="text-[11px] text-[#5F6670] truncate" title={r.equipmentProfile.join(", ")}>
                    {r.equipmentProfile[0]}
                  </div>
                  {r.equipmentProfile.length > 1 && (
                    <div className="text-[10px] text-[#1E40AF] font-mono">
                      +{r.equipmentProfile.length - 1} additional assets
                    </div>
                  )}
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getReadinessBadge(r.readiness)}`}>
                    {r.readiness}
                  </span>
                </td>

                <td className="py-2.5 px-3 align-top text-right whitespace-nowrap font-mono text-[11px]">
                  <div className="text-[#171A1F] font-bold">{r.commandContact.split("/")[0]}</div>
                  <span className="text-[9px] text-[#1E40AF] hover:underline font-bold mt-0.5 block">
                    VIEW DETAILS →
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Resource Drawer */}
      {selectedDrawerRes && (
        <div className="fixed inset-0 z-[600] flex justify-end select-none font-sans">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-2xs" onClick={() => setSelectedDrawerRes(null)} />
          <div className="relative w-full max-w-md h-full bg-white border-l border-[#D9DDE3] shadow-2xl flex flex-col z-10 text-xs text-[#171A1F]">
            <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold text-[#1E40AF] uppercase">
                  {selectedDrawerRes.forceType} MANIFEST
                </span>
                <h3 className="text-sm font-bold text-[#171A1F] mt-0.5">{selectedDrawerRes.unit}</h3>
              </div>
              <button
                onClick={() => setSelectedDrawerRes(null)}
                className="w-7 h-7 rounded hover:bg-[#E5E7EB] flex items-center justify-center text-[#5F6670]"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="p-3 rounded bg-[#F8F9FA] border border-[#E5E7EB] space-y-1 text-[11px]">
                <div>Station: <strong className="text-[#171A1F]">{selectedDrawerRes.stationHQ}</strong></div>
                <div>Taluka: <strong className="text-[#171A1F]">{selectedDrawerRes.taluka}</strong></div>
                <div>Readiness: <span className={`font-mono font-bold px-1.5 py-0.2 rounded border ${getReadinessBadge(selectedDrawerRes.readiness)}`}>{selectedDrawerRes.readiness}</span></div>
                <div>Command Hotline: <strong className="font-mono text-[#1E40AF]">{selectedDrawerRes.commandContact}</strong></div>
              </div>

              <div>
                <h4 className="text-[10px] font-mono font-bold text-[#5F6670] uppercase mb-1.5">
                  EQUIPMENT & ASSET PROFILE
                </h4>
                <ul className="space-y-1">
                  {selectedDrawerRes.equipmentProfile.map((eq, i) => (
                    <li key={i} className="p-2 rounded bg-white border border-[#D9DDE3] text-[11px] flex items-center gap-2">
                      <span className="material-symbols-outlined text-[14px] text-[#1E40AF]">inventory_2</span>
                      <span>{eq}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {canAssignResource() && (
                <div className="p-3 rounded bg-[#EFF6FF] border border-[#BFDBFE]">
                  <span className="text-[10px] font-mono font-bold text-[#1E40AF] uppercase block mb-1">
                    RESOURCE DISPATCH REQUISITION
                  </span>
                  <p className="text-[11px] text-[#1E40AF] leading-tight mb-2">
                    Authorized District Collector / DEOC action: requisition or reposition this unit to an active incident sector.
                  </p>
                  <button
                    onClick={() => {
                      alert(`Dispatched order sent to ${selectedDrawerRes.unit}`);
                      setSelectedDrawerRes(null);
                    }}
                    className="w-full py-1.5 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono font-bold text-xs transition-colors"
                  >
                    DISPATCH ORDER TO BASE COMMAND
                  </button>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-[#D9DDE3] bg-[#F5F6F8]">
              <button
                onClick={() => setSelectedDrawerRes(null)}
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
