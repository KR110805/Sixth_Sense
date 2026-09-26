"use client";

import React from "react";
import { DistrictShelter } from "../../lib/districtData";

interface DistrictSheltersTableProps {
  shelters: DistrictShelter[];
  selectedTalukaId?: string;
}

export const DistrictSheltersTable: React.FC<DistrictSheltersTableProps> = ({
  shelters,
  selectedTalukaId,
}) => {
  const filtered = shelters.filter((s) => {
    if (selectedTalukaId && s.taluka.toLowerCase() !== selectedTalukaId.toLowerCase()) {
      return false;
    }
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "FULL_EVACUATION":
        return "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]";
      case "PARTIAL_EVACUATION":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "PREPARE":
        return "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]";
      case "NORMAL":
      default:
        return "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]";
    }
  };

  return (
    <div className="bg-white rounded border border-[#D9DDE3] shadow-xs flex flex-col h-full font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#059669]">home</span>
          <span className="font-mono font-bold text-xs uppercase tracking-wider text-[#171A1F]">
            RELIEF SHELTERS & EVACUATION ASSEMBLY CAMPS
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white text-[#171A1F] border border-[#D9DDE3] font-bold">
            {filtered.length} SHELTERS
          </span>
        </div>
        <span className="text-[10px] font-mono text-[#5F6670]">
          AUTHORITY: REVENUE & DISASTER MANAGEMENT
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-[10px] font-mono text-[#5F6670] uppercase tracking-wider">
              <th className="py-2.5 px-3 font-bold">SHELTER / RELIEF CAMP</th>
              <th className="py-2.5 px-2 font-bold">TALUKA</th>
              <th className="py-2.5 px-3 font-bold">CAPACITY / BED UTILIZATION</th>
              <th className="py-2.5 px-2 font-bold">ACCESSIBILITY</th>
              <th className="py-2.5 px-2 font-bold">MEDICAL SUPPORT</th>
              <th className="py-2.5 px-2 font-bold">STATUS</th>
              <th className="py-2.5 px-3 font-bold text-right">NODAL OFFICER</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-[#F9FAFB] transition-colors">
                <td className="py-2.5 px-3 align-top">
                  <div className="font-bold text-[#171A1F]">{s.shelterName}</div>
                  <div className="text-[10px] text-[#5F6670] mt-0.5">{s.locationAddress}</div>
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  <span className="font-mono text-[11px] font-bold text-[#171A1F] bg-[#F5F6F8] px-1.5 py-0.5 rounded border border-[#D9DDE3]">
                    {s.taluka}
                  </span>
                </td>

                <td className="py-2.5 px-3 align-top whitespace-nowrap font-mono text-[11px]">
                  <div>Capacity: <strong className="text-[#171A1F]">{s.capacity}</strong></div>
                  <div className="text-[10px] text-[#5F6670]">
                    Occupied: <strong>{s.occupied}</strong> • Avail: <strong className="text-[#16A34A]">{s.available}</strong>
                  </div>
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  <span className="text-[10px] font-mono font-bold text-[#171A1F]">
                    {s.accessibility}
                  </span>
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  {s.medicalSupportAvailable ? (
                    <span className="text-[10px] font-mono font-bold text-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.2 rounded border border-[#BBF7D0]">
                      ATTACHED DOCTOR
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-[#5F6670]">NONE</span>
                  )}
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getStatusBadge(s.status)}`}>
                    {s.status.replace("_", " ")}
                  </span>
                </td>

                <td className="py-2.5 px-3 align-top text-right whitespace-nowrap text-[11px]">
                  <div className="font-medium text-[#171A1F]">{s.nodalOfficer}</div>
                  <div className="text-[10px] font-mono text-[#1E40AF] mt-0.5">{s.contact}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
