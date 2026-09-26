"use client";

import React, { useState, useEffect } from "react";
import {
  DisasterType,
  SimulationMode,
  SimulationResult,
  PRESET_SCENARIOS,
  PresetScenario,
  executeSimulationApi,
  simulateBlockageApi,
} from "../../lib/responseSimulationData";
import { ScenarioControls } from "./ScenarioControls";
import { SimulationMap } from "./SimulationMap";
import { RouteOptions } from "./RouteOptions";
import { TeamAssignmentPanel } from "./TeamAssignmentPanel";
import { CrowdManagementPanel } from "./CrowdManagementPanel";
import { ResponseTimeline } from "./ResponseTimeline";
import { AIExplanationCard } from "./AIExplanationCard";

interface SafeRouteSimulationProps {
  initialDistrictId?: string;
  initialIncidentId?: string;
  initialDisasterType?: DisasterType;
}

type ConsoleTab = "ROUTES" | "TEAMS" | "CROWD" | "TIMELINE" | "AI_REASONING";

export const SafeRouteSimulation: React.FC<SafeRouteSimulationProps> = ({
  initialDistrictId = "pune",
  initialIncidentId,
  initialDisasterType = "LANDSLIDE",
}) => {
  const [currentDisaster, setCurrentDisaster] = useState<DisasterType>(initialDisasterType);
  const [currentMode, setCurrentMode] = useState<SimulationMode>("EVACUATION");
  const [simulationData, setSimulationData] = useState<SimulationResult | null>(null);
  const [activeRouteId, setActiveRouteId] = useState<string>("route-primary-lower-risk");
  const [isBlocked, setIsBlocked] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ConsoleTab>("ROUTES");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Initial Load: Load Pune Bhor Landslide Preset or Custom Scenario
  useEffect(() => {
    const runInitial = async () => {
      setIsLoading(true);
      const res = await executeSimulationApi({
        disaster_type: currentDisaster,
        district_id: initialDistrictId,
        incident_id: initialIncidentId,
        start_location_name: "Bhor Taluka Sub-District Hospital",
        start_coords: [18.1472, 73.8441],
        destination_name: "Bhor Government Polytechnic Relief Shelter",
        destination_coords: [18.1520, 73.8420],
        mode: currentMode,
        blocked_route_ids: [],
        crowd_surge_pct: 0.0,
        rainfall_surge_pct: 0.0,
      });
      setSimulationData(res);
      setActiveRouteId(res.active_route_id);
      setIsLoading(false);
    };

    runInitial();
  }, [initialDistrictId, initialIncidentId]);

  // Handle Preset Selection
  const handleSelectPreset = async (preset: PresetScenario) => {
    setIsLoading(true);
    setCurrentDisaster(preset.disaster_type);
    setCurrentMode(preset.mode);
    setIsBlocked(false);

    const res = await executeSimulationApi({
      disaster_type: preset.disaster_type,
      district_id: preset.district,
      incident_id: preset.incident_id,
      start_location_name: preset.start_location,
      destination_name: preset.destination,
      mode: preset.mode,
      blocked_route_ids: [],
    });

    setSimulationData(res);
    setActiveRouteId(res.active_route_id);
    setBannerNotice(`Loaded Preset Scenario: ${preset.title}`);
    setTimeout(() => setBannerNotice(null), 4000);
    setIsLoading(false);
  };

  // Handle Dynamic What-If Overrides
  const handleRunSimulationWithOverrides = async (overrides: {
    crowdSurge: number;
    rainSurge: number;
    sdrfUnavailable: boolean;
  }) => {
    setIsLoading(true);
    const res = await executeSimulationApi({
      disaster_type: currentDisaster,
      district_id: initialDistrictId,
      mode: currentMode,
      blocked_route_ids: isBlocked ? ["route-primary-lower-risk"] : [],
      crowd_surge_pct: overrides.crowdSurge,
      rainfall_surge_pct: overrides.rainSurge,
      sdrf_unavailable: overrides.sdrfUnavailable,
    });

    setSimulationData(res);
    setActiveRouteId(res.active_route_id);
    setBannerNotice("Simulation recalculated with active What-If stress constraints.");
    setTimeout(() => setBannerNotice(null), 4000);
    setIsLoading(false);
  };

  // Handle Primary Route Failure (SIMULATE ROUTE BLOCKAGE)
  const handleSimulateBlockage = async () => {
    setIsLoading(true);
    const nextBlockedState = !isBlocked;
    setIsBlocked(nextBlockedState);

    let res: SimulationResult;
    if (nextBlockedState) {
      res = await simulateBlockageApi({
        disaster_type: currentDisaster,
        district_id: initialDistrictId,
        mode: currentMode,
        blocked_route_ids: ["route-primary-lower-risk"],
      });
      setBannerNotice(
        "CRITICAL: Primary corridor marked BLOCKED. Alternate route promoted to Active. Response teams rerouted."
      );
      setActiveTab("AI_REASONING"); // Switch to AI Reasoning to see What-If delta & explanation
    } else {
      res = await executeSimulationApi({
        disaster_type: currentDisaster,
        district_id: initialDistrictId,
        mode: currentMode,
        blocked_route_ids: [],
      });
      setBannerNotice("Corridor cleared. Primary lower-risk route restored.");
    }

    setSimulationData(res);
    setActiveRouteId(res.active_route_id);
    setTimeout(() => setBannerNotice(null), 5000);
    setIsLoading(false);
  };

  if (!simulationData) {
    return (
      <div className="flex items-center justify-center h-96 font-mono text-xs text-[#5F6670]">
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 border-2 border-[#1E40AF] border-t-transparent rounded-full animate-spin" />
          <span>Initializing Safe Route &amp; Response Simulation Engine...</span>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="safe-route-simulation"
      className="flex flex-col h-full w-full bg-[#F5F6F8] overflow-hidden select-none font-sans text-xs text-[#171A1F]"
    >
      {/* 1. TOP SCENARIO CONTROLS STRIP */}
      <ScenarioControls
        currentDisaster={currentDisaster}
        onSelectDisaster={(d) => {
          setCurrentDisaster(d);
          handleRunSimulationWithOverrides({ crowdSurge: 0, rainSurge: 0, sdrfUnavailable: false });
        }}
        currentMode={currentMode}
        onSelectMode={(m) => {
          setCurrentMode(m);
          handleRunSimulationWithOverrides({ crowdSurge: 0, rainSurge: 0, sdrfUnavailable: false });
        }}
        onSelectPreset={handleSelectPreset}
        onRunSimulation={handleRunSimulationWithOverrides}
        onSimulateBlockage={handleSimulateBlockage}
        isBlocked={isBlocked}
        isLoading={isLoading}
      />

      {/* Operational Banner Notice (if active) */}
      {bannerNotice && (
        <div
          className={`px-4 py-1.5 font-mono text-[11px] font-bold flex items-center justify-between transition-colors ${
            isBlocked
              ? "bg-[#FEE2E2] text-[#DC2626] border-b border-[#FECACA]"
              : "bg-[#DCFCE7] text-[#166534] border-b border-[#BBF7D0]"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">
              {isBlocked ? "warning" : "info"}
            </span>
            <span>{bannerNotice}</span>
          </div>
          <button onClick={() => setBannerNotice(null)} className="text-xs hover:underline">
            ✕
          </button>
        </div>
      )}

      {/* 2. MAIN OPERATIONAL WORKSPACE (72% MAP + 28% CONSOLE) */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 min-h-0 overflow-hidden relative">
        {/* MAP WORKSPACE (72% Width Target) */}
        <div className="xl:col-span-8 2xl:col-span-9 h-full p-2 flex flex-col min-h-[460px]">
          <SimulationMap
            candidateRoutes={simulationData.candidate_routes}
            activeRouteId={activeRouteId}
            onSelectRoute={(id) => setActiveRouteId(id)}
            dispatchedTeams={simulationData.dispatched_teams}
            crowdHotspots={simulationData.crowd_hotspots}
            crowdZones={simulationData.crowd_zones}
            startLocation={simulationData.start_location}
            destination={simulationData.destination}
            isBlocked={isBlocked}
            heightClassName="h-full"
          />
        </div>

        {/* RIGHT OPERATIONAL COMMAND CONSOLE (28% Width Target) */}
        <aside className="xl:col-span-4 2xl:col-span-3 h-full bg-white border-l border-[#D9DDE3] flex flex-col min-h-0 overflow-hidden">
          {/* Console Sub-Navigation Tabs */}
          <div className="flex items-center border-b border-[#D9DDE3] bg-[#F5F6F8] px-2 pt-1 gap-1 overflow-x-auto scrollbar-none font-mono text-[10px]">
            <button
              onClick={() => setActiveTab("ROUTES")}
              className={`px-2.5 py-1.5 font-bold rounded-t transition-colors border-t border-x ${
                activeTab === "ROUTES"
                  ? "bg-white text-[#1E40AF] border-[#D9DDE3] -mb-px"
                  : "bg-transparent text-[#5F6670] border-transparent hover:text-[#171A1F]"
              }`}
            >
              ROUTES ({simulationData.candidate_routes.length})
            </button>

            <button
              onClick={() => setActiveTab("TEAMS")}
              className={`px-2.5 py-1.5 font-bold rounded-t transition-colors border-t border-x ${
                activeTab === "TEAMS"
                  ? "bg-white text-[#1E40AF] border-[#D9DDE3] -mb-px"
                  : "bg-transparent text-[#5F6670] border-transparent hover:text-[#171A1F]"
              }`}
            >
              TEAMS ({simulationData.dispatched_teams.length})
            </button>

            <button
              onClick={() => setActiveTab("CROWD")}
              className={`px-2.5 py-1.5 font-bold rounded-t transition-colors border-t border-x ${
                activeTab === "CROWD"
                  ? "bg-white text-[#1E40AF] border-[#D9DDE3] -mb-px"
                  : "bg-transparent text-[#5F6670] border-transparent hover:text-[#171A1F]"
              }`}
            >
              CROWD
            </button>

            <button
              onClick={() => setActiveTab("TIMELINE")}
              className={`px-2.5 py-1.5 font-bold rounded-t transition-colors border-t border-x ${
                activeTab === "TIMELINE"
                  ? "bg-white text-[#1E40AF] border-[#D9DDE3] -mb-px"
                  : "bg-transparent text-[#5F6670] border-transparent hover:text-[#171A1F]"
              }`}
            >
              TIMELINE
            </button>

            <button
              onClick={() => setActiveTab("AI_REASONING")}
              className={`px-2.5 py-1.5 font-bold rounded-t transition-colors border-t border-x ${
                activeTab === "AI_REASONING"
                  ? "bg-white text-[#1E40AF] border-[#D9DDE3] -mb-px"
                  : "bg-transparent text-[#5F6670] border-transparent hover:text-[#171A1F]"
              }`}
            >
              AI WHAT-IF
            </button>
          </div>

          {/* Active Tab View Body */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {activeTab === "ROUTES" && (
              <RouteOptions
                routes={simulationData.candidate_routes}
                activeRouteId={activeRouteId}
                onSelectRoute={(id) => setActiveRouteId(id)}
                onSimulateBlockage={handleSimulateBlockage}
              />
            )}

            {activeTab === "TEAMS" && (
              <TeamAssignmentPanel teams={simulationData.dispatched_teams} />
            )}

            {activeTab === "CROWD" && (
              <CrowdManagementPanel
                hotspots={simulationData.crowd_hotspots}
                zones={simulationData.crowd_zones}
                onApplyIntervention={(act) => {
                  setBannerNotice(`Simulation Directive Applied: ${act}`);
                  setTimeout(() => setBannerNotice(null), 4000);
                }}
              />
            )}

            {activeTab === "TIMELINE" && (
              <ResponseTimeline
                timeline={simulationData.timeline}
                responsePlan={simulationData.response_plan}
              />
            )}

            {activeTab === "AI_REASONING" && (
              <AIExplanationCard
                explanation={simulationData.ai_explanation}
                whatIf={simulationData.what_if_comparison}
                onSimulateBlockage={handleSimulateBlockage}
                isBlocked={isBlocked}
              />
            )}
          </div>
        </aside>
      </div>

      {/* 3. BOTTOM DATA PROVENANCE & DISCLAIMER FOOTER */}
      <footer className="h-7 px-3 bg-white border-t border-[#D9DDE3] flex items-center justify-between text-[10px] font-mono text-[#5F6670] shrink-0">
        <div className="flex items-center gap-3 overflow-x-auto scrollbar-none">
          <span>PROVENANCE:</span>
          <span>Roads: <strong>OSM &amp; PWD</strong></span>
          <span>•</span>
          <span>Crowd: <strong className="text-[#D97706]">SIMULATED</strong></span>
          <span>•</span>
          <span>Risk: <strong>SIXTH SENSE FUSION</strong></span>
          <span>•</span>
          <span>Incident: <strong>AUTHENTIC SEOC</strong></span>
          <span>•</span>
          <span>Teams: <strong>STATIC HQ ROSTER</strong></span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 text-[#1E40AF] font-bold shrink-0">
          <span className="material-symbols-outlined text-[13px]">shield</span>
          <span>Simulation — decision support only</span>
        </div>
      </footer>
    </div>
  );
};
