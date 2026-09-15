"use client";

import React, { useState } from "react";
import { useDashboard, PilotLocationKey, PILOT_LOCATIONS } from "./DashboardContext";
import { simulateWhatIfScenario, WhatIfScenarioResponse } from "../../lib/api";
import {
  X,
  Sliders,
  RefreshCw,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  MapPin,
  CheckCircle2,
} from "lucide-react";

export const ScenarioAnalysis: React.FC = () => {
  const { whatIfOpen, setWhatIfOpen, selectedLocation, setSelectedLocation } = useDashboard();

  const [simLocation, setSimLocation] = useState<PilotLocationKey>(selectedLocation);
  const [rainMult, setRainMult] = useState<number>(1.5);
  const [groundMult, setGroundMult] = useState<number>(2.0);
  const [slopeDelta, setSlopeDelta] = useState<number>(3.0);
  const [scenarioResult, setScenarioResult] = useState<WhatIfScenarioResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  if (!whatIfOpen) return null;

  const handleRunSimulation = async () => {
    setLoading(true);
    try {
      const result = await simulateWhatIfScenario({
        location: simLocation,
        rainfall_multiplier: rainMult,
        ground_movement_multiplier: groundMult,
        slope_delta_deg: slopeDelta,
      });
      setScenarioResult(result);
    } catch (e) {
      console.error("What-if simulation error:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setRainMult(1.0);
    setGroundMult(1.0);
    setSlopeDelta(0.0);
    setScenarioResult(null);
  };

  const getSeverityBadgeClass = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-rose-950/60 text-rose-300 border-rose-700/60";
      case "HIGH":
        return "bg-amber-950/60 text-amber-300 border-amber-700/60";
      case "MODERATE":
        return "bg-yellow-950/50 text-yellow-300 border-yellow-700/50";
      case "LOW":
      default:
        return "bg-emerald-950/50 text-emerald-300 border-emerald-700/50";
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 76) return "text-rose-400";
    if (score >= 51) return "text-amber-600";
    if (score >= 21) return "text-yellow-600";
    return "text-green-600";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="w-full max-w-2xl bg-white border border-gray-200 rounded-2xl shadow-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-gray-200 bg-gray-50/90 flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-indigo-950 text-indigo-400 border border-indigo-800">
                <Sliders className="w-4 h-4" />
              </span>
              <h2 className="text-base font-bold text-gray-900">
                Scenario Analysis — Counterfactual What-If Lab
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-indigo-950 text-indigo-300 border border-indigo-700">
                COUNTERFACTUAL / SCENARIO
              </span>
              <span className="text-[11px] text-gray-500">
                Simulated conditions do NOT alter live risk state or database records
              </span>
            </div>
          </div>

          <button
            id="btn-close-whatif"
            onClick={() => setWhatIfOpen(false)}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-gray-600 text-xs font-mono">
          {/* Target Location Selection */}
          <div className="space-y-2">
            <span className="text-gray-500 font-bold uppercase text-[11px]">Select Target Location:</span>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(PILOT_LOCATIONS) as PilotLocationKey[]).map((locKey) => {
                const isSelected = simLocation === locKey;
                return (
                  <button
                    key={locKey}
                    onClick={() => {
                      setSimLocation(locKey);
                      setScenarioResult(null);
                    }}
                    className={`py-2 px-3 rounded-lg border text-xs font-semibold capitalize flex items-center justify-center gap-1.5 transition-all ${
                      isSelected
                        ? "bg-indigo-950/80 border-indigo-500 text-indigo-200"
                        : "bg-gray-50 border-gray-200 text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{locKey}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Sliders */}
          <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-200/90">
            {/* Rainfall Multiplier Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-600">Rainfall Multiplier</span>
                <span className="text-accent font-bold">{rainMult.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="5.0"
                step="0.1"
                value={rainMult}
                onChange={(e) => setRainMult(parseFloat(e.target.value))}
                className="w-full accent-cyan-500 h-1.5 bg-gray-100 rounded cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-400">
                <span>0.0× (Drought)</span>
                <span>1.0× (Observed Baseline)</span>
                <span>5.0× (Cloudburst)</span>
              </div>
            </div>

            {/* Ground Displacement Multiplier Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-600">Ground Kinematics Multiplier</span>
                <span className="text-amber-600 font-bold">{groundMult.toFixed(1)}×</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="5.0"
                step="0.1"
                value={groundMult}
                onChange={(e) => setGroundMult(parseFloat(e.target.value))}
                className="w-full accent-amber-500 h-1.5 bg-gray-100 rounded cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-400">
                <span>0.0× (Stable)</span>
                <span>1.0× (Observed Kinematics)</span>
                <span>5.0× (Active Creep)</span>
              </div>
            </div>

            {/* Slope Angle Delta Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-600">Slope Angle Delta</span>
                <span className="text-rose-400 font-bold">
                  {slopeDelta > 0 ? `+${slopeDelta.toFixed(1)}°` : `${slopeDelta.toFixed(1)}°`}
                </span>
              </div>
              <input
                type="range"
                min="-10.0"
                max="10.0"
                step="0.5"
                value={slopeDelta}
                onChange={(e) => setSlopeDelta(parseFloat(e.target.value))}
                className="w-full accent-rose-500 h-1.5 bg-gray-100 rounded cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-400">
                <span>-10.0° (Cut-slope regraded)</span>
                <span>0.0° (Current DEM)</span>
                <span>+10.0° (Steepened excavation)</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handleRunSimulation}
                disabled={loading}
                className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 text-white rounded-lg font-bold flex items-center justify-center gap-2 transition-colors shadow-md shadow-indigo-950"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Evaluating Scenario...</span>
                  </>
                ) : (
                  <>
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Run What-If Simulation</span>
                  </>
                )}
              </button>

              <button
                onClick={handleReset}
                className="py-2.5 px-4 bg-gray-100 hover:bg-gray-100 text-gray-600 rounded-lg transition-colors"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Simulation Output Card */}
          {scenarioResult && (
            <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-500/40 space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between border-b border-indigo-900/60 pb-2">
                <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-indigo-900 text-indigo-200 border border-indigo-600">
                  {scenarioResult.label}
                </span>
                <span className="text-gray-500 capitalize">Location: {scenarioResult.location}</span>
              </div>

              {/* Comparison Dial */}
              <div className="grid grid-cols-2 gap-3 bg-gray-50/80 p-3 rounded-lg border border-gray-200">
                <div>
                  <div className="text-[10px] text-gray-500">Baseline Assessment</div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-2xl font-bold text-gray-600">{scenarioResult.baseline_score}</span>
                    <span className="text-gray-400 text-xs">/ 100</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border inline-block mt-1 ${getSeverityBadgeClass(
                      scenarioResult.baseline_level
                    )}`}
                  >
                    {scenarioResult.baseline_level}
                  </span>
                </div>

                <div>
                  <div className="text-[10px] text-indigo-300 font-bold">Simulated Shift</div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className={`text-2xl font-bold ${getScoreColor(scenarioResult.scenario_score)}`}>
                      {scenarioResult.scenario_score}
                    </span>
                    <span className="text-gray-400 text-xs">/ 100</span>
                    <span
                      className={`text-xs font-bold ml-1.5 ${
                        scenarioResult.delta_score >= 0 ? "text-rose-400" : "text-green-600"
                      }`}
                    >
                      ({scenarioResult.delta_score >= 0 ? `+${scenarioResult.delta_score}` : scenarioResult.delta_score})
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border inline-block mt-1 ${getSeverityBadgeClass(
                      scenarioResult.scenario_level
                    )}`}
                  >
                    {scenarioResult.scenario_level}
                  </span>
                </div>
              </div>

              {/* Mutated Factors */}
              <div className="space-y-1">
                <span className="text-gray-500 uppercase text-[10px]">Applied Scenario Multipliers:</span>
                <div className="flex flex-wrap gap-1.5">
                  {scenarioResult.changed_factors.map((f, i) => (
                    <span key={i} className="px-2 py-0.5 bg-white text-gray-600 text-[10px] rounded border border-gray-300">
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              {/* Scenario Explanation */}
              <p className="text-[11px] text-gray-600 leading-relaxed bg-gray-50 p-3 rounded border border-gray-200">
                {scenarioResult.scenario_explanation}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-xs font-mono text-gray-500">
          <span>Non-destructive sandbox mode</span>
          <button
            onClick={() => setWhatIfOpen(false)}
            className="px-4 py-1.5 rounded bg-gray-100 hover:bg-gray-100 text-gray-700 transition-colors"
          >
            Close Lab
          </button>
        </div>
      </div>
    </div>
  );
};
