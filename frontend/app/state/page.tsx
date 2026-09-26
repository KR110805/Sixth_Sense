"use client";

import React from "react";
import { StateSituationStrip } from "../../components/state-command/StateSituationStrip";
import { StateSituationBrief } from "../../components/state-command/StateSituationBrief";
import { StateMap } from "../../components/state-command/StateMap";
import { DistrictOverview } from "../../components/state-command/DistrictOverview";

export default function StateSituationPage() {
  return (
    <div className="space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      <StateSituationStrip />

      <div className="p-4 sm:p-6 space-y-4">
        <div className="bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">travel_explore</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              STATE REGIONAL SITUATION &amp; MACRO POSTURE
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1 font-sans">
            Strategic bird&apos;s-eye situational awareness across regional administrative corridors, cross-hazard signals, and emergency preparedness.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 h-[480px] bg-white rounded border border-[#D9DDE3] overflow-hidden">
            <StateMap heightClassName="h-full" />
          </div>
          <div className="lg:col-span-4 bg-white border border-[#D9DDE3] rounded shadow-xs p-4">
            <StateSituationBrief showHeader={true} />
          </div>
        </div>

        {/* District Matrix */}
        <div className="pt-2">
          <DistrictOverview />
        </div>
      </div>
    </div>
  );
}
