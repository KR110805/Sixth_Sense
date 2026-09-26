"use client";

import React from "react";

interface StateSituationBriefProps {
  onOpenFullAssessment?: () => void;
  showHeader?: boolean;
}

export const StateSituationBrief: React.FC<StateSituationBriefProps> = ({
  onOpenFullAssessment,
  showHeader = false,
}) => {
  return (
    <div className="space-y-3 font-sans text-xs text-[#171A1F]">
      {/* Title Header (rendered only when standalone) */}
      {showHeader && (
        <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[17px] text-[#1E40AF]">assignment</span>
            <span className="font-bold text-xs uppercase tracking-wider text-[#171A1F] font-mono">
              SITUATION INTELLIGENCE
            </span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] font-mono font-bold">
            ELEVATED
          </span>
        </div>
      )}

      {/* 1. CURRENT SITUATION */}
      <div className="space-y-1">
        <span className="text-[10px] text-[#5F6670] uppercase font-bold tracking-wider font-mono block">
          CURRENT SITUATION
        </span>
        <p className="text-[11.5px] text-[#171A1F] leading-relaxed">
          Multiple weather and hydrological signals are currently observed across Western Maharashtra and the Sahyadri Ghats. Four districts maintain active field alerts with precautionary road and river monitoring directives.
        </p>
      </div>

      <div className="h-px bg-[#D9DDE3]" />

      {/* 2. TOP DEVELOPMENTS */}
      <div className="space-y-2">
        <span className="text-[10px] text-[#5F6670] uppercase font-bold tracking-wider font-mono block">
          TOP DEVELOPMENTS
        </span>
        <div className="space-y-2">
          {/* Item 01 */}
          <div className="flex items-start gap-2">
            <span className="text-[10px] font-mono font-bold text-[#1E40AF] px-1 py-0.2 rounded bg-[#EFF6FF] border border-[#BFDBFE] shrink-0">01</span>
            <div>
              <div className="font-bold text-xs text-[#171A1F]">Western Ghats Corridor</div>
              <div className="text-[11px] text-[#5F6670] leading-snug">
                Elevated rainfall signal with geotechnical pore saturation along Varandha &amp; Kasara Ghats.
              </div>
            </div>
          </div>

          {/* Item 02 */}
          <div className="flex items-start gap-2">
            <span className="text-[10px] font-mono font-bold text-[#1E40AF] px-1 py-0.2 rounded bg-[#EFF6FF] border border-[#BFDBFE] shrink-0">02</span>
            <div>
              <div className="font-bold text-xs text-[#171A1F]">Kolhapur Basin</div>
              <div className="text-[11px] text-[#5F6670] leading-snug">
                Panchganga river gauge monitoring required; discharge advisories coordinated with WRD.
              </div>
            </div>
          </div>

          {/* Item 03 */}
          <div className="flex items-start gap-2">
            <span className="text-[10px] font-mono font-bold text-[#1E40AF] px-1 py-0.2 rounded bg-[#EFF6FF] border border-[#BFDBFE] shrink-0">03</span>
            <div>
              <div className="font-bold text-xs text-[#171A1F]">Raigad &amp; Konkan Coast</div>
              <div className="text-[11px] text-[#5F6670] leading-snug">
                Road accessibility degraded on NH-66 sections; Highway Safety Patrol stationed.
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="h-px bg-[#D9DDE3]" />

      {/* 3. WHY IT MATTERS */}
      <div className="space-y-1.5">
        <span className="text-[10px] text-[#5F6670] uppercase font-bold tracking-wider font-mono block">
          OPERATIONAL IMPACT
        </span>
        <ul className="space-y-1 text-[11px] text-[#5F6670]">
          <li className="flex items-start gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EA580C] mt-1 shrink-0" />
            <span>Coincident rainfall and ghat rockfall risk may constrain emergency logistics corridors.</span>
          </li>
          <li className="flex items-start gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1E40AF] mt-1 shrink-0" />
            <span>Downstream reservoir discharge requires early evacuation alert for low-lying settlements.</span>
          </li>
        </ul>
      </div>

      {/* 4. ACTION BUTTON TO OPEN COMPREHENSIVE DRAWER */}
      <button
        onClick={onOpenFullAssessment}
        className="w-full py-1.5 px-3 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs"
      >
        <span>VIEW FULL ASSESSMENT</span>
        <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
      </button>
    </div>
  );
};
