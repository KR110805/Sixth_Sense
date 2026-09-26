"use client";

import React, { useState } from "react";
import {
  DisasterType,
  SimulationMode,
  PRESET_SCENARIOS,
  PresetScenario,
} from "../../lib/responseSimulationData";

interface ScenarioControlsProps {
  currentDisaster: DisasterType;
  onSelectDisaster: (type: DisasterType) => void;
  currentMode: SimulationMode;
  onSelectMode: (mode: SimulationMode) => void;
  onSelectPreset: (preset: PresetScenario) => void;
  onRunSimulation: (overrides: {
    crowdSurge: number;
    rainSurge: number;
    sdrfUnavailable: boolean;
  }) => void;
  onSimulateBlockage: () => void;
  isBlocked: boolean;
  isLoading: boolean;
}

export const ScenarioControls: React.FC<ScenarioControlsProps> = ({
  currentDisaster,
  onSelectDisaster,
  currentMode,
  onSelectMode,
  onSelectPreset,
  onRunSimulation,
  onSimulateBlockage,
  isBlocked,
  isLoading,
}) => {
  const [crowdSurge, setCrowdSurge] = useState(0);
  const [rainSurge, setRainSurge] = useState(0);
  const [sdrfUnavailable, setSdrfUnavailable] = useState(false);
  const [showWhatIf, setShowWhatIf] = useState(false);

  const handleApply = () => {
    onRunSimulation({
      crowdSurge,
      rainSurge,
      sdrfUnavailable,
    });
  };

  return (
    <div className="bg-white border-b border-[#D9DDE3] px-3.5 py-2 select-none font-sans text-xs text-[#171A1F] space-y-2">
      {/* 1. Header Line: Title, Presets, and Main Action */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Module Title & District Anchor */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#171A1F] uppercase tracking-wide">
            <span className="material-symbols-outlined text-[18px] text-[#1E40AF]">route</span>
            <span>SAFE ROUTE &amp; RESPONSE SIMULATION</span>
          </div>
          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] font-bold">
            PUNE DISTRICT
          </span>
          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0] font-bold hidden sm:inline">
            AUTHENTIC CORRIDORS
          </span>
        </div>

        {/* Center: Presets Quick Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none font-mono text-[10px]">
          <span className="text-[#5F6670] uppercase font-bold shrink-0">DEMO PRESETS:</span>
          {PRESET_SCENARIOS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => onSelectPreset(preset)}
              className="px-2 py-0.5 rounded bg-[#F5F6F8] hover:bg-[#E5E7EB] border border-[#D9DDE3] text-[#171A1F] hover:text-[#1E40AF] transition-colors shrink-0"
              title={preset.description}
            >
              {preset.title.split("—")[0].trim()}
            </button>
          ))}
        </div>

        {/* Right: Primary Stress Action (SIMULATE ROUTE BLOCKAGE) */}
        <div className="flex items-center gap-2">
          <button
            id="btn-simulate-blockage"
            onClick={onSimulateBlockage}
            disabled={isLoading}
            className={`flex items-center gap-1.5 px-3 py-1 rounded font-mono font-bold text-[11px] transition-all shadow-xs ${
              isBlocked
                ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                : "bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]"
            }`}
            title="Simulate sudden failure/blockage on primary corridor"
          >
            <span className="material-symbols-outlined text-[15px]">
              {isBlocked ? "lock" : "block"}
            </span>
            <span>{isBlocked ? "ROUTE BLOCKED (REROUTED)" : "SIMULATE ROUTE BLOCKAGE"}</span>
          </button>

          <button
            onClick={() => setShowWhatIf(!showWhatIf)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded border font-mono text-[11px] transition-colors ${
              showWhatIf || crowdSurge > 0 || rainSurge > 0 || sdrfUnavailable
                ? "bg-[#EFF6FF] text-[#1E40AF] border-[#93C5FD]"
                : "bg-white text-[#5F6670] border-[#D9DDE3] hover:text-[#171A1F]"
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">tune</span>
            <span>WHAT-IF?</span>
            {(crowdSurge > 0 || rainSurge > 0 || sdrfUnavailable) && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#1E40AF]" />
            )}
          </button>
        </div>
      </div>

      {/* 2. Sub-Row: Disaster Type Selector & Simulation Modes */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E5E7EB]">
        {/* Disaster Type Pills */}
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none font-mono text-[10px]">
          <span className="text-[#5F6670] uppercase font-bold shrink-0">DISASTER:</span>
          {(["LANDSLIDE", "FLOOD", "EARTHQUAKE", "FIRE", "INDUSTRIAL_CHEMICAL", "CROWD_EMERGENCY"] as DisasterType[]).map(
            (dtype) => (
              <button
                key={dtype}
                onClick={() => onSelectDisaster(dtype)}
                className={`px-2 py-0.5 rounded transition-colors uppercase font-bold shrink-0 ${
                  currentDisaster === dtype
                    ? "bg-[#1E40AF] text-white shadow-xs"
                    : "bg-[#F5F6F8] text-[#5F6670] hover:bg-[#E5E7EB] border border-[#D9DDE3]"
                }`}
              >
                {dtype.replace(/_/g, " ")}
              </button>
            )
          )}
        </div>

        {/* Operational Modes */}
        <div className="flex items-center gap-1 font-mono text-[10px]">
          <span className="text-[#5F6670] uppercase font-bold shrink-0">MODE:</span>
          {(["EVACUATION", "RESPONSE_TEAM", "MEDICAL_EVACUATION"] as SimulationMode[]).map((m) => (
            <button
              key={m}
              onClick={() => onSelectMode(m)}
              className={`px-2 py-0.5 rounded transition-colors uppercase font-bold ${
                currentMode === m
                  ? "bg-[#166534] text-white shadow-xs"
                  : "bg-[#F5F6F8] text-[#5F6670] hover:bg-[#E5E7EB] border border-[#D9DDE3]"
              }`}
            >
              {m.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Expandable What-If Stress Configuration Panel */}
      {showWhatIf && (
        <div className="p-3 rounded-lg bg-[#F5F6F8] border border-[#D9DDE3] space-y-2.5 animate-fadeIn">
          <div className="flex items-center justify-between pb-1 border-b border-[#D9DDE3]">
            <span className="font-mono font-bold text-[10px] text-[#1E40AF] uppercase tracking-wider">
              DYNAMIC WHAT-IF SIMULATION PARAMETERS
            </span>
            <span className="text-[10px] font-mono text-[#5F6670]">
              Recalculates route cost, crowd penalties &amp; force escalations
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
            {/* Rainfall Surge Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#5F6670]">Rainfall Surge:</span>
                <strong className="text-[#171A1F]">+{rainSurge}%</strong>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="10"
                value={rainSurge}
                onChange={(e) => setRainSurge(Number(e.target.value))}
                className="w-full h-1.5 bg-[#D9DDE3] rounded-lg appearance-none cursor-pointer accent-[#1E40AF]"
              />
              <span className="text-[9px] text-[#5F6670] block">Elevates slope pore pressure &amp; flood risk</span>
            </div>

            {/* Crowd Surge Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#5F6670]">Crowd Density Surge:</span>
                <strong className="text-[#171A1F]">+{crowdSurge}%</strong>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="10"
                value={crowdSurge}
                onChange={(e) => setCrowdSurge(Number(e.target.value))}
                className="w-full h-1.5 bg-[#D9DDE3] rounded-lg appearance-none cursor-pointer accent-[#1E40AF]"
              />
              <span className="text-[9px] text-[#5F6670] block">Triggers high-density avoidance penalties</span>
            </div>

            {/* Force Escalation Toggle */}
            <div className="flex flex-col justify-between p-2 rounded bg-white border border-[#D9DDE3]">
              <label className="flex items-center gap-2 cursor-pointer text-[11px]">
                <input
                  type="checkbox"
                  checked={sdrfUnavailable}
                  onChange={(e) => setSdrfUnavailable(e.target.checked)}
                  className="rounded text-[#1E40AF] focus:ring-0"
                />
                <span className="font-bold text-[#DC2626]">SDRF Force Unavailable</span>
              </label>
              <span className="text-[9px] text-[#5F6670] mt-1">
                Forces AI optimization to escalate NDRF Battalion to Primary Response
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#D9DDE3]">
            <button
              onClick={() => {
                setCrowdSurge(0);
                setRainSurge(0);
                setSdrfUnavailable(false);
                onRunSimulation({ crowdSurge: 0, rainSurge: 0, sdrfUnavailable: false });
              }}
              className="px-2.5 py-1 rounded bg-white hover:bg-[#E5E7EB] text-[#5F6670] border border-[#D9DDE3] font-mono text-[10px]"
            >
              Reset to Baseline
            </button>
            <button
              onClick={handleApply}
              className="px-3 py-1 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono font-bold text-[10px] transition-colors"
            >
              Recalculate Simulation
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
