"use client";

import React from "react";
import Link from "next/link";
import { HistoricalReplayLab } from "../../../components/HistoricalReplayLab";

export default function SpecializedHistoricalReplayPage() {
  return (
    <div className="space-y-4 max-w-7xl mx-auto p-4 sm:p-6 pb-8 select-none font-sans text-xs text-[#171A1F]">
      {/* Navigation Header */}
      <div className="flex items-center justify-between bg-white p-3.5 rounded border border-[#D9DDE3] shadow-xs">
        <Link
          href="/specialized-risk"
          className="inline-flex items-center gap-1.5 text-xs text-[#1E40AF] hover:text-[#1D4ED8] font-bold font-mono transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Back to Specialized Suite</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded bg-[#EFF6FF] text-[#1E40AF] font-mono text-xs border border-[#BFDBFE] font-bold">
            HISTORICAL EVENT REPLAY LAB
          </span>
        </div>
      </div>

      {/* Replay Notice */}
      <div className="p-3 bg-white border border-[#D9DDE3] rounded text-xs text-[#5F6670] flex items-start gap-2.5 shadow-xs">
        <span className="material-symbols-outlined text-[18px] text-[#B45309] shrink-0 mt-0.5">warning</span>
        <div>
          <strong className="text-[#171A1F] uppercase font-mono">DEMO FOUNDATION DISCLAIMER: </strong>
          <span>Past event replay demonstrates how the deterministic multi-source risk engine and physical alarm hub process historical observations under calibrated benchmark datasets.</span>
        </div>
      </div>

      {/* Main Historical Replay Lab Component */}
      <div className="bg-white border border-[#D9DDE3] rounded-lg p-4 sm:p-5 shadow-xs">
        <HistoricalReplayLab />
      </div>
    </div>
  );
}
