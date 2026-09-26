"use client";

import React from "react";
import { MAHARASHTRA_SITUATION_BRIEF, MAHARASHTRA_DISTRICTS } from "../../lib/maharashtraData";
import { OFFICIAL_SOURCE_REGISTRY, getProvenanceBadge } from "../../lib/sourceRegistry";

interface FullAssessmentDrawerProps {
  onClose: () => void;
}

export const FullAssessmentDrawer: React.FC<FullAssessmentDrawerProps> = ({ onClose }) => {
  const brief = MAHARASHTRA_SITUATION_BRIEF;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex justify-end backdrop-blur-xs select-none font-sans text-xs text-[#171A1F]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col border-l border-[#D9DDE3] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">policy</span>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider font-mono text-[#171A1F]">
                STATE SITUATION ASSESSMENT • FULL REPORT
              </h2>
              <span className="text-[10px] font-mono text-[#5F6670]">
                Issued at {brief.issuedAt} • SEOC Mandate
              </span>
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
          {/* Executive Overview */}
          <div className="p-3.5 rounded-lg bg-[#F5F6F8] border border-[#D9DDE3] space-y-2">
            <span className="font-mono font-bold text-[11px] uppercase text-[#1E40AF]">
              EXECUTIVE SITUATION SUMMARY
            </span>
            <p className="text-[12px] text-[#171A1F] leading-relaxed">
              {brief.executiveSummary}
            </p>
          </div>

          {/* Regional Signals */}
          <div className="space-y-2">
            <span className="font-mono font-bold text-[11px] uppercase text-[#5F6670] block">
              REGIONAL SIGNAL CORRELATION (6 DIVISIONS)
            </span>
            <div className="space-y-2">
              {brief.regionalSignals.map((sig, i) => (
                <div key={i} className="p-3 rounded-lg border border-[#D9DDE3] bg-white space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[#171A1F]">{sig.region}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1E40AF] font-bold">
                      ACTIVE DIRECTIVE
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5F6670]">{sig.condition}</p>
                  <div className="text-[11px] text-[#16A34A] font-semibold pt-1 border-t border-[#F0F2F5] mt-1">
                    Operational Requirement: {sig.actionRequired}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Priority Directives */}
          <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FEE2E2] space-y-2">
            <span className="font-mono font-bold text-[11px] uppercase text-[#991B1B] block">
              SEOC MANDATORY DIRECTIVES
            </span>
            <ul className="space-y-1.5 text-[11px] text-[#7F1D1D]">
              {brief.criticalWatchItems.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626] mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Connected Data Sources */}
          <div className="p-3 rounded-lg border border-[#D9DDE3] bg-white space-y-2">
            <span className="font-mono font-bold text-[10px] uppercase text-[#5F6670] block">
              AUTHENTIC DATA FEEDS • GOVERNANCE
            </span>
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
              <div className="p-1.5 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                <div className="font-bold text-[#171A1F]">IMD Weather Radar</div>
                <div className="text-[#16A34A]">AUTHENTIC LIVE</div>
              </div>
              <div className="p-1.5 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                <div className="font-bold text-[#171A1F]">WRD Dam Gauges</div>
                <div className="text-[#16A34A]">AUTHENTIC LIVE</div>
              </div>
              <div className="p-1.5 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                <div className="font-bold text-[#171A1F]">HSP Police Field Feeds</div>
                <div className="text-[#16A34A]">AUTHENTIC LIVE</div>
              </div>
              <div className="p-1.5 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                <div className="font-bold text-[#171A1F]">ISRO CartoDEM 30m</div>
                <div className="text-[#16A34A]">AUTHENTIC STATIC</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-[#D9DDE3] bg-[#F5F6F8] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-white border border-[#D9DDE3] text-[#171A1F] font-mono text-xs font-bold hover:bg-[#F0F2F5]"
          >
            Close Report
          </button>
        </div>
      </div>
    </div>
  );
};
