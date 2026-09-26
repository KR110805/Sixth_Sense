"use client";

import React, { useState } from "react";
import { DistrictFieldReport } from "../../lib/districtData";
import { useAuthority } from "../auth/AuthorityContext";

interface DistrictFieldIntelligenceProps {
  reports: DistrictFieldReport[];
  selectedTalukaId?: string;
}

export const DistrictFieldIntelligence: React.FC<DistrictFieldIntelligenceProps> = ({
  reports,
  selectedTalukaId,
}) => {
  const { canSubmitFieldReport } = useAuthority();
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const filtered = reports.filter((r) => {
    if (selectedTalukaId && r.taluka.toLowerCase() !== selectedTalukaId.toLowerCase()) {
      return false;
    }
    return true;
  });

  return (
    <div className="bg-white rounded border border-[#D9DDE3] shadow-xs flex flex-col h-full font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#4F46E5]">visibility</span>
          <span className="font-mono font-bold text-xs uppercase tracking-wider text-[#171A1F]">
            GROUND-TRUTH FIELD OBSERVATIONS & INTELLIGENCE
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white text-[#171A1F] border border-[#D9DDE3] font-bold">
            {filtered.length} DISPATCHES
          </span>
        </div>

        {canSubmitFieldReport() && (
          <button
            onClick={() => setShowSubmitModal(true)}
            className="px-2.5 py-1 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono font-bold text-[10px] transition-colors flex items-center gap-1 shadow-xs"
          >
            <span className="material-symbols-outlined text-[13px]">add</span>
            LOG FIELD OBSERVATION
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-[10px] font-mono text-[#5F6670] uppercase tracking-wider">
              <th className="py-2.5 px-3 font-bold">REPORT ID / HAZARD</th>
              <th className="py-2.5 px-2 font-bold">TALUKA</th>
              <th className="py-2.5 px-3 font-bold">REPORTER & AGENCY</th>
              <th className="py-2.5 px-3 font-bold">FIELD OBSERVATION / GROUND-TRUTH</th>
              <th className="py-2.5 px-2 font-bold">VERIFICATION</th>
              <th className="py-2.5 px-3 font-bold text-right">TIMESTAMP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-[#F9FAFB] transition-colors">
                <td className="py-2.5 px-3 align-top whitespace-nowrap">
                  <div className="font-mono font-bold text-[11px] text-[#171A1F]">{r.id}</div>
                  <div className="text-[10px] text-[#5F6670] font-mono">{r.hazard}</div>
                  {r.incidentId && (
                    <span className="text-[9px] font-mono text-[#1E40AF] bg-[#EFF6FF] px-1 py-0.2 rounded mt-0.5 inline-block">
                      {r.incidentId}
                    </span>
                  )}
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  <span className="font-mono text-[11px] font-bold text-[#171A1F] bg-[#F5F6F8] px-1.5 py-0.5 rounded border border-[#D9DDE3]">
                    {r.taluka}
                  </span>
                </td>

                <td className="py-2.5 px-3 align-top whitespace-nowrap text-[11px]">
                  <strong className="text-[#171A1F] block">{r.officerName}</strong>
                  <span className="text-[10px] font-mono text-[#5F6670]">{r.reporterType}</span>
                </td>

                <td className="py-2.5 px-3 align-top max-w-sm">
                  <div className="text-[11px] text-[#171A1F] leading-snug">{r.observations}</div>
                  <div className="text-[10px] text-[#5F6670] mt-1 flex items-center gap-2">
                    <span>{r.location}</span>
                    {r.hasPhotoEvidence && (
                      <span className="inline-flex items-center gap-0.5 text-[#1E40AF] font-mono font-bold">
                        <span className="material-symbols-outlined text-[12px]">photo_camera</span>
                        EVIDENCE ATTACHED
                      </span>
                    )}
                  </div>
                </td>

                <td className="py-2.5 px-2 align-top whitespace-nowrap">
                  <span
                    className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                      r.verification === "VERIFIED"
                        ? "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]"
                        : r.verification === "UNVERIFIED"
                        ? "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]"
                        : "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]"
                    }`}
                  >
                    {r.verification}
                  </span>
                </td>

                <td className="py-2.5 px-3 align-top text-right whitespace-nowrap font-mono text-[10px] text-[#5F6670]">
                  {r.timestamp}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Mock */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-[700] flex items-center justify-center bg-black/40 backdrop-blur-2xs p-4">
          <div className="bg-white rounded-lg border border-[#D9DDE3] shadow-2xl max-w-md w-full p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[#D9DDE3]">
              <h3 className="font-bold text-sm uppercase font-mono text-[#171A1F]">
                LOG GROUND FIELD OBSERVATION
              </h3>
              <button onClick={() => setShowSubmitModal(false)} className="text-[#5F6670]">✕</button>
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold text-[#5F6670] uppercase mb-1">
                SECTOR / TALUKA LOCATION:
              </label>
              <input
                type="text"
                placeholder="e.g. Varandha Ghat Km 35.8, Bhor"
                className="w-full p-2 border border-[#D9DDE3] rounded font-sans focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold text-[#5F6670] uppercase mb-1">
                PHYSICAL HAZARD OBSERVATIONS:
              </label>
              <textarea
                rows={3}
                placeholder="Describe road blockage, river cresting, or landslide movement..."
                className="w-full p-2 border border-[#D9DDE3] rounded font-sans focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D9DDE3]">
              <button
                onClick={() => setShowSubmitModal(false)}
                className="px-3 py-1.5 rounded border border-[#D9DDE3] text-[#5F6670] font-mono text-xs font-bold"
              >
                CANCEL
              </button>
              <button
                onClick={() => {
                  alert("Field report registered and synchronized with DEOC.");
                  setShowSubmitModal(false);
                }}
                className="px-3 py-1.5 rounded bg-[#1E40AF] text-white font-mono text-xs font-bold"
              >
                SUBMIT REPORT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
