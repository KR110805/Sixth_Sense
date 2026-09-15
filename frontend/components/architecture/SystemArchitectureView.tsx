"use client";

import React, { useState } from "react";
import { Workflow, Play, CheckCircle2, AlertTriangle, ArrowDown, Database, Cpu, Bell, Radio, ShieldCheck, RefreshCw } from "lucide-react";

interface PipelineStep {
  step: number;
  name: string;
  description: string;
  source?: string;
  risk_score?: number;
  risk_level?: string;
  alert_id?: string;
  status: string;
  recipients?: string[];
}

export const SystemArchitectureView: React.FC = () => {
  const [demoExecuting, setDemoExecuting] = useState(false);
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStep[] | null>(null);
  const [alertTriggered, setAlertTriggered] = useState<boolean | null>(null);
  const [simParams, setSimParams] = useState({
    location: "shillong",
    rainfall_1h_mm: 52.0,
    ground_movement_mm: 14.5,
  });

  const runPipelineDemo = async () => {
    setDemoExecuting(true);
    setPipelineSteps(null);
    setAlertTriggered(null);

    try {
      const res = await fetch("http://localhost:8000/api/v1/live/trigger-pipeline-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(simParams),
      });
      if (res.ok) {
        const data = await res.json();
        setPipelineSteps(data.pipeline_execution);
        setAlertTriggered(data.alert_triggered);
      }
    } catch (err) {
      console.warn("Pipeline trigger failed:", err);
    } finally {
      setDemoExecuting(false);
    }
  };

  const n8nNodes = [
    { id: "trigger", title: "Schedule / Webhook", type: "trigger", detail: "Hourly cron or IoT event trigger" },
    { id: "imd", title: "Fetch IMD API", type: "action", detail: "District rainfall & AWS bulletins" },
    { id: "mosdac", title: "Fetch MOSDAC GSMaP", type: "action", detail: "Near-real-time satellite precipitation" },
    { id: "validate", title: "Validate Physical Bounds", type: "processor", detail: "Check sanity, no zero-fabrication" },
    { id: "normalize", title: "Normalize & Align", type: "processor", detail: "Spatially align to 30m CartoDEM" },
    { id: "store", title: "Store in PostGIS", type: "storage", detail: "PostgreSQL 16 environmental_features" },
    { id: "risk", title: "Trigger Risk Assessment", type: "computation", detail: "FastAPI Deterministic Risk Engine" },
    { id: "check", title: "Check Severity Threshold", type: "decision", detail: "If Risk >= 60 (HIGH/CRITICAL)" },
    { id: "alert", title: "Dispatch Alert & Actuate", type: "output", detail: "Publish to MQTT & notify SDMA" },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-200">
          <div>
            <div className="flex items-center gap-2">
              <Workflow className="w-5 h-5 text-accent" />
              <h2 className="font-mono font-bold text-base tracking-wide text-gray-900 uppercase">
                SYSTEM ARCHITECTURE & ORCHESTRATION
              </h2>
            </div>
            <p className="text-xs text-gray-500 font-mono mt-0.5">
              Production engineering pipeline: Ingestion → Orchestration → Normalization → Risk Intelligence → Actuation
            </p>
          </div>
          <span className="font-mono text-xs px-2.5 py-1 rounded bg-gray-100 border border-gray-300 text-gray-600">
            Enterprise Disaster System
          </span>
        </div>

        <p className="text-xs text-gray-600 font-sans mt-3 leading-relaxed">
          SIH26001 separates workflow orchestration from numeric risk computation. <strong className="text-accent">n8n</strong> coordinates scheduled API pulls, validation, and alert routing, while <strong className="text-green-600">FastAPI & Python Risk Engine</strong> deterministically evaluate multi-channel physical observations.
        </p>
      </div>

      {/* 1. System Engineering Diagram */}
      <div className="bg-white border border-gray-200 rounded-lg p-5">
        <h3 className="font-mono font-bold text-sm text-gray-900 font-medium mb-4 pb-2 border-b border-gray-200">
          1. Complete System Architecture Flow
        </h3>

        <div className="space-y-4 font-mono text-xs">
          {/* Layer 1: Sources */}
          <div className="p-3.5 bg-gray-50/80 border border-gray-200 rounded-lg">
            <div className="text-accent font-bold uppercase text-[11px] mb-2 flex items-center gap-1.5">
              <Database className="w-4 h-4" />
              <span>Layer 01: Live Authentic Data Sources</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <div className="p-2 bg-white border border-gray-200 rounded text-center">
                <div className="font-bold text-gray-700">IMD AWS / API</div>
                <div className="text-[10px] text-gray-400 mt-0.5">Rainfall & Bulletins</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded text-center">
                <div className="font-bold text-gray-700">MOSDAC GSMaP</div>
                <div className="text-[10px] text-gray-400 mt-0.5">ISRO Rain (0.1°)</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded text-center">
                <div className="font-bold text-gray-700">In-Situ Sensors</div>
                <div className="text-[10px] text-gray-400 mt-0.5">12 Nodes (MQTT)</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded text-center">
                <div className="font-bold text-gray-700">ISRO CartoDEM</div>
                <div className="text-[10px] text-gray-400 mt-0.5">30m Slope & Aspect</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded text-center">
                <div className="font-bold text-gray-700">Sentinel-1 InSAR</div>
                <div className="text-[10px] text-gray-400 mt-0.5">Creep & Coherence</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded text-center">
                <div className="font-bold text-gray-700">Historical Archive</div>
                <div className="text-[10px] text-gray-400 mt-0.5">GSI Disaster Records</div>
              </div>
            </div>
          </div>

          <div className="flex justify-center text-gray-400">
            <ArrowDown className="w-5 h-5" />
          </div>

          {/* Layer 2: Ingestion & n8n */}
          <div className="p-3.5 bg-gray-50/80 border border-gray-200 rounded-lg">
            <div className="text-amber-600 font-bold uppercase text-[11px] mb-2 flex items-center gap-1.5">
              <Workflow className="w-4 h-4" />
              <span>Layer 02: Ingestion & n8n Orchestration Layer</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="p-2.5 bg-white border border-gray-200 rounded">
                <div className="font-bold text-gray-700">Official API Clients</div>
                <div className="text-[11px] text-gray-500 font-sans mt-0.5">
                  Async HTTP clients with token auth, rate limiting & error handling.
                </div>
              </div>
              <div className="p-2.5 bg-white border border-gray-200 rounded">
                <div className="font-bold text-gray-700">n8n Workflow Engine</div>
                <div className="text-[11px] text-gray-500 font-sans mt-0.5">
                  Automated schedules, polling cycles, failure recovery, webhook triggers.
                </div>
              </div>
              <div className="p-2.5 bg-white border border-gray-200 rounded">
                <div className="font-bold text-gray-700">Validation & Normalization</div>
                <div className="text-[11px] text-gray-500 font-sans mt-0.5">
                  Physical limits checks, dynamic weight normalization, spatial alignment.
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-center text-gray-400">
            <ArrowDown className="w-5 h-5" />
          </div>

          {/* Layer 3: Risk Intelligence Engine */}
          <div className="p-3.5 bg-gray-50/80 border border-gray-200 rounded-lg">
            <div className="text-green-600 font-bold uppercase text-[11px] mb-2 flex items-center gap-1.5">
              <Cpu className="w-4 h-4" />
              <span>Layer 03: Deterministic Risk Intelligence Engine (FastAPI)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <div className="p-2 bg-white border border-gray-200 rounded">
                <div className="font-bold text-gray-700">PostGIS Store</div>
                <div className="text-[10px] text-gray-400 mt-0.5">Spatial feature tables</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded">
                <div className="font-bold text-gray-700">Multi-Source Fusion</div>
                <div className="text-[10px] text-gray-400 mt-0.5">Rain + Slope + Creep</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded">
                <div className="font-bold text-gray-700">Deterministic Model</div>
                <div className="text-[10px] text-gray-400 mt-0.5">0–100 Hazard Index</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded">
                <div className="font-bold text-gray-700">Transparent Explainer</div>
                <div className="text-[10px] text-gray-400 mt-0.5">Primary physical drivers</div>
              </div>
            </div>
          </div>

          <div className="flex justify-center text-gray-400">
            <ArrowDown className="w-5 h-5" />
          </div>

          {/* Layer 4: Alerts & Actuation */}
          <div className="p-3.5 bg-gray-50/80 border border-gray-200 rounded-lg">
            <div className="text-red-600 font-bold uppercase text-[11px] mb-2 flex items-center gap-1.5">
              <Bell className="w-4 h-4" />
              <span>Layer 04: Alert Service & Multi-Channel Actuation</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="p-2 bg-white border border-gray-200 rounded text-center">
                <div className="font-bold text-gray-700">SDMA / District Collector</div>
                <div className="text-[10px] text-gray-400 mt-0.5">Emergency Telegram / SMS</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded text-center">
                <div className="font-bold text-gray-700">Physical WiFi Alarm</div>
                <div className="text-[10px] text-gray-400 mt-0.5">ESP32 Buzzer / Strobe</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded text-center">
                <div className="font-bold text-gray-700">Virtual Alarm Daemon</div>
                <div className="text-[10px] text-gray-400 mt-0.5">MQTT subscriber test</div>
              </div>
              <div className="p-2 bg-white border border-gray-200 rounded text-center">
                <div className="font-bold text-gray-700">WebSockets Client</div>
                <div className="text-[10px] text-gray-400 mt-0.5">Live GIS Map Dashboard</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. n8n Visual Workflow Simulation */}
      <div className="bg-white border border-gray-200 rounded-lg p-5">
        <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-4">
          <div className="flex items-center gap-2">
            <Workflow className="w-4 h-4 text-accent" />
            <h3 className="font-mono font-bold text-sm text-gray-900 font-medium">
              2. n8n Workflow Orchestration Graph
            </h3>
          </div>
          <span className="font-mono text-xs text-gray-500">Node-Based Pipeline Execution</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-9 gap-2 font-mono text-xs">
          {n8nNodes.map((node, i) => (
            <div
              key={node.id}
              className="p-3 bg-gray-50 border border-gray-200 rounded flex flex-col justify-between"
            >
              <div>
                <div className="text-[10px] text-accent font-semibold mb-1 uppercase">Node 0{i + 1}</div>
                <h4 className="font-bold text-gray-700 text-xs">{node.title}</h4>
                <p className="text-[10px] text-gray-500 font-sans mt-1 leading-tight">{node.detail}</p>
              </div>
              <div className="mt-2 text-right text-gray-400 text-[10px]">
                {i < 8 ? "→" : "✓"}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Live -> Risk -> Alert Interactive Demo */}
      <div className="bg-white border border-gray-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between pb-3 border-b border-gray-200 mb-4 gap-2">
          <div>
            <h3 className="font-mono font-bold text-sm text-gray-900 font-medium flex items-center gap-2">
              <Radio className="w-4 h-4 text-green-600" />
              <span>3. Live Pipeline Execution Demo: Data Ingestion → Reassessment → Alert</span>
            </h3>
            <p className="text-xs text-gray-500 font-mono mt-0.5">
              Sends an actual observation into the backend API, re-evaluates risk, and fires an MQTT alert to authorities.
            </p>
          </div>
          <button
            onClick={runPipelineDemo}
            disabled={demoExecuting}
            className="px-4 py-2 bg-red-600 hover:bg-red-500 disabled:bg-gray-100 text-white rounded font-mono text-xs font-bold flex items-center gap-2 shadow-sm transition"
          >
            {demoExecuting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Executing Pipeline...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>Trigger Ingestion & Alert Demo</span>
              </>
            )}
          </button>
        </div>

        {/* Demo Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs mb-4">
          <div className="p-3 bg-gray-50 border border-gray-200 rounded">
            <label className="text-gray-500 block mb-1">Target Sector</label>
            <select
              value={simParams.location}
              onChange={(e) => setSimParams({ ...simParams, location: e.target.value })}
              className="w-full bg-white border border-gray-300 rounded px-2.5 py-1 text-gray-700 text-xs font-mono"
            >
              <option value="shillong">Shillong (East Khasi Hills)</option>
              <option value="tawang">Tawang (Ridge Corridor)</option>
              <option value="guwahati">Guwahati (Kamrup Metro)</option>
            </select>
          </div>

          <div className="p-3 bg-gray-50 border border-gray-200 rounded">
            <label className="text-gray-500 block mb-1">Simulated Ingested Rainfall (mm/hr)</label>
            <input
              type="number"
              value={simParams.rainfall_1h_mm}
              onChange={(e) => setSimParams({ ...simParams, rainfall_1h_mm: parseFloat(e.target.value) || 0 })}
              className="w-full bg-white border border-gray-300 rounded px-2.5 py-1 text-gray-700 text-xs font-mono"
            />
          </div>

          <div className="p-3 bg-gray-50 border border-gray-200 rounded">
            <label className="text-gray-500 block mb-1">Simulated Extensometer Displacement (mm)</label>
            <input
              type="number"
              value={simParams.ground_movement_mm}
              onChange={(e) => setSimParams({ ...simParams, ground_movement_mm: parseFloat(e.target.value) || 0 })}
              className="w-full bg-white border border-gray-300 rounded px-2.5 py-1 text-gray-700 text-xs font-mono"
            />
          </div>
        </div>

        {/* Pipeline Steps Result */}
        {pipelineSteps && (
          <div className="mt-4 space-y-3 font-mono text-xs">
            <div className="p-3 bg-gray-50 border border-emerald-500/40 rounded flex items-center justify-between text-green-600 font-bold">
              <span>PIPELINE EXECUTION TRACE: SUCCESS</span>
              <span>Alert Dispatched: {alertTriggered ? "YES (CRITICAL / HIGH)" : "NO (Threshold Not Met)"}</span>
            </div>

            <div className="space-y-2">
              {pipelineSteps.map((step) => (
                <div
                  key={step.step}
                  className="p-3 bg-gray-50/90 border border-gray-200 rounded flex items-start gap-3"
                >
                  <div className="w-6 h-6 rounded-full bg-blue-50 text-accent border border-blue-200 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                    {step.step}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-gray-700">{step.name}</h4>
                      <span className="text-[10px] text-green-600 uppercase font-semibold">
                        {step.status}
                      </span>
                    </div>
                    <p className="text-gray-500 text-xs font-sans mt-0.5 leading-relaxed">
                      {step.description}
                    </p>
                    {step.recipients && (
                      <div className="mt-2 text-[11px] text-gray-500 flex flex-wrap gap-1.5">
                        <span className="text-gray-400">Recipients:</span>
                        {step.recipients.map((r, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-white border border-gray-300 rounded text-gray-600">
                            {r}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
