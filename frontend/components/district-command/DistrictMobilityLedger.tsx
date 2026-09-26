"use client";

import React, { useState } from "react";
import { DistrictMobilityCorridor } from "../../lib/districtData";

interface DistrictMobilityLedgerProps {
  corridors: DistrictMobilityCorridor[];
  selectedTalukaId?: string;
  onSelectCorridor?: (corridor: DistrictMobilityCorridor) => void;
}

export const DistrictMobilityLedger: React.FC<DistrictMobilityLedgerProps> = ({
  corridors,
  selectedTalukaId,
}) => {
  const [selectedDrawerCorr, setSelectedDrawerCorr] = useState<DistrictMobilityCorridor | null>(null);

  const filtered = corridors.filter((c) => {
    if (selectedTalukaId) {
      const match = c.talukasTraversed.some(
        (t) => t.toLowerCase() === selectedTalukaId.toLowerCase()
      );
      if (!match) return false;
    }
    return true;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "BLOCKED":
        return "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]";
      case "RESTRICTED":
        return "bg-[#FFEDD5] text-[#EA580C] border-[#FED7AA]";
      case "SLOW":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "OPEN":
      default:
        return "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]";
    }
  };

  return (
    <div className="bg-white rounded border border-[#D9DDE3] shadow-xs flex flex-col h-full font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#D97706]">alt_route</span>
          <span className="font-mono font-bold text-xs uppercase tracking-wider text-[#171A1F]">
            HIGHWAY & GHAT PASS MOBILITY LEDGER
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white text-[#171A1F] border border-[#D9DDE3] font-bold">
            {filtered.length} CORRIDORS
          </span>
        </div>
        <span className="text-[10px] font-mono text-[#5F6670]">
          AGENCY: HIGHWAY SAFETY PATROL & PWD
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-[10px] font-mono text-[#5F6670] uppercase tracking-wider">
              <th className="py-2.5 px-3 font-bold">CORRIDOR & TYPE</th>
              <th className="py-2.5 px-3 font-bold">TALUKAS TRAVERSED</th>
              <th className="py-2.5 px-2 font-bold">STATUS</th>
              <th className="py-2.5 px-2 font-bold">FLOW SPEED</th>
              <th className="py-2.5 px-3 font-bold">ACTIVE RESTRICTION & REASON</th>
              <th className="py-2.5 px-3 font-bold text-right">LAST UPDATED</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((c) => (
              <tr
                key={c.id}
                onClick={() => setSelectedDrawerCorr(c)}
                className="hover:bg-[#F9FAFB] transition-colors cursor-pointer group"
              >
                <td className="py-2.5 px-3 align-top">
                  <div className="font-bold text-[#171A1F] group-hover:text-[#1E40AF] transition-colors">
                    {c.corridorName}
                  </div>
                  <div className="text-[10px] font-mono font-bold text-[#5F6670] mt-0.5">
                    {c.roadType.replace("_", " ")} • {c.lengthKm} km
                  </div>
                </td>

                <td className="py-2.5 px-3 align-top text-[11px] font-mono">
                  {c.talukasTraversed.join(" → ")}
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getStatusBadge(c.currentStatus)}`}>
                    {c.currentStatus}
                  </span>
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap font-mono text-[11px]">
                  <strong>{c.speedFlowKmh}</strong> km/h
                </td>

                <td className="py-2.5 px-3 align-top max-w-sm text-[11px]">
                  {c.activeRestriction ? (
                    <div>
                      <strong className="text-[#DC2626] font-mono text-[10px] block">
                        {c.activeRestriction}
                      </strong>
                      <span className="text-[#5F6670] text-[10px] mt-0.5 block">
                        Cause: {c.restrictionReason}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[#16A34A] text-[10px] font-mono">Normal uninterrupted flow</span>
                  )}
                </td>

                <td className="py-2.5 px-3 align-top text-right whitespace-nowrap font-mono text-[10px] text-[#5F6670]">
                  {c.lastUpdated}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Drawer */}
      {selectedDrawerCorr && (
        <div className="fixed inset-0 z-[600] flex justify-end select-none font-sans">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-2xs" onClick={() => setSelectedDrawerCorr(null)} />
          <div className="relative w-full max-w-md h-full bg-white border-l border-[#D9DDE3] shadow-2xl flex flex-col z-10 text-xs text-[#171A1F]">
            <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold text-[#D97706] uppercase">
                  HIGHWAY MOBILITY PROFILE
                </span>
                <h3 className="text-sm font-bold text-[#171A1F] mt-0.5">{selectedDrawerCorr.corridorName}</h3>
              </div>
              <button
                onClick={() => setSelectedDrawerCorr(null)}
                className="w-7 h-7 rounded hover:bg-[#E5E7EB] flex items-center justify-center text-[#5F6670]"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="p-3 rounded bg-[#F8F9FA] border border-[#E5E7EB] space-y-1.5 text-[11px]">
                <div>Road Classification: <strong className="font-mono text-[#171A1F]">{selectedDrawerCorr.roadType}</strong></div>
                <div>Talukas Traversed: <strong className="text-[#171A1F]">{selectedDrawerCorr.talukasTraversed.join(", ")}</strong></div>
                <div>Length: <strong className="font-mono text-[#171A1F]">{selectedDrawerCorr.lengthKm} km</strong></div>
                <div>Status: <span className={`font-mono font-bold px-1.5 py-0.2 rounded border ${getStatusBadge(selectedDrawerCorr.currentStatus)}`}>{selectedDrawerCorr.currentStatus}</span></div>
                <div>Flow Velocity: <strong className="font-mono text-[#171A1F]">{selectedDrawerCorr.speedFlowKmh} km/h</strong></div>
              </div>

              {selectedDrawerCorr.activeRestriction && (
                <div className="p-3 rounded bg-[#FEF2F2] border border-[#FECACA]">
                  <span className="text-[10px] font-mono font-bold text-[#DC2626] uppercase block mb-1">
                    CURRENT RESTRICTION DIRECTIVE
                  </span>
                  <p className="text-xs text-[#991B1B] font-medium leading-snug">
                    {selectedDrawerCorr.activeRestriction}
                  </p>
                  <p className="text-[11px] text-[#7F1D1D] mt-1">
                    Engineering Rationale: {selectedDrawerCorr.restrictionReason}
                  </p>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-[#D9DDE3] bg-[#F5F6F8]">
              <button
                onClick={() => setSelectedDrawerCorr(null)}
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
