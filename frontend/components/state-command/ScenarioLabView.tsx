"use client";

import React, { useState } from "react";
import { MAHARASHTRA_DISTRICTS } from "../../lib/maharashtraData";

interface ScenarioSector {
  id: string;
  name: string;
  division: string;
  primaryDistricts: string[];
  hazardType: string;
  baselineScore: number;
  baselineLevel: "Normal" | "Advisory" | "Warning" | "Critical";
  vulnerableCorridors: string[];
  apexReservoirOrFeature: string;
}

const MAHARASHTRA_SCENARIOS: ScenarioSector[] = [
  {
    id: "western-ghats",
    name: "Western Ghats Sahyadri Slope & Ghat Corridor",
    division: "Pune / Konkan",
    primaryDistricts: ["Pune", "Raigad", "Satara", "Thane"],
    hazardType: "Landslide & Ghat Disruption",
    baselineScore: 68,
    baselineLevel: "Advisory",
    vulnerableCorridors: ["Bhor Ghat (Mumbai-Pune Exp)", "Varandha Ghat (NH-965DD)", "Kasara Ghat (NH-48)"],
    apexReservoirOrFeature: "Khadakwasla & Mulshi Catchments",
  },
  {
    id: "panchganga-krishna",
    name: "Krishna-Panchganga Basin Inundation Zone",
    division: "Pune",
    primaryDistricts: ["Kolhapur", "Sangli"],
    hazardType: "River Inundation & Dam Discharge",
    baselineScore: 78,
    baselineLevel: "Warning",
    vulnerableCorridors: ["NH-48 Pune-Bengaluru Corridor", "Shirol-Kurundwad Road", "Kolhapur-Radhanagari State Highway"],
    apexReservoirOrFeature: "Koyna Dam (105.25 TMC) & Radhanagari",
  },
  {
    id: "konkan-coastal",
    name: "Konkan Coastal Cyclone & Estuary Flash Flood",
    division: "Konkan",
    primaryDistricts: ["Ratnagiri", "Raigad", "Sindhudurg", "Mumbai Suburban"],
    hazardType: "Cyclone Surge & Vashishti River Surge",
    baselineScore: 54,
    baselineLevel: "Advisory",
    vulnerableCorridors: ["NH-66 Mumbai-Goa Highway", "Chiplun Bridge Sector", "Alibag Coastal Road"],
    apexReservoirOrFeature: "Vashishti River & Koyna Stage IV Tailrace",
  },
  {
    id: "vidarbha-thermal",
    name: "Vidarbha Extreme Heatwave & Forest Aridity",
    division: "Nagpur / Amravati",
    primaryDistricts: ["Nagpur", "Chandrapur", "Wardha", "Yavatmal"],
    hazardType: "Heatwave & Industrial Fire",
    baselineScore: 42,
    baselineLevel: "Normal",
    vulnerableCorridors: ["Samruddhi Mahamarg (Nagpur Sector)", "NH-53 Amravati-Nagpur Corridor"],
    apexReservoirOrFeature: "Gosikhurd Dam & Tadoba Forest Fringe",
  },
  {
    id: "marathwada-drought",
    name: "Marathwada Agricultural Drought & Rain Shadow",
    division: "Chhatrapati Sambhajinagar",
    primaryDistricts: ["Chhatrapati Sambhajinagar", "Jalna", "Beed", "Dharashiv", "Latur"],
    hazardType: "Drought & Water Tanker Deficit",
    baselineScore: 61,
    baselineLevel: "Advisory",
    vulnerableCorridors: ["Dhule-Solapur National Highway (NH-52)", "Jalna-Nanded Link"],
    apexReservoirOrFeature: "Jayakwadi Reservoir (Godavari River)",
  },
];

