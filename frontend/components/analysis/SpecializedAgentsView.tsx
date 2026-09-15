"use client";

import React, { useState, useEffect } from "react";
import {
  CloudRain,
  Layers,
  Mountain,
  Satellite,
  History,
  Radio,
  Cpu,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ChevronRight,
  X,
  FileText,
  ShieldAlert,
  Info,
  ExternalLink,
  Workflow,
} from "lucide-react";

interface AgentObservation {
  metric: string;
  value: any;
  unit?: string;
  interpretation?: string;
}

interface AgentSignal {
  factor: string;
  weight: number;
  severity: string;
  confidence: number;
  notes: string;
}

interface AgentEvidence {
  agent_name: string;
  channel: string;
  timestamp: string;
  confidence_score: number;
  source_status: "AUTHENTIC" | "RECONSTRUCTED" | "SIMULATED" | "UNAVAILABLE";
  source_name: string;
  primary_finding: string;
  observations: AgentObservation[];
  signals: AgentSignal[];
  limitations: string[];
}

interface SuperAgentAnalysis {
  summary: string;
  dominant_signals: string[];
  supporting_signals: string[];
  conflicting_signals: string[];
  missing_evidence: string[];
  data_quality_summary: string;
  risk_interpretation: string;
  recommended_actions: string[];
  limitations: string[];
  provenance: Array<{ channel: string; source: string; status: string }>;
  evidence_coverage_pct: number;
  channel_strengths: Record<string, string>;
  deterministic_risk_preserved: boolean;
  llm_used: boolean;
}

interface CombinedAgentResponse {
  location: string;
  timestamp: string;
  risk_engine: {
    risk_score: number;
    risk_level: string;
    trend: string;
    model_version: string;
    top_contributing_factors: Array<{
      name: string;
      score_contribution: number;
      weight_pct: number;
      severity: string;
      description: string;
    }>;
    data_quality?: any;
    provenance?: string;
  };
  agents: Record<string, AgentEvidence>;
  super_agent: SuperAgentAnalysis;
}

interface Props {
  location: string;
}

const AGENT_CONFIGS: Record<
  string,
  { name: string; title: string; icon: React.ElementType; color: string; border: string }
> = {
  rainfall: {
    name: "rainfall",
    title: "Rainfall Dynamics Agent",
    icon: CloudRain,
    color: "text-blue-400",
    border: "border-blue-500/30 hover:border-blue-500/60",
  },
  soil: {
    name: "soil",
    title: "Soil Wetness Agent",
    icon: Layers,
    color: "text-amber-600",
    border: "border-amber-200 hover:border-amber-500/60",
  },
  terrain: {
    name: "terrain",
    title: "Terrain Morphometry Agent",
    icon: Mountain,
    color: "text-green-600",
    border: "border-emerald-500/30 hover:border-emerald-500/60",
  },
  satellite: {
    name: "satellite",
    title: "Satellite Coherence Agent",
    icon: Satellite,
    color: "text-purple-400",
    border: "border-purple-500/30 hover:border-purple-500/60",
  },
  historical: {
    name: "historical",
    title: "Historical Analogue Agent",
    icon: History,
    color: "text-orange-600",
    border: "border-orange-500/30 hover:border-orange-500/60",
  },
  sensor: {
    name: "sensor",
    title: "In-Situ Sensor Kinematics",
    icon: Radio,
    color: "text-accent",
    border: "border-blue-200 hover:border-cyan-500/60",
  },
};

