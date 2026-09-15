"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  fetchLatestRiskSummary,
  fetchLocationRiskExplanation,
  simulateWhatIfScenario,
  RiskAssessmentRecord,
  RiskExplanationRecord,
  WhatIfScenarioResponse,
} from "../lib/api";
import {
  ShieldAlert,
  Sliders,
  TrendingUp,
  Activity,
  AlertTriangle,
  RefreshCw,
  MapPin,
  Flame,
  Info,
  Layers,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface PilotLocationMeta {
  key: string;
  name: string;
  state: string;
  district: string;
  lat: number;
  lon: number;
}

const PILOT_LOCATIONS: PilotLocationMeta[] = [
  { key: "guwahati", name: "Guwahati", state: "Assam", district: "Kamrup Metropolitan", lat: 26.1445, lon: 91.7362 },
  { key: "shillong", name: "Shillong", state: "Meghalaya", district: "East Khasi Hills", lat: 25.5788, lon: 91.8933 },
  { key: "tawang", name: "Tawang", state: "Arunachal Pradesh", district: "Tawang", lat: 27.5861, lon: 91.8694 },
];

export const RiskIntelligencePanel: React.FC = () => {
  const [selectedKey, setSelectedKey] = useState<string>("shillong");
  const [riskMap, setRiskMap] = useState<Record<string, RiskAssessmentRecord>>({});
  const [explanation, setExplanation] = useState<RiskExplanationRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState<boolean>(false);

  // What-If Scenario State
  const [rainMult, setRainMult] = useState<number>(1.5);
  const [groundMult, setGroundMult] = useState<number>(2.0);
  const [slopeDelta, setSlopeDelta] = useState<number>(3.0);
  const [scenarioResult, setScenarioResult] = useState<WhatIfScenarioResponse | null>(null);
  const [scenarioLoading, setScenarioLoading] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await fetchLatestRiskSummary();
    if (res && res.locations) {
      const map: Record<string, RiskAssessmentRecord> = {};
      res.locations.forEach((loc) => {
        map[loc.location.toLowerCase()] = loc;
      });
      setRiskMap(map);
    }

    const exp = await fetchLocationRiskExplanation(selectedKey);
    if (exp) {
      setExplanation(exp);
    }
    setLoading(false);
  }, [selectedKey]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 20000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Handle Location Switch
  const handleSelectLocation = async (key: string) => {
    setSelectedKey(key);
    setScenarioResult(null);
    const exp = await fetchLocationRiskExplanation(key);
    if (exp) {
      setExplanation(exp);
    }
  };

  // Run What-If Simulation
  const handleRunWhatIf = async () => {
    setScenarioLoading(true);
    const result = await simulateWhatIfScenario({
      location: selectedKey,
      rainfall_multiplier: rainMult,
      ground_movement_multiplier: groundMult,
      slope_delta_deg: slopeDelta,
    });
    setScenarioResult(result);
    setScenarioLoading(false);
  };

  const handleResetWhatIf = () => {
    setRainMult(1.0);
    setGroundMult(1.0);
    setSlopeDelta(0.0);
    setScenarioResult(null);
  };

  const currentRecord = riskMap[selectedKey];

  const getSeverityBadgeClass = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-rose-500/20 text-rose-300 border-rose-500/50 shadow-rose-950/40 shadow-sm";
      case "HIGH":
        return "bg-amber-50 text-amber-300 border-amber-500/50 shadow-amber-950/40 shadow-sm";
      case "MODERATE":
        return "bg-yellow-500/20 text-yellow-300 border-yellow-500/50";
      case "LOW":
      default:
        return "bg-green-50 text-emerald-300 border-emerald-500/50";
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 76) return "text-rose-400";
    if (score >= 51) return "text-amber-600";
    if (score >= 21) return "text-yellow-600";
    return "text-green-600";
  };

  return (
    <section className="bg-surface border border-surface-border rounded-xl p-6 shadow-md space-y-6">
      {/* Header & Meta Badges */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border/80 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold tracking-tight text-gray-900">
              Phase 4.2: Risk Intelligence Foundation
            </h2>
          </div>
          <p className="text-xs text-gray-500">
            Deterministic, explainable multi-source landslide hazard index & counterfactual what-if simulation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 text-xs font-mono font-semibold rounded bg-cyan-950/80 text-accent border border-cyan-800">
            DETERMINISTIC / NO LLM IN LOOP
          </span>
          <span className="px-2.5 py-1 text-xs font-mono rounded bg-gray-100 text-gray-600 border border-gray-300">
            v4.2.0-prototype
          </span>
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg bg-surface-border/60 hover:bg-surface-border text-gray-700 transition-colors"
            title="Refresh latest assessments"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-accent" : ""}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Pilot Location Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {PILOT_LOCATIONS.map((loc) => {
          const rec = riskMap[loc.key];
          const isSelected = selectedKey === loc.key;
          return (
            <button
              key={loc.key}
              onClick={() => handleSelectLocation(loc.key)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all ${
                isSelected
                  ? "bg-gray-100/90 border-cyan-500/80 text-cyan-200 shadow-md shadow-cyan-950/30"
                  : "bg-surface-border/30 border-surface-border/60 text-gray-500 hover:text-gray-700 hover:bg-surface-border/50"
              }`}
            >
              <MapPin className={`w-4 h-4 ${isSelected ? "text-accent" : "text-gray-400"}`} />
              <div className="text-left">
                <div className="font-semibold text-xs leading-none">{loc.name}</div>
                <div className="text-[10px] text-gray-500 font-mono mt-0.5">{loc.state}</div>
              </div>
              {rec && (
                <span
                  className={`ml-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${getSeverityBadgeClass(
                    rec.risk_level
                  )}`}
                >
                  {rec.risk_score}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Grid: Left = Live Assessment & Factors, Right = What-If Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Risk Score & Drivers (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Top Card: Score Dial & Primary State */}
          <div className="bg-white/70 border border-gray-200 rounded-xl p-5 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-gray-400 text-gray-500">
                  Current Landslide Hazard Assessment
                </span>
                <div className="flex items-baseline gap-3">
                  <div className={`text-4xl font-extrabold font-mono tracking-tight ${getScoreColor(currentRecord?.risk_score ?? 0)}`}>
                    {currentRecord ? currentRecord.risk_score : "--"}
                  </div>
                  <span className="text-gray-400 font-mono text-sm">/ 100</span>
                  {currentRecord && (
                    <span
                      className={`text-xs font-mono font-bold px-3 py-1 rounded-full border ${getSeverityBadgeClass(
                        currentRecord.risk_level
                      )}`}
                    >
                      {currentRecord.risk_level}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 pt-1 text-xs text-gray-500">
                  <TrendingUp className="w-3.5 h-3.5 text-accent" />
                  <span>Trend:</span>
                  <span className="font-mono text-gray-600 font-semibold">{currentRecord?.trend ?? "STABLE"}</span>
                </div>
              </div>

              {/* Data Quality & Completeness Widget */}
              <div className="sm:text-right space-y-1 sm:border-l sm:border-gray-200 sm:pl-5">
                <div className="text-[11px] font-mono text-gray-500">Data Completeness</div>
                <div className="flex items-center sm:justify-end gap-2">
                  <div className="w-24 bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-cyan-500 h-2 rounded-full"
                      style={{ width: `${currentRecord?.data_quality.completeness_pct ?? 0}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono font-bold text-accent">
                    {currentRecord?.data_quality.completeness_pct ?? 0}%
                  </span>
                </div>
                <div className="text-[10px] text-gray-500">
                  Status:{" "}
                  <span className="font-mono text-green-600 font-semibold">
                    {currentRecord?.data_quality.overall_status ?? "HIGH"}
                  </span>
                </div>
              </div>
            </div>

            {/* Missing Data & Non-Fabrication Notice */}
            <div className="mt-4 pt-3 border-t border-gray-200 text-[11px] text-gray-500 flex items-start gap-2">
              <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <div>
                <span>Soil Wetness Index is outside official MOSDAC coverage (5°N–24°N). Per strict provenance, </span>
                <span className="font-semibold text-gray-600">values are NOT fabricated and NOT converted to zero.</span>
                <span> Active channels (terrain, rainfall, ground) are normalized dynamically.</span>
              </div>
            </div>
          </div>

          {/* Top 3 Contributing Factors */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold font-medium text-gray-400 text-gray-500 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-accent" />
                <span>Primary Contributing Hazard Drivers (Attribution)</span>
              </h3>
              <span className="text-[10px] font-mono text-gray-400">Ranked by score impact</span>
            </div>

            <div className="space-y-2.5">
              {currentRecord?.top_contributing_factors.map((factor, idx) => (
                <div
                  key={idx}
                  className="bg-white/50 border border-gray-200 rounded-lg p-3 hover:border-gray-300 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-500 text-xs font-mono font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-gray-700">{factor.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${getSeverityBadgeClass(factor.severity)}`}>
                        {factor.severity}
                      </span>
                      <span className="text-xs font-mono font-bold text-gray-600">
                        +{factor.score_contribution.toFixed(1)} pts
                      </span>
                      <span className="text-[10px] font-mono text-gray-400">
                        ({factor.weight_pct.toFixed(1)}%)
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] font-mono text-gray-500 pl-7">{factor.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Transparent Explanation Narrative */}
          {explanation && (
            <div className="bg-white/40 border border-gray-200 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                <Flame className="w-3.5 h-3.5 text-amber-600" />
                <span>Operational Narrative & Physical Recommendation</span>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">{explanation.summary}</p>
              <div className="p-2.5 bg-amber-950/20 border border-amber-900/40 rounded text-xs text-amber-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Action: </span>
                  {explanation.operational_recommendation}
                </div>
              </div>
              <p className="text-[10px] text-gray-400 font-mono italic pt-1">{explanation.disclaimer}</p>
            </div>
          )}
        </div>

        {/* Right Column: Counterfactual What-If Scenario Lab (5 cols) */}
        <div className="lg:col-span-5 bg-gradient-to-b from-slate-900/80 to-slate-900/40 border border-indigo-950/60 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-gray-200 pb-3">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Sliders className="w-4 h-4" />
              </span>
              <h3 className="text-sm font-bold text-gray-900">Counterfactual What-If Lab</h3>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
              SIMULATOR
            </span>
          </div>

          <p className="text-xs text-gray-500">
            Simulate hypothetical extreme weather or terrain adjustments without modifying live telemetry or official baselines.
          </p>

          {/* Interactive Controls */}
          <div className="space-y-4">
            {/* Rainfall Multiplier Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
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
                className="w-full accent-cyan-500 h-1.5 bg-gray-100 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-400 font-mono">
                <span>0.0× (Drought)</span>
                <span>1.0× (Observed)</span>
                <span>5.0× (Cloudburst)</span>
              </div>
            </div>

            {/* Ground Displacement Multiplier Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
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
                className="w-full accent-amber-500 h-1.5 bg-gray-100 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-400 font-mono">
                <span>0.0× (Stable)</span>
                <span>1.0× (Observed)</span>
                <span>5.0× (Active Creep)</span>
              </div>
            </div>

            {/* Slope Delta Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-gray-600">Slope Angle Delta</span>
                <span className="text-rose-400 font-bold">{slopeDelta > 0 ? `+${slopeDelta.toFixed(1)}°` : `${slopeDelta.toFixed(1)}°`}</span>
              </div>
              <input
                type="range"
                min="-10.0"
                max="10.0"
                step="0.5"
                value={slopeDelta}
                onChange={(e) => setSlopeDelta(parseFloat(e.target.value))}
                className="w-full accent-rose-500 h-1.5 bg-gray-100 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-400 font-mono">
                <span>-10.0° (Regraded)</span>
                <span>0.0° (Actual)</span>
                <span>+10.0° (Steepened)</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={handleRunWhatIf}
                disabled={scenarioLoading}
                className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white rounded-lg text-xs font-semibold tracking-wide transition-colors flex items-center justify-center gap-2 shadow-md shadow-indigo-950"
              >
                {scenarioLoading ? (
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
                onClick={handleResetWhatIf}
                className="py-2 px-3 bg-gray-100 hover:bg-gray-100 text-gray-600 rounded-lg text-xs font-mono transition-colors"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Scenario Result Card */}
          {scenarioResult && (
            <div className="bg-indigo-950/30 border border-indigo-500/40 rounded-xl p-4 space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-indigo-900/80 text-indigo-200 border border-indigo-600">
                  {scenarioResult.label}
                </span>
                <span className="text-xs font-mono text-gray-500 capitalize">{scenarioResult.location}</span>
              </div>

              {/* Comparison Dial */}
              <div className="grid grid-cols-2 gap-3 bg-white/60 p-3 rounded-lg border border-gray-200">
                <div>
                  <div className="text-[10px] font-mono text-gray-500">Baseline Assessment</div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="text-xl font-mono font-bold text-gray-600">{scenarioResult.baseline_score}</span>
                    <span className="text-xs text-gray-400">/ 100</span>
                  </div>
                  <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border inline-block mt-1 ${getSeverityBadgeClass(scenarioResult.baseline_level)}`}>
                    {scenarioResult.baseline_level}
                  </span>
                </div>

                <div>
                  <div className="text-[10px] font-mono text-indigo-300 font-semibold">Simulated Shift</div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className={`text-xl font-mono font-bold ${getScoreColor(scenarioResult.scenario_score)}`}>
                      {scenarioResult.scenario_score}
                    </span>
                    <span className="text-xs text-gray-400">/ 100</span>
                    <span className={`text-xs font-mono font-bold ml-1 ${scenarioResult.delta_score >= 0 ? "text-rose-400" : "text-green-600"}`}>
                      ({scenarioResult.delta_score >= 0 ? `+${scenarioResult.delta_score}` : scenarioResult.delta_score})
                    </span>
                  </div>
                  <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border inline-block mt-1 ${getSeverityBadgeClass(scenarioResult.scenario_level)}`}>
                    {scenarioResult.scenario_level}
                  </span>
                </div>
              </div>

              {/* Mutated Factors List */}
              <div className="space-y-1 text-xs">
                <span className="text-[10px] font-medium text-gray-500">Simulated Parameters:</span>
                <div className="flex flex-wrap gap-1.5">
                  {scenarioResult.changed_factors.map((f, i) => (
                    <span key={i} className="px-2 py-0.5 bg-gray-100 text-gray-600 font-mono text-[10px] rounded border border-gray-300">
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              {/* Scenario Explanation */}
              <p className="text-[11px] text-gray-600 leading-relaxed bg-white/40 p-2.5 rounded border border-gray-200">
                {scenarioResult.scenario_explanation}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Technical Provenance & Mathematical Breakdown Accordion */}
      <div className="border border-surface-border rounded-xl bg-white/30 overflow-hidden">
        <button
          onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
          className="w-full flex items-center justify-between p-4 text-xs font-medium text-gray-600 hover:bg-surface-border/30 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-accent" />
            <span>Mathematical Formulation, Provenance & Fused Feature Breakdown</span>
          </div>
          {showTechnicalDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showTechnicalDetails && currentRecord && (
          <div className="p-4 border-t border-surface-border/60 space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 space-y-1 font-mono text-[11px]">
                <div className="text-accent font-bold">Mathematical Formulation:</div>
                <div className="text-gray-600 leading-relaxed">
                  risk_score = (0.30×S_terrain + 0.25×A_rain + 0.20×I_soil + 0.15×A_ground + 0.10×C_sat) / active_weights
                </div>
                <div className="text-gray-400 text-[10px] pt-1">
                  Active weights for {selectedKey}: 0.70 (Terrain 0.30 + Rain 0.25 + Ground 0.15).
                </div>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 space-y-1 font-mono text-[11px]">
                <div className="text-accent font-bold">Severity Scale:</div>
                <div className="text-gray-600">LOW: 0–20 | MODERATE: 21–50</div>
                <div className="text-gray-600">HIGH: 51–75 | CRITICAL: 76–100</div>
                <div className="text-gray-400 text-[10px] pt-1">Thresholds aligned with NDMA & GSI landslide early warning criteria.</div>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 space-y-1 font-mono text-[11px]">
                <div className="text-accent font-bold">Data Provenance Summary:</div>
                <div className="text-gray-600">Terrain: {currentRecord.provenance.terrain}</div>
                <div className="text-gray-600">Rainfall: {currentRecord.provenance.rainfall}</div>
                <div className="text-gray-600">Ground: {currentRecord.provenance.ground}</div>
                <div className="text-gray-600">Soil: {currentRecord.provenance.soil}</div>
              </div>
            </div>

            {/* Raw Fused Features JSON */}
            <div className="space-y-1">
              <span className="text-[10px] font-mono text-gray-400 uppercase">Fused Features JSON Payload:</span>
              <pre className="p-3 bg-gray-50 text-accent rounded-lg border border-gray-200 font-mono text-[11px] overflow-x-auto max-h-64">
                {JSON.stringify(currentRecord.fused_features, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
