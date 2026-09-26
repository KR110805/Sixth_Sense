"use client";

import React from "react";
import Link from "next/link";
import { ProvenancePanel } from "../../../components/technical/ProvenancePanel";

export default function SystemProvenancePage() {
  return (
    <div className="space-y-5 max-w-7xl mx-auto p-4 sm:p-6 pb-8 select-none font-sans text-xs text-[#171A1F]">
      {/* Navigation Breadcrumb Bar */}
      <div className="flex items-center justify-between bg-white p-3.5 rounded border border-[#D9DDE3] shadow-xs">
        <Link
          href="/system/data-health"
          className="inline-flex items-center gap-1.5 text-xs text-[#1E40AF] hover:text-[#1D4ED8] font-bold font-mono transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Back to Data Health</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#5F6670] font-mono text-[11px] font-bold">
            Audit Level 3: Immutable Provenance
          </span>
        </div>
      </div>

      {/* Main Provenance Panel */}
      <ProvenancePanel />
    </div>
  );
}
