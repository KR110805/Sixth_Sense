"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ScenarioLabView } from "../../components/state-command/ScenarioLabView";
import { SafeRouteSimulation } from "../../components/response-planning/SafeRouteSimulation";

export default function ScenarioLabPage() {
  const [activeTab, setActiveTab] = useState<"SAFE_ROUTE" | "MACRO_STRESS">("SAFE_ROUTE");

  return (
    <div className="flex flex-col h-[calc(100vh-2.75rem)] w-full overflow-hidden select-none font-sans text-xs text-[#171A1F]">
      {/* Top Scenario Lab Mode Switcher Bar */}
      <div className="bg-white border-b border-[#D9DDE3] px-4 py-1.5 flex items-center justify-between shrink-0 shadow-2xs">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-xs uppercase tracking-wide text-[#171A1F]">
            SCENARIO &amp; RESPONSE LAB
          </span>
          <span className="text-[10px] font-mono text-[#5F6670] hidden sm:inline">
            Predictive modeling and tactical emergency routing
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/demo-protocol"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 font-mono text-[11px] font-bold transition-colors shadow-2xs"
          >
            <span className="material-symbols-outlined text-[15px] text-amber-600">settings_remote</span>
            <span>DEMO PROTOCOL CTRL</span>
          </Link>

          <div className="flex items-center gap-1 bg-[#F5F6F8] p-0.5 rounded border border-[#D9DDE3] font-mono text-[11px] font-bold">
          <button
            onClick={() => setActiveTab("SAFE_ROUTE")}
            className={`flex items-center gap-1.5 px-3 py-1 rounded transition-colors ${
              activeTab === "SAFE_ROUTE"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "text-[#5F6670] hover:text-[#171A1F]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">route</span>
            <span>SAFE ROUTE &amp; RESPONSE SIMULATION</span>
          </button>

          <button
            onClick={() => setActiveTab("MACRO_STRESS")}
            className={`flex items-center gap-1.5 px-3 py-1 rounded transition-colors ${
              activeTab === "MACRO_STRESS"
                ? "bg-[#1E40AF] text-white shadow-xs"
                : "text-[#5F6670] hover:text-[#171A1F]"
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">tune</span>
            <span>MACRO HAZARD LAB</span>
          </button>
        </div>
        </div>
      </div>

      {/* Main View Workspace */}
      <div className="flex-1 overflow-hidden">
        {activeTab === "SAFE_ROUTE" ? (
          <SafeRouteSimulation initialDistrictId="pune" />
        ) : (
          <div className="h-full overflow-y-auto p-4 sm:p-6">
            <ScenarioLabView />
          </div>
        )}
      </div>
    </div>
  );
}
