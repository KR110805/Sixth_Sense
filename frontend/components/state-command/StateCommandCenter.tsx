"use client";

import React, { useState } from "react";
import { StateSituationStrip } from "./StateSituationStrip";
import { StateMap } from "./StateMap";
import { StateIntelligencePanel } from "./StateIntelligencePanel";
import { OperationalStatusBar } from "./OperationalStatusBar";
import { DistrictSituationDrawer } from "./DistrictSituationDrawer";
import { IncidentDetailDrawer } from "./IncidentDetailDrawer";
import { CopilotDrawer } from "./CopilotDrawer";
import { StateDistrictRecord, OperationalIncident } from "../../lib/stateCommandData";
import { MaharashtraCorridor } from "../../lib/maharashtraData";

export const StateCommandCenter: React.FC = () => {
  const [activeDistrictDrawer, setActiveDistrictDrawer] = useState<StateDistrictRecord | null>(null);
  const [activeIncidentDrawer, setActiveIncidentDrawer] = useState<OperationalIncident | null>(null);
  const [intelligencePanelOpen, setIntelligencePanelOpen] = useState<boolean>(true);
  const [isCopilotOpen, setIsCopilotOpen] = useState<boolean>(false);

  const handleSelectDistrict = (district: StateDistrictRecord) => {
    // District selected
  };

  const handleSelectIncident = (incident: OperationalIncident) => {
    // Open incident drawer directly or highlight in panel
    setActiveIncidentDrawer(incident);
  };

  const handleSelectRoad = (road: MaharashtraCorridor) => {
    // Road selected
  };

  return (
    <div className="flex flex-col h-full w-full min-h-[calc(100vh-5rem)] bg-[#F5F6F8] overflow-hidden select-none font-sans">
      {/* 1. HORIZONTAL STATE SITUATION STRIP (Max 5 primary indicators) */}
      <StateSituationStrip />

      {/* 2. MAIN OPERATIONAL WORKSPACE (MAP + INTELLIGENCE PANEL) */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 min-h-0 overflow-hidden relative">
        {/* DOMINANT STATE GEOSPATIAL MAP VIEWPORT — 75% width target */}
        <div
          className={`${
            intelligencePanelOpen ? "xl:col-span-9" : "col-span-12"
          } h-full min-h-[400px] p-1.5 flex flex-col transition-all duration-300 relative`}
        >
          <div className="flex-1 relative h-full w-full">
            <StateMap
              onSelectDistrict={handleSelectDistrict}
              onSelectIncident={handleSelectIncident}
              onSelectRoad={handleSelectRoad}
              heightClassName="h-full"
            />

            {/* Toggle button to show intelligence if collapsed */}
            {!intelligencePanelOpen && (
              <button
                onClick={() => setIntelligencePanelOpen(true)}
                className="absolute top-3 right-3 z-[600] px-3 py-1.5 rounded-md shadow-md border border-[#D9DDE3] bg-white text-[#1E40AF] font-mono text-xs font-bold hover:bg-[#F5F6F8] transition-colors flex items-center gap-1.5"
                title="Show Situation Intelligence Console"
              >
                <span className="material-symbols-outlined text-[16px]">dock_to_left</span>
                <span>Show Intelligence</span>
              </button>
            )}
          </div>
        </div>

        {/* RIGHT INTELLIGENCE COMMAND CONSOLE — 25% width, collapsible */}
        {intelligencePanelOpen && (
          <div className="xl:col-span-3 h-full min-h-[380px] overflow-hidden transition-all duration-300">
            <StateIntelligencePanel
              onOpenDistrictDrawer={(dist) => setActiveDistrictDrawer(dist)}
              onOpenIncidentDrawer={(inc) => setActiveIncidentDrawer(inc)}
              onToggleCollapse={() => setIntelligencePanelOpen(false)}
              onOpenCopilot={() => setIsCopilotOpen(true)}
            />
          </div>
        )}
      </div>

      {/* 3. BOTTOM OPERATIONAL INTELLIGENCE BAND (Tabbed feed per Section 18) */}
      <OperationalStatusBar
        onSelectIncident={(inc) => setActiveIncidentDrawer(inc)}
      />

      {/* DISTRICT SITUATION DRAWER */}
      {activeDistrictDrawer && (
        <DistrictSituationDrawer
          district={activeDistrictDrawer}
          onClose={() => setActiveDistrictDrawer(null)}
        />
      )}

      {/* INCIDENT LIFECYCLE DRAWER (Section 19) */}
      {activeIncidentDrawer && (
        <IncidentDetailDrawer
          incident={activeIncidentDrawer}
          onClose={() => setActiveIncidentDrawer(null)}
        />
      )}

      {/* FLOATING COPILOT TRIGGER (Active when right panel is collapsed) */}
      {!intelligencePanelOpen && (
        <button
          onClick={() => setIsCopilotOpen(true)}
          className="fixed bottom-11 right-3 z-[500] px-3 py-1.5 rounded-md shadow-md border border-[#BFDBFE] bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono text-xs font-bold transition-all flex items-center gap-1.5"
          title="Open SIXTH SENSE Operational Intelligence Copilot"
          aria-label="Ask Sixth Sense Copilot"
        >
          <span className="material-symbols-outlined text-[15px]">smart_toy</span>
          <span className="tracking-wide">ASK COPILOT</span>
        </button>
      )}

      {/* COPILOT CONVERSATIONAL DRAWER */}
      <CopilotDrawer
        isOpen={isCopilotOpen}
        onClose={() => setIsCopilotOpen(false)}
      />
    </div>
  );
};