export const ScenarioLabView: React.FC = () => {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("western-ghats");
  const [rainMult, setRainMult] = useState<number>(1.5);
  const [inflowSurge, setInflowSurge] = useState<number>(2.0);
  const [porePressureDelta, setPorePressureDelta] = useState<number>(35);
  const [loading, setLoading] = useState<boolean>(false);
  const [hasRun, setHasRun] = useState<boolean>(false);

  const scenario = MAHARASHTRA_SCENARIOS.find((s) => s.id === selectedScenarioId) || MAHARASHTRA_SCENARIOS[0];

  // Deterministic physical calculation
  const calculatedDelta = Math.round((rainMult - 1.0) * 12 + (inflowSurge - 1.0) * 8 + (porePressureDelta / 100) * 10);
  const simulatedScore = Math.min(100, Math.max(0, scenario.baselineScore + calculatedDelta));
  const simulatedLevel: "Normal" | "Advisory" | "Warning" | "Critical" =
    simulatedScore >= 80 ? "Critical" : simulatedScore >= 65 ? "Warning" : simulatedScore >= 45 ? "Advisory" : "Normal";

  const handleRunSimulation = () => {
    setLoading(true);
    setTimeout(() => {
      setHasRun(true);
      setLoading(false);
    }, 400);
  };

  const handleReset = () => {
    setRainMult(1.0);
    setInflowSurge(1.0);
    setPorePressureDelta(0);
    setHasRun(false);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D9DDE3] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[24px] text-[#1E40AF]">tune</span>
            <h1 className="text-xl font-bold text-[#171A1F] uppercase tracking-wide font-mono">
              SCENARIO LAB • MAHARASHTRA STRESS TESTING &amp; PLANNING
            </h1>
          </div>
          <p className="text-[13px] text-[#5F6670] mt-1">
            Deterministic physical sensitivity modelling: evaluate extreme monsoon spikes, dam discharge surges, coastal cyclonic landfall, and slope shear thresholds.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] px-2.5 py-1 rounded bg-white border border-[#D9DDE3] text-[#5F6670] font-mono shadow-sm">
            Operational Sandbox • Non-Destructive
          </span>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Simulation Controls & Sliders */}
        <div className="lg:col-span-7 bg-white border border-[#D9DDE3] rounded-lg p-5 space-y-5 shadow-sm">
          <div className="border-b border-[#D9DDE3] pb-3 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5F6670] font-mono">
              OPERATIONAL SCENARIO MATRIX &amp; STRESS MULTIPLIERS
            </span>
            <span className="text-[11px] text-[#1E40AF] font-bold font-mono">STATE DISASTER DIRECTIVE</span>
          </div>

          {/* Sector Selection (Compact) */}
          <div>
            <label className="text-[10px] text-[#5F6670] uppercase font-bold block mb-1.5 font-mono">
              Target Vulnerable Sector / Basin:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {MAHARASHTRA_SCENARIOS.map((sec) => {
                const isSelected = selectedScenarioId === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setSelectedScenarioId(sec.id);
                      setHasRun(false);
                    }}
                    className={`p-2 rounded border text-left transition-all ${
                      isSelected
                        ? "bg-[#EFF6FF] border-[#1E40AF] text-[#1E40AF] shadow-xs"
                        : "bg-[#F5F6F8] border-[#D9DDE3] text-[#171A1F] hover:bg-white"
                    }`}
                  >
                    <div className="font-bold text-[11px] truncate">{sec.name}</div>
                    <div className="flex items-center justify-between text-[10px] text-[#5F6670] mt-0.5 font-mono">
                      <span>{sec.division}</span>
                      <span className="font-bold text-[#171A1F]">Base: {sec.baselineScore}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Parameter Sliders Strip */}
          <div className="space-y-2.5 pt-1">
            {/* Precipitation Multiplier */}
            <div className="p-2.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-[#171A1F]">24h Rain Multiplier:</span>
                <span className="text-xs font-bold text-[#1E40AF] font-mono px-1.5 py-0.2 rounded bg-white border border-[#D9DDE3]">
                  {rainMult.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min="0.0"
                max="5.0"
                step="0.1"
                value={rainMult}
                onChange={(e) => setRainMult(parseFloat(e.target.value))}
                className="w-full h-1 bg-[#D9DDE3] rounded-lg appearance-none cursor-pointer accent-[#1E40AF]"
              />
              <div className="flex justify-between text-[9px] text-[#5F6670] font-mono">
                <span>0.0× (Deficit)</span>
                <span>1.0× (IMD Baseline)</span>
                <span>5.0× (Cloudburst)</span>
              </div>
            </div>

            {/* Inflow / River Surge Multiplier */}
            <div className="p-2.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-[#171A1F]">Dam Inflow Multiplier:</span>
                <span className="text-xs font-bold text-[#B45309] font-mono px-1.5 py-0.2 rounded bg-white border border-[#D9DDE3]">
                  {inflowSurge.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min="0.5"
                max="4.0"
                step="0.1"
                value={inflowSurge}
                onChange={(e) => setInflowSurge(parseFloat(e.target.value))}
                className="w-full h-1 bg-[#D9DDE3] rounded-lg appearance-none cursor-pointer accent-[#D97706]"
              />
              <div className="flex justify-between text-[9px] text-[#5F6670] font-mono">
                <span>0.5× (Controlled)</span>
                <span>1.0× (Normal Outflow)</span>
                <span>4.0× (Spillway Surge)</span>
              </div>
            </div>

            {/* Geotechnical Slope Saturation */}
            <div className="p-2.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-[#171A1F]">Slope Soil Saturation Delta:</span>
                <span className="text-xs font-bold text-[#DC2626] font-mono px-1.5 py-0.2 rounded bg-white border border-[#D9DDE3]">
                  +{porePressureDelta}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="80"
                step="5"
                value={porePressureDelta}
                onChange={(e) => setPorePressureDelta(parseInt(e.target.value, 10))}
                className="w-full h-1 bg-[#D9DDE3] rounded-lg appearance-none cursor-pointer accent-[#DC2626]"
              />
              <div className="flex justify-between text-[9px] text-[#5F6670] font-mono">
                <span>+0% (In-situ)</span>
                <span>+40% (Critical Shear)</span>
                <span>+80% (Rockfall Trigger)</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleRunSimulation}
              disabled={loading}
              className="flex-1 py-2.5 px-4 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <span className={`material-symbols-outlined text-[16px] ${loading ? "animate-spin" : ""}`}>
                {loading ? "sync" : "play_arrow"}
              </span>
              <span>{loading ? "Evaluating Maharashtra Stress Shift..." : "Run Scenario Stress Test"}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="py-2.5 px-4 rounded bg-[#F5F6F8] hover:bg-[#E5E7EB] text-[#5F6670] border border-[#D9DDE3] text-xs font-bold transition-colors"
            >
              Reset to Baseline
            </button>
          </div>
        </div>

        {/* Right: Stress Test Outcome */}
        <div className="lg:col-span-5 space-y-4">
          {hasRun ? (
            <div className="bg-white border-2 border-[#1E40AF] rounded-lg p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
                <span className="text-[11px] font-bold uppercase text-[#1E40AF] font-mono">
                  STRESS TEST OUTCOME • SEOC DIRECTIVE
                </span>
                <span className="text-[11px] font-mono text-[#5F6670] uppercase">{scenario.name}</span>
              </div>

              {/* Comparison Matrix */}
              <div className="grid grid-cols-3 gap-2 text-center font-mono">
                <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                  <span className="text-[10px] text-[#5F6670] uppercase block">Baseline Score</span>
                  <span className="text-xl font-bold text-[#171A1F] block mt-1">{scenario.baselineScore}</span>
                  <span className="text-[10px] text-[#5F6670] uppercase font-bold">{scenario.baselineLevel}</span>
                </div>

                <div className="p-3 rounded bg-[#EFF6FF] border border-[#BFDBFE]">
                  <span className="text-[10px] text-[#1E40AF] uppercase block">Simulated Score</span>
                  <span className="text-xl font-bold text-[#1E40AF] block mt-1">{simulatedScore}</span>
                  <span className={`text-[10px] font-bold uppercase ${
                    simulatedLevel === "Critical" ? "text-[#DC2626]" : simulatedLevel === "Warning" ? "text-[#D97706]" : "text-[#1E40AF]"
                  }`}>
                    {simulatedLevel}
                  </span>
                </div>

                <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                  <span className="text-[10px] text-[#5F6670] uppercase block">Score Shift</span>
                  <span className={`text-xl font-bold block mt-1 ${calculatedDelta > 0 ? "text-[#DC2626]" : "text-[#16A34A]"}`}>
                    +{calculatedDelta}
                  </span>
                  <span className="text-[10px] text-[#5F6670]">points</span>
                </div>
              </div>

              {/* Impact Breakdown */}
              <div className="p-3.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-2 text-xs">
                <div className="font-bold text-[#171A1F] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-[#1E40AF]">warning</span>
                  <span>Operational Vulnerability Assessment:</span>
                </div>
                <p className="text-[12px] text-[#5F6670] leading-relaxed">
                  Under a {rainMult.toFixed(1)}&times; precipitation and {inflowSurge.toFixed(1)}&times; discharge event, 
                  catchment saturation in {scenario.primaryDistricts.join(", ")} elevates {scenario.name} into <strong className="text-[#171A1F]">{simulatedLevel} posture</strong>.
                </p>
              </div>

              {/* Action Directives */}
              <div className="space-y-2 pt-1 border-t border-[#D9DDE3]">
                <div className="p-2.5 rounded bg-[#FEF2F2] border border-[#FEE2E2] flex justify-between items-center text-[11px]">
                  <span className="text-[#991B1B] font-semibold">Corridor Advisory:</span>
                  <span className="font-bold text-[#DC2626] font-mono">
                    {simulatedScore >= 75 ? "PRECAUTIONARY HEAVY VEHICLE BAN" : "CAUTION ADVISED"}
                  </span>
                </div>
                <div className="p-2.5 rounded bg-[#EFF6FF] border border-[#DBEAFE] flex justify-between items-center text-[11px]">
                  <span className="text-[#1E40AF] font-semibold">Force Mobilization:</span>
                  <span className="font-bold text-[#1E40AF] font-mono">5th Bn NDRF Pune &amp; SDRF Standby</span>
                </div>
                <div className="p-2.5 rounded bg-[#F0FDF4] border border-[#DCFCE7] flex justify-between items-center text-[11px]">
                  <span className="text-[#166534] font-semibold">Evacuation Shelter Trigger:</span>
                  <span className="font-bold text-[#16A34A] font-mono">Zone B Shelters on 4-Hour Standby</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#D9DDE3] rounded-lg p-8 text-center space-y-3 shadow-sm">
              <span className="material-symbols-outlined text-[42px] text-[#CBD0D8]">science</span>
              <h3 className="text-sm font-bold text-[#171A1F]">Maharashtra Sandbox Ready</h3>
              <p className="text-[12px] text-[#5F6670] leading-relaxed max-w-xs mx-auto">
                Adjust the environmental stress multipliers on the left and click &quot;Run Scenario Stress Test&quot; to compute deterministic state hazard shifts.
              </p>
            </div>
          )}

          {/* Operational Methodology Notice */}
          <div className="p-3 rounded bg-white border border-[#D9DDE3] text-[11px] text-[#5F6670] leading-relaxed shadow-sm">
            <strong className="text-[#171A1F]">Methodology Notice:</strong> Stress tests are evaluated using deterministic physical response matrices. Simulations are computed locally in-memory and do not alter the authoritative live Maharashtra SEOC records.
          </div>
        </div>
      </div>
    </div>
  );
};