export const SpecializedAgentsView: React.FC<Props> = ({ location }) => {
  const [data, setData] = useState<CombinedAgentResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAgentKey, setSelectedAgentKey] = useState<string | null>(null);
  const [showN8nModal, setShowN8nModal] = useState<boolean>(false);

  const fetchAgentData = async (forceRefresh = false) => {
    try {
      setLoading(true);
      setError(null);
      const url = `/api/v1/agents/${location}${forceRefresh ? "?force_refresh=true" : ""}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Agent API returned status ${res.status}`);
      }
      const json: CombinedAgentResponse = await res.json();
      setData(json);
    } catch (err: any) {
      console.error("Failed to fetch multi-agent analysis:", err);
      setError(err.message || "Failed to load agent intelligence");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgentData();
  }, [location]);

  const selectedAgent = selectedAgentKey && data?.agents ? data.agents[selectedAgentKey] : null;

  return (
    <div className="space-y-6">
      {/* 1. Header Banner & Authoritative Preserved Metric */}
      <div className="p-5 bg-white border border-gray-200 rounded">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-accent" />
              <h2 className="text-base font-bold font-mono text-gray-900 font-medium">
                Specialized Environmental Analytical Agents + Super Agent
              </h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Multi-channel analytical intelligence, physical consistency validation, and operational correlation
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchAgentData(true)}
              disabled={loading}
              className="px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-100 border border-gray-300 text-xs font-mono text-gray-700 flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-accent" : "text-gray-500"}`} />
              <span>{loading ? "Evaluating..." : "Re-evaluate Agents"}</span>
            </button>

            <button
              onClick={() => setShowN8nModal(true)}
              className="px-3 py-1.5 rounded bg-gray-100/80 hover:bg-gray-100/80 border border-indigo-500/30 text-xs font-mono text-indigo-300 flex items-center gap-1.5 transition-colors"
            >
              <Workflow className="w-3.5 h-3.5 text-indigo-400" />
              <span>Dispatch SOP Workflow</span>
            </button>
          </div>
        </div>

        {/* Executive Synthesis Summary & Preserved Risk Invariant */}
        {data && (
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 bg-gray-50 p-4 rounded border border-gray-200">
              <div className="flex items-center justify-between text-xs font-mono mb-2">
                <span className="text-accent font-bold uppercase flex items-center gap-1.5">
                  <Cpu className="w-4 h-4" /> Super Agent Multi-Source Synthesis
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-300">
                  Evidence Coverage: {data.super_agent.evidence_coverage_pct}%
                </span>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed font-sans">
                {data.super_agent.summary}
              </p>
              <div className="mt-3 pt-3 border-t border-gray-200/70 flex flex-wrap gap-2 text-[11px] font-mono">
                <span className="text-gray-500">Dominant Drivers:</span>
                {data.super_agent.dominant_signals.map((sig, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20"
                  >
                    {sig}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 bg-gray-50 p-4 rounded border border-gray-200 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-mono text-gray-500 font-medium text-gray-400 block">
                  Authoritative Deterministic Risk
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-bold font-mono text-amber-600">
                    {data.risk_engine.risk_score}
                  </span>
                  <span className="text-xs text-gray-500 font-mono">/ 100</span>
                  <span
                    className={`ml-auto px-2 py-0.5 rounded text-xs font-mono font-bold uppercase border ${
                      data.risk_engine.risk_level === "CRITICAL"
                        ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                        : data.risk_engine.risk_level === "HIGH"
                        ? "bg-amber-50 text-amber-300 border-amber-200"
                        : "bg-green-50 text-emerald-300 border-emerald-500/30"
                    }`}
                  >
                    {data.risk_engine.risk_level}
                  </span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-200 text-[10px] font-mono text-gray-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                <span>Deterministic Risk Preserved (Physical Equation Model v4.2.0)</span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-rose-950/40 border border-rose-800/60 rounded text-xs font-mono text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* 2. Six-Channel Specialized Agent Evidence Matrix */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-medium text-gray-400 text-gray-600 font-bold flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-accent" />
            Six-Channel Analytical Agent Matrix
          </h3>
          <span className="text-[11px] font-mono text-gray-400">
            Click any agent to inspect raw observations & limitations
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(AGENT_CONFIGS).map(([key, cfg]) => {
            const agentData = data?.agents ? data.agents[key] : null;
            const IconComponent = cfg.icon;

            return (
              <div
                key={key}
                onClick={() => setSelectedAgentKey(key)}
                className={`p-4 bg-white/80 rounded border cursor-pointer transition-all hover:bg-gray-50 ${
                  cfg.border
                } ${selectedAgentKey === key ? "ring-1 ring-cyan-400 border-cyan-400" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className={`p-2 rounded bg-gray-50 border border-gray-200 ${cfg.color}`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-mono font-bold text-gray-700 uppercase">
                        {cfg.title}
                      </h4>
                      <span className="text-[10px] font-mono text-gray-500 block">
                        Channel: {agentData?.channel || key}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                      agentData?.source_status === "AUTHENTIC"
                        ? "bg-green-50 text-green-600 border-emerald-500/30"
                        : agentData?.source_status === "UNAVAILABLE"
                        ? "bg-gray-100 text-gray-500 border-gray-300"
                        : agentData?.source_status === "RECONSTRUCTED"
                        ? "bg-amber-500/10 text-amber-600 border-amber-200"
                        : "bg-blue-50 text-accent border-blue-200"
                    }`}
                  >
                    {agentData?.source_status || "ANALYZING"}
                  </span>
                </div>

                <div className="mt-3 text-xs text-gray-600 font-sans line-clamp-2 min-h-[2.5rem]">
                  {agentData?.primary_finding || "Gathering multi-spectral telemetry..."}
                </div>

                <div className="mt-3 pt-2.5 border-t border-gray-200 flex items-center justify-between text-[10px] font-mono text-gray-500">
                  <span>
                    Confidence:{" "}
                    <strong className="text-gray-700">
                      {agentData ? `${agentData.confidence_score}%` : "—"}
                    </strong>
                  </span>
                  <span className="flex items-center gap-0.5 text-accent hover:text-accent">
                    Deep Audit <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Cross-Channel Synthesis: Conflict Detection, Missing Evidence & Operational Actions */}
      {data?.super_agent && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 font-mono text-xs">
          {/* Physical Conflict Detection */}
          <div className="p-4 bg-white border border-gray-200 rounded flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-amber-600 font-bold uppercase mb-2">
                <AlertTriangle className="w-4 h-4" />
                <span>Physical Consistency & Conflict Audit</span>
              </div>
              <p className="text-gray-500 text-[11px] mb-3">
                Detects kinematic delays, anomalous sensor silence, and terrain/precipitation decoupling.
              </p>
              {data.super_agent.conflicting_signals.length > 0 ? (
                <ul className="space-y-2">
                  {data.super_agent.conflicting_signals.map((item, idx) => (
                    <li
                      key={idx}
                      className="p-2.5 rounded bg-gray-50 border border-amber-500/20 text-gray-600 text-[11px] leading-relaxed"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-3 bg-gray-50 rounded border border-gray-200 text-gray-500 text-[11px] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                  <span>No physical channel contradictions detected.</span>
                </div>
              )}
            </div>
          </div>

          {/* Missing Evidence Audit */}
          <div className="p-4 bg-white border border-gray-200 rounded flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-gray-600 font-bold uppercase mb-2">
                <Info className="w-4 h-4 text-blue-400" />
                <span>Missing Evidence & Non-Substitution Audit</span>
              </div>
              <p className="text-gray-500 text-[11px] mb-3">
                Zero-substitution policy enforced. Unavailable channels are never treated as zero or fabricated.
              </p>
              <ul className="space-y-2">
                {data.super_agent.missing_evidence.map((item, idx) => (
                  <li
                    key={idx}
                    className="p-2.5 rounded bg-gray-50 border border-gray-200 text-gray-500 text-[11px] leading-relaxed"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommended Operational SOP Directives */}
          <div className="p-4 bg-white border border-gray-200 rounded flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-green-600 font-bold uppercase mb-2">
                <ShieldAlert className="w-4 h-4" />
                <span>Operational SOP Action Directives</span>
              </div>
              <p className="text-gray-500 text-[11px] mb-3">
                Actionable protocols for incident commanders and field teams.
              </p>
              <ul className="space-y-2">
                {data.super_agent.recommended_actions.map((act, idx) => (
                  <li
                    key={idx}
                    className="p-2 rounded bg-gray-50 border border-green-200 text-gray-700 text-[11px] flex items-start gap-2"
                  >
                    <span className="w-4 h-4 rounded-full bg-green-50 text-emerald-300 flex items-center justify-center shrink-0 text-[10px] font-bold">
                      {idx + 1}
                    </span>
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 4. Deep Inspection Drawer / Modal */}
      {selectedAgent && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white border border-gray-200 rounded max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-lg">
            {/* Modal Header */}
            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-accent" />
                <div>
                  <h3 className="text-sm font-bold font-mono text-gray-900 uppercase">
                    {selectedAgent.agent_name.toUpperCase()} AGENT AUDIT REPORT
                  </h3>
                  <span className="text-[10px] font-mono text-gray-500">
                    Source: {selectedAgent.source_name} • Status: {selectedAgent.source_status}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedAgentKey(null)}
                className="p-1 rounded text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 font-mono text-xs">
              {/* Primary Finding */}
              <div className="p-3.5 bg-gray-50 rounded border border-gray-200">
                <span className="text-[10px] text-gray-500 font-medium text-gray-400 block mb-1">
                  Primary Analytical Finding
                </span>
                <p className="text-gray-700 font-sans text-xs leading-relaxed">
                  {selectedAgent.primary_finding}
                </p>
              </div>

              {/* Numerical Observations Table */}
              <div>
                <span className="text-[10px] text-gray-500 font-medium text-gray-400 block mb-2">
                  Channel Physical Observations
                </span>
                <div className="overflow-x-auto rounded border border-gray-200">
                  <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b border-gray-200 text-[10px] text-gray-500 uppercase">
                      <tr>
                        <th className="py-2 px-3">Metric</th>
                        <th className="py-2 px-3">Value</th>
                        <th className="py-2 px-3">Unit</th>
                        <th className="py-2 px-3">Interpretation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-[11px]">
                      {selectedAgent.observations.map((obs, idx) => (
                        <tr key={idx} className="hover:bg-gray-100/30">
                          <td className="py-2 px-3 text-gray-600 font-semibold">{obs.metric}</td>
                          <td className="py-2 px-3 text-accent font-bold">
                            {obs.value === null ? "NULL" : String(obs.value)}
                          </td>
                          <td className="py-2 px-3 text-gray-500">{obs.unit || "—"}</td>
                          <td className="py-2 px-3 text-gray-500">{obs.interpretation || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Signals and Weights */}
              {selectedAgent.signals.length > 0 && (
                <div>
                  <span className="text-[10px] text-gray-500 font-medium text-gray-400 block mb-2">
                    Attributed Signals & Factor Weightings
                  </span>
                  <div className="space-y-2">
                    {selectedAgent.signals.map((sig, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded bg-gray-50 border border-gray-200 flex items-center justify-between gap-3"
                      >
                        <div>
                          <span className="text-gray-700 font-bold">{sig.factor}</span>
                          <span className="text-[10px] text-gray-500 block mt-0.5">{sig.notes}</span>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold border ${
                              sig.severity === "CRITICAL"
                                ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                                : sig.severity === "HIGH"
                                ? "bg-amber-50 text-amber-300 border-amber-200"
                                : "bg-green-50 text-emerald-300 border-emerald-500/30"
                            }`}
                          >
                            {sig.severity}
                          </span>
                          <span className="text-[10px] text-gray-500 block mt-1">
                            Wt: {(sig.weight * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Limitations & Confidence Bounds */}
              <div className="p-3 bg-gray-50 rounded border border-amber-500/20 text-gray-600">
                <span className="text-[10px] text-amber-600 font-medium text-gray-400 font-bold block mb-1">
                  Scientific Limitations & Audit Bounds
                </span>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-gray-500">
                  {selectedAgent.limitations.map((lim, idx) => (
                    <li key={idx}>{lim}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-gray-500 font-mono text-xs">
              <span>Timestamp: {new Date(selectedAgent.timestamp).toLocaleTimeString()}</span>
              <button
                onClick={() => setSelectedAgentKey(null)}
                className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-700 border border-gray-300 transition-colors"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. n8n Proposed Dispatch Architecture Modal */}
      {showN8nModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white border border-gray-200 rounded max-w-xl w-full flex flex-col overflow-hidden shadow-lg">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2">
                <Workflow className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold font-mono text-gray-900 uppercase">
                  Proposed n8n Dispatch Topology (Non-Execution Architecture)
                </h3>
              </div>
              <button
                onClick={() => setShowN8nModal(false)}
                className="p-1 rounded text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 font-mono text-xs space-y-4">
              <p className="text-gray-600 font-sans text-xs leading-relaxed">
                In operational deployment, automated multi-agency dispatch is delegated to an external workflow engine (e.g. n8n). The backend risk engine remains strictly deterministic and isolated from external messaging side-effects.
              </p>

              {/* Topology Diagram Box */}
              <div className="p-4 bg-gray-50 rounded border border-indigo-500/30 text-indigo-200 text-[11px] leading-loose">
                <div className="text-gray-500">// Automation Topology Flow:</div>
                <div className="font-bold text-gray-900">Super Agent SOP Generation</div>
                <div className="text-indigo-400">  └─► Webhook: POST /webhook/landslide-sop</div>
                <div className="text-accent">       ├─► Node 1: Verify Payload Cryptographic Signature</div>
                <div className="text-amber-600">       ├─► Node 2: Route by Severity (HIGH/CRITICAL)</div>
                <div className="text-green-600">       ├─► Node 3: SMS Dispatch (NDMA / SDMA Ops Desk)</div>
                <div className="text-purple-400">       └─► Node 4: Publish GeoJSON to Public GIS Layer</div>
              </div>

              <div className="p-3 bg-gray-50 rounded border border-gray-200 text-[10px] text-gray-500">
                <strong className="text-gray-700">Architecture Guarantee:</strong> n8n is strictly an external notification pipeline. It does not calculate risk or alter physical parameters.
              </div>
            </div>

            <div className="p-3 border-t border-gray-200 bg-gray-50 flex justify-end">
              <button
                onClick={() => setShowN8nModal(false)}
                className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-700 border border-gray-300 transition-colors font-mono text-xs"
              >
                Close Diagram
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
