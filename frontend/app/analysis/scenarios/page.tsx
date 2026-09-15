"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sliders,
  RefreshCw,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  MapPin,
  CheckCircle2,
  ArrowLeft,
  ShieldAlert,
} from "lucide-react";
import {
  useDashboard,
  PilotLocationKey,
  PILOT_LOCATIONS,
} from "../../../components/dashboard/DashboardContext";
import { simulateWhatIfScenario, WhatIfScenarioResponse } from "../../../lib/api";

export default function ScenariosPage() {
  const { selectedLocation } = useDashboard();

  const [simLocation, setSimLocation] = useState<PilotLocationKey>(selectedLocation);
  const [rainMult, setRainMult] = useState<number>(1.5);
  const [groundMult, setGroundMult] = useState<number>(2.0);
  const [slopeDelta, setSlopeDelta] = useState<number>(3.0);
  const [scenarioResult, setScenarioResult] = useState<WhatIfScenarioResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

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
        return "bg-red-500/20 text-red-600 border-red-500/40 font-bold";
      case "HIGH":
        return "bg-amber-500/20 text-amber-600 border-amber-500/30 font-semibold";
      case "MODERATE":
        return "bg-yellow-500/15 text-yellow-400 border-yellow-500/20";
      case "LOW":
      default:
        return "bg-green-500/15 text-green-600 border-emerald-500/20";
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-8">
      {/* Breadcrumb Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/analysis"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Risk Analysis</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded bg-amber-500/10 text-amber-600 font-mono text-xs border border-amber-500/30 font-bold font-medium text-gray-400">
            COUNTERFACTUAL SCENARIO
          </span>
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-white border border-gray-200 rounded p-4 sm:p-6 space-y-6">
        {/* Lab Header */}
        <div className="border-b border-gray-200 pb-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-accent" />
            <h1 className="text-lg font-bold font-mono text-gray-900 uppercase tracking-tight">
              Scenario Analysis — Counterfactual What-If Lab
            </h1>
          </div>
          <p className="text-xs text-gray-500 mt-1 font-mono">
            Simulate hypothetical geotechnical stress shifts and climate extremes. Non-destructive sandbox mode.
          </p>
        </div>

        {/* 1. Target Location Selection */}
        <div>
          <label className="text-xs font-mono text-gray-500 font-medium text-gray-400 block mb-2 font-semibold">
            Select Target Pilot Station:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(["guwahati", "shillong", "tawang"] as PilotLocationKey[]).map((key) => {
              const loc = PILOT_LOCATIONS[key];
              const isSelected = simLocation === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSimLocation(key);
                    setScenarioResult(null);
                  }}
                  className={`p-3 rounded border text-left font-mono transition-all ${
                    isSelected
                      ? "bg-gray-100 border-cyan-500 text-gray-900 shadow-sm"
                      : "bg-gray-50/60 border-gray-200 text-gray-500 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase text-xs">{loc.name}</span>
                    <span className="text-[10px] text-gray-500">{loc.sensor_id}</span>
                  </div>
                  <span className="text-[11px] text-gray-500 block mt-0.5">
                    {loc.district}, {loc.state}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Slider Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Rainfall Multiplier Slider */}
          <div className="p-4 bg-gray-50/70 border border-gray-200 rounded space-y-3 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-700">Rainfall Multiplier</span>
              <span className="text-sm font-bold text-accent px-2 py-0.5 rounded bg-white border border-gray-200">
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
              className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
            <div className="flex justify-between text-[10px] text-gray-500">
              <span>0.0× (Drought)</span>
              <span>1.0× (Baseline)</span>
              <span>5.0× (Cloudburst)</span>
            </div>
          </div>

          {/* Ground Movement Multiplier Slider */}
          <div className="p-4 bg-gray-50/70 border border-gray-200 rounded space-y-3 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-700">Ground Kinematics Multiplier</span>
              <span className="text-sm font-bold text-amber-600 px-2 py-0.5 rounded bg-white border border-gray-200">
                {groundMult.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="5.0"
              step="0.1"
              value={groundMult}
              onChange={(e) => setGroundMult(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <div className="flex justify-between text-[10px] text-gray-500">
              <span>0.0× (Stable)</span>
              <span>1.0× (Baseline)</span>
              <span>5.0× (Shear Creep)</span>
            </div>
          </div>

          {/* Slope Angle Delta Slider */}
          <div className="p-4 bg-gray-50/70 border border-gray-200 rounded space-y-3 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-700">Slope Angle Delta</span>
              <span
                className={`text-sm font-bold px-2 py-0.5 rounded bg-white border border-gray-200 ${
                  slopeDelta > 0 ? "text-rose-400" : slopeDelta < 0 ? "text-green-600" : "text-gray-600"
                }`}
              >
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
              className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-rose-500"
            />
            <div className="flex justify-between text-[10px] text-gray-500">
              <span>-10° (Regraded)</span>
              <span>0° (CartoDEM)</span>
              <span>+10° (Excavated)</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            id="btn-run-what-if"
            onClick={handleRunSimulation}
            disabled={loading}
            className="flex-1 py-2.5 px-4 rounded bg-cyan-600 hover:bg-cyan-500 text-gray-900 font-mono text-xs font-bold transition-all shadow flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Evaluating Scenario Physics...</span>
              </>
            ) : (
              <>
                <Sliders className="w-4 h-4" />
                <span>Run What-If Simulation</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="py-2.5 px-4 rounded bg-gray-100 hover:bg-gray-100 text-gray-600 font-mono text-xs transition-colors border border-gray-300"
          >
            Reset
          </button>
        </div>

        {/* Simulation Output Card */}
        {scenarioResult && (
          <div className="p-4 bg-gray-50 rounded border border-cyan-500/50 space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded uppercase font-bold bg-cyan-500/20 text-accent border border-cyan-500/40">
                  {scenarioResult.label || "COUNTERFACTUAL / SCENARIO"}
                </span>
                <span className="text-xs font-mono text-gray-500">
                  Target: <strong className="text-gray-700 uppercase">{scenarioResult.location}</strong>
                </span>
              </div>
              <span className="text-xs font-mono text-accent">Evaluated deterministically</span>
            </div>

            {/* Score Comparison Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
              <div className="p-3 bg-white rounded border border-gray-200">
                <span className="text-[10px] text-gray-500 uppercase block">Observed Baseline</span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-gray-700">{scenarioResult.baseline_score}</span>
                  <span className="text-xs text-gray-400">/ 100</span>
                </div>
                <span className={`inline-block mt-1 px-1.5 py-0.2 rounded text-[10px] uppercase border ${getSeverityBadgeClass(scenarioResult.baseline_level)}`}>
                  {scenarioResult.baseline_level}
                </span>
              </div>

              <div className="p-3 bg-white rounded border border-cyan-500/30">
                <span className="text-[10px] text-accent uppercase block">Simulated Score</span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-bold text-accent">{scenarioResult.scenario_score}</span>
                  <span className="text-xs text-gray-400">/ 100</span>
                </div>
                <span className={`inline-block mt-1 px-1.5 py-0.2 rounded text-[10px] uppercase border ${getSeverityBadgeClass(scenarioResult.scenario_level)}`}>
                  {scenarioResult.scenario_level}
                </span>
              </div>

              <div className="p-3 bg-white rounded border border-gray-200">
                <span className="text-[10px] text-gray-500 uppercase block">Hazard Shift (Delta)</span>
                <div className="text-2xl font-bold mt-1">
                  <span className={scenarioResult.delta_score > 0 ? "text-rose-400" : scenarioResult.delta_score < 0 ? "text-green-600" : "text-gray-500"}>
                    {scenarioResult.delta_score > 0 ? `+${scenarioResult.delta_score}` : scenarioResult.delta_score}
                  </span>
                  <span className="text-xs text-gray-400 ml-1">pts</span>
                </div>
                <span className="text-[10px] text-gray-500 block mt-1">
                  {scenarioResult.delta_score > 0 ? "Elevated hazard risk" : "Reduced hazard risk"}
                </span>
              </div>
            </div>

            {/* Narrative Explanation */}
            <div className="p-3 bg-white/60 rounded border border-gray-200 text-xs font-mono text-gray-600 leading-relaxed">
              {scenarioResult.scenario_explanation}
            </div>
          </div>
        )}

        {/* Strict Regulatory / Operational Disclaimer */}
        <div className="p-3 bg-gray-50/40 rounded border border-gray-200/80 text-[11px] font-mono text-gray-500 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            <strong>OPERATIONAL NOTICE:</strong> What-If scenarios represent theoretical sensitivity experiments. Results are strictly non-binding, temporary in-memory calculations, and must never be recorded as official warning declarations or validated predictions.
          </p>
        </div>
      </div>
    </div>
  );
}
