"use client";

import React, { useState } from "react";
import {
  MAHARASHTRA_FIELD_REPORTS,
  MaharashtraFieldReport,
} from "../../lib/maharashtraData";
import { StateMap } from "./StateMap";

export const FieldIntelligenceView: React.FC = () => {
  const [reports, setReports] = useState<MaharashtraFieldReport[]>(MAHARASHTRA_FIELD_REPORTS);
  const [selectedReport, setSelectedReport] = useState<MaharashtraFieldReport | null>(reports[0]);
  const [activeStageFilter, setActiveStageFilter] = useState<string>("ALL");

  const stages = ["ALL", "REPORTED", "UNDER_REVIEW", "CORRELATED", "VERIFIED", "ACTIONED"];

  const filteredReports = reports.filter((r) => {
    if (activeStageFilter === "ALL") return true;
    return r.verificationStage === activeStageFilter;
  });

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">fact_check</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA FIELD INTELLIGENCE &amp; VERIFICATION
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Human verification pipeline: District Disaster Officers, Highway Safety Patrol (HSP), SDRF reconnaissance, and verified citizen observers
          </p>
        </div>

        {/* 5-Stage Visual Workflow Pill */}
        <div className="flex items-center gap-1 bg-[#F5F6F8] p-1.5 rounded border border-[#D9DDE3] text-[10px] font-mono uppercase font-bold text-[#5F6670] overflow-x-auto">
          <span className="text-[#171A1F]">REPORT</span>
          <span>&rarr;</span>
          <span className="text-[#D97706]">REVIEW</span>
          <span>&rarr;</span>
          <span className="text-[#2563EB]">CORRELATE</span>
          <span>&rarr;</span>
          <span className="text-[#16A34A]">VERIFY</span>
          <span>&rarr;</span>
          <span className="text-[#1E40AF]">ACTIONABLE</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 bg-white p-1 rounded border border-[#D9DDE3] shadow-xs overflow-x-auto">
        {stages.map((stg) => (
          <button
            key={stg}
            onClick={() => setActiveStageFilter(stg)}
            className={`px-3 py-1.5 rounded uppercase font-semibold text-[11px] whitespace-nowrap transition-colors ${
              activeStageFilter === stg
                ? "bg-[#1E40AF] text-white"
                : "text-[#5F6670] hover:text-[#171A1F]"
            }`}
          >
            {stg.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Main Grid: Map + Verification Queue */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Verification Queue List */}
        <div className="xl:col-span-5 bg-white rounded border border-[#D9DDE3] shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              INCOMING RECONNAISSANCE QUEUE ({filteredReports.length})
            </span>
            <span className="text-[10px] text-[#5F6670] font-mono">SEOC INTAKE</span>
          </div>

          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {filteredReports.map((r) => (
              <div
                key={r.id}
                onClick={() => setSelectedReport(r)}
                className={`p-3 rounded border transition-colors cursor-pointer space-y-1.5 ${
                  selectedReport?.id === r.id
                    ? "bg-[#EFF6FF] border-[#1E40AF]"
                    : "bg-[#F5F6F8] border-[#D9DDE3] hover:bg-[#F5F6F8]/80"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#1E40AF] font-mono">{r.id}</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase ${
                      r.verificationStage === "ACTIONED"
                        ? "bg-[#DCFCE7] text-[#16A34A]"
                        : r.verificationStage === "VERIFIED"
                        ? "bg-[#EFF6FF] text-[#1E40AF]"
                        : "bg-[#FEF3C7] text-[#D97706]"
                    }`}
                  >
                    {r.verificationStage}
                  </span>
                </div>
                <div className="font-semibold text-xs text-[#171A1F]">{r.locationDescription}</div>
                <div className="text-[11px] text-[#5F6670] line-clamp-2">"{r.observationText}"</div>
                <div className="flex items-center justify-between pt-1 text-[10px] text-[#5F6670]">
                  <span>Source: {r.sourceName}</span>
                  <span className="font-mono">{r.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Report Inspection & Map */}
        <div className="xl:col-span-7 space-y-3">
          {selectedReport && (
            <div className="bg-white rounded border border-[#D9DDE3] shadow-xs p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
                <div>
                  <div className="text-xs font-bold text-[#1E40AF] font-mono">{selectedReport.id}</div>
                  <h3 className="text-sm font-bold text-[#171A1F] mt-0.5">{selectedReport.locationDescription}</h3>
                  <div className="text-[11px] text-[#5F6670]">
                    District: {selectedReport.district} ({selectedReport.division} Div.)
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-[#EFF6FF] text-[#1E40AF] font-mono">
                    STAGE: {selectedReport.verificationStage}
                  </span>
                  <div className="text-[10px] text-[#5F6670] mt-1 font-mono">{selectedReport.timestamp}</div>
                </div>
              </div>

              <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-xs leading-relaxed text-[#171A1F]">
                "{selectedReport.observationText}"
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                  <span className="text-[10px] text-[#5F6670] uppercase font-mono block">Observer Agency</span>
                  <strong className="text-[#171A1F]">{selectedReport.sourceName}</strong>
                </div>
                <div className="p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                  <span className="text-[10px] text-[#5F6670] uppercase font-mono block">Hazard Classification</span>
                  <strong className="text-[#171A1F]">{selectedReport.hazardType} • {selectedReport.severity}</strong>
                </div>
              </div>

              {selectedReport.evidenceAttachments.length > 0 && (
                <div>
                  <span className="text-[10px] font-bold text-[#5F6670] uppercase font-mono block mb-1">
                    ATTACHED RECONNAISSANCE EVIDENCE
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedReport.evidenceAttachments.map((att, idx) => (
                      <span key={idx} className="px-2 py-1 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[11px] text-[#1E40AF] font-mono flex items-center gap-1">
                        <span className="material-symbols-outlined text-[13px]">attach_file</span>
                        {att}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Location Map */}
          <div className="bg-white rounded border border-[#D9DDE3] shadow-xs overflow-hidden h-[260px]">
            <StateMap heightClassName="h-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
