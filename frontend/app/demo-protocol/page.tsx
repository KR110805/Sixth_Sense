"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  getDemoPresets,
  getActiveScenario,
  startDemoScenario,
  pauseDemoScenario,
  resumeDemoScenario,
  resetDemoScenario,
  getDemoEvents,
  createRoleWebSocket,
  DemoScenarioOut,
  ProtocolEventOut,
} from "../../lib/demoProtocolApi";

// Dynamically import map component to prevent SSR window errors
const DemoProtocolMap = dynamic(
  () =>
    import("../../components/demo-protocol/DemoProtocolMap").then(
      (mod) => mod.DemoProtocolMap
    ),
  { ssr: false }
);

export default function DemoProtocolPage() {
  const [presets, setPresets] = useState<any[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>("preset-pune-earthquake");
  const [activeScenario, setActiveScenario] = useState<DemoScenarioOut | null>(null);
  const [events, setEvents] = useState<ProtocolEventOut[]>([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Scenario Configuration Form State
  const [formData, setFormData] = useState({
    disaster_type: "Earthquake",
    location_name: "Kothrud",
    district_id: "pune",
    latitude: 18.5074,
    longitude: 73.8077,
    radius_meters: 2800,
    severity: "CRITICAL",
    affected_population: 1250,
    trapped_people: 25,
    crowd_density: "HIGH",
    road_conditions: "PARTIALLY_BLOCKED",
    weather_summary: "Dry, clear sky, seismic aftershock advisories active",
    custom_title: "Pune Urban Earthquake — Kothrud Fault Rupture",
  });

  const refreshState = async () => {
    try {
      const [presetList, currentScn, eventList] = await Promise.all([
        getDemoPresets(),
        getActiveScenario(),
        getDemoEvents(30),
      ]);
      setPresets(Array.isArray(presetList) ? presetList : []);
      setActiveScenario(currentScn);
      setEvents(Array.isArray(eventList) ? eventList : ((eventList as any)?.events || []));
    } catch (err) {
      console.warn("Failed refreshing demo protocol state:", err);
    }
  };

  useEffect(() => {
    refreshState();

    const ws = createRoleWebSocket("demo", (data) => {
      if (data.type === "DEMO_SYNC") {
        if (data.scenario !== undefined) setActiveScenario(data.scenario);
        if (data.events !== undefined) {
          setEvents(Array.isArray(data.events) ? data.events : (data.events?.events || []));
        }
      } else if (
        data.type === "SCENARIO_STARTED" ||
        data.type === "SCENARIO_PAUSED" ||
        data.type === "SCENARIO_RESUMED" ||
        data.type === "SCENARIO_RESET" ||
        data.type === "CITIZEN_SOS" ||
        data.type === "CITIZEN_SAFE" ||
        data.type === "POLICE_TASK" ||
        data.type === "RESCUE_MISSION"
      ) {
        refreshState();
      }
    });

    return () => ws.close();
  }, []);

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const chosen = presets.find((p: any) => p.id === presetId);
    if (chosen) {
      const cfg = chosen.config || chosen;
      setFormData({
        disaster_type: cfg.disaster_type || "Earthquake",
        location_name: cfg.location_name || "Kothrud",
        district_id: cfg.district_id || "pune",
        latitude: Number(cfg.latitude) || 18.5074,
        longitude: Number(cfg.longitude) || 73.8077,
        radius_meters: Number(cfg.radius_meters) || 2800,
        severity: cfg.severity || "CRITICAL",
        affected_population: Number(cfg.affected_population) || 1250,
        trapped_people: Number(cfg.trapped_people) || 25,
        crowd_density: cfg.crowd_density || "HIGH",
        road_conditions: cfg.road_conditions || "PARTIALLY_BLOCKED",
        weather_summary: cfg.weather_summary || "",
        custom_title: chosen.title || chosen.name || "Pune Emergency Drill",
      });
    }
  };

  const handleStart = async () => {
    setActionLoading(true);
    setStatusMessage("Initializing disaster simulation in Maharashtra SEOC...");
    try {
      const payload: any = {
        ...formData,
        disaster_type: (formData.disaster_type || "EARTHQUAKE").toUpperCase(),
        severity: (formData.severity || "CRITICAL").toUpperCase(),
        crowd_density: (formData.crowd_density || "HIGH").toUpperCase(),
        road_conditions: (formData.road_conditions || "PARTIALLY_BLOCKED").toUpperCase(),
      };
      const started = await startDemoScenario(payload);
      setActiveScenario(started);
      setStatusMessage("Scenario active! Incident registered in State Command Center and Pune DEOC.");
      await refreshState();
    } catch (err: any) {
      alert("Failed to start scenario: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handlePause = async () => {
    setActionLoading(true);
    try {
      await pauseDemoScenario();
      setStatusMessage("Simulation paused.");
      await refreshState();
    } catch (err: any) {
      alert("Failed to pause: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleResume = async () => {
    setActionLoading(true);
    try {
      await resumeDemoScenario();
      setStatusMessage("Simulation resumed.");
      await refreshState();
    } catch (err: any) {
      alert("Failed to resume: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReset = async () => {
    if (!confirm("Are you sure you want to RESET the simulation? All simulated incidents, tasks, and missions will be cleanly purged.")) {
      return;
    }
    setActionLoading(true);
    try {
      await resetDemoScenario();
      setActiveScenario(null);
      setStatusMessage("Simulation cleanly reset. Baseline operational state restored.");
      await refreshState();
    } catch (err: any) {
      alert("Failed to reset: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const isRunning = activeScenario?.status === "RUNNING";
  const isPaused = activeScenario?.status === "PAUSED";

  return (
    <div className="flex flex-col h-full w-full overflow-y-auto bg-[#F5F6F8] font-sans text-xs text-[#171A1F] p-4 sm:p-5 space-y-4">
      {/* 1. Standard Header Breadcrumb & Title Bar */}
      <div className="bg-white border border-[#D9DDE3] rounded p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#5F6670] font-mono uppercase">
            <span>SIXTH SENSE</span>
            <span>/</span>
            <span>PLANNING</span>
            <span>/</span>
            <span className="text-[#171A1F] font-bold">DEMO PROTOCOL</span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-[#171A1F] mt-0.5">
            Pune Disaster Response Simulation &amp; Multi-Role Protocol
          </h1>
          <p className="text-[11px] text-[#5F6670] mt-0.5">
            Master scenario control center driving State Command Center, Pune DEOC, and external mobile API feeds.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
            PROVENANCE: SIMULATED
          </span>
          <Link
            href="/district/pune"
            className="px-2.5 py-1 rounded bg-[#F5F6F8] hover:bg-[#EAECEF] border border-[#D9DDE3] text-[#171A1F] font-mono text-[11px] font-semibold transition-colors"
          >
            Pune DEOC →
          </Link>
          <Link
            href="/state"
            className="px-2.5 py-1 rounded bg-[#F5F6F8] hover:bg-[#EAECEF] border border-[#D9DDE3] text-[#171A1F] font-mono text-[11px] font-semibold transition-colors"
          >
            State Command →
          </Link>
        </div>
      </div>

      {/* Status Toast Alert */}
      {statusMessage && (
        <div className="bg-[#EFF6FF] border border-[#BFDBFE] p-2.5 rounded text-[#1E40AF] text-xs font-mono flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">info</span>
            <span>{statusMessage}</span>
          </div>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-[#1E40AF] hover:text-[#171A1F] font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* 2. Active Protocol Status Strip & Operational Impact KPIs */}
      <div className="bg-white border border-[#D9DDE3] rounded p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#D9DDE3] pb-2.5">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isRunning
                  ? "bg-[#16A34A] animate-pulse"
                  : isPaused
                  ? "bg-[#D97706]"
                  : "bg-[#9096A2]"
              }`}
            />
            <span className="font-mono font-bold text-xs uppercase tracking-wide text-[#171A1F]">
              ACTIVE PROTOCOL:
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                isRunning
                  ? "bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]"
                  : isPaused
                  ? "bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]"
                  : "bg-[#F5F6F8] text-[#5F6670] border border-[#D9DDE3]"
              }`}
            >
              {activeScenario ? `${activeScenario.severity} ${activeScenario.disaster_type} — ${activeScenario.location_name}` : "IDLE (NO ACTIVE SCENARIO)"}
            </span>
          </div>

          {activeScenario && (
            <div className="text-[11px] font-mono text-[#5F6670]">
              Incident ID: <strong className="text-[#171A1F]">{activeScenario.incident_id}</strong>
            </div>
          )}
        </div>

        {/* Operational Impact KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center font-mono">
          <div className="bg-[#F5F6F8] border border-[#D9DDE3] rounded p-2">
            <div className="text-[10px] text-[#5F6670] uppercase">Citizen Alerts</div>
            <div className="text-base font-bold text-[#171A1F] mt-0.5">
              {activeScenario ? 1 : 0}
            </div>
            <div className="text-[9px] text-[#9096A2]">Public warning</div>
          </div>

          <div className="bg-[#F5F6F8] border border-[#D9DDE3] rounded p-2">
            <div className="text-[10px] text-[#5F6670] uppercase">Active SOS</div>
            <div className="text-base font-bold text-[#DC2626] mt-0.5">
              {activeScenario?.metrics?.active_sos ?? 0}
            </div>
            <div className="text-[9px] text-[#9096A2]">Distress calls</div>
          </div>

          <div className="bg-[#F5F6F8] border border-[#D9DDE3] rounded p-2">
            <div className="text-[10px] text-[#5F6670] uppercase">Police Tasks</div>
            <div className="text-base font-bold text-[#D97706] mt-0.5">
              {activeScenario?.metrics?.police_tasks_completed ?? 0} /{" "}
              {activeScenario?.metrics?.police_tasks_total ?? 4}
            </div>
            <div className="text-[9px] text-[#9096A2]">Cordons &amp; traffic</div>
          </div>

          <div className="bg-[#F5F6F8] border border-[#D9DDE3] rounded p-2">
            <div className="text-[10px] text-[#5F6670] uppercase">Rescue Missions</div>
            <div className="text-base font-bold text-[#1E40AF] mt-0.5">
              {activeScenario?.metrics?.rescue_missions_completed ?? 0} /{" "}
              {activeScenario?.metrics?.rescue_missions_total ?? 2}
            </div>
            <div className="text-[9px] text-[#9096A2]">NDRF / SDRF sorties</div>
          </div>

          <div className="bg-[#F5F6F8] border border-[#D9DDE3] rounded p-2">
            <div className="text-[10px] text-[#5F6670] uppercase">Blocked Corridors</div>
            <div className="text-base font-bold text-[#DC2626] mt-0.5">
              {activeScenario ? 1 : 0}
            </div>
            <div className="text-[9px] text-[#9096A2]">Structural debris</div>
          </div>
        </div>
      </div>

      {/* 3. Main Workspace: Scenario Controls (Left) + Scenario GIS & Timeline (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT COLUMN: Presets, Configuration, & Control Actions (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          {/* 1-Click Scenario Presets */}
          <div className="bg-white border border-[#D9DDE3] rounded p-3.5 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
              <span className="font-mono font-bold text-xs uppercase text-[#171A1F]">
                1-Click Pune Disaster Presets
              </span>
              <span className="text-[10px] font-mono text-[#5F6670]">
                {presets.length} Ready Profiles
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Array.isArray(presets) &&
                presets.map((p: any) => {
                  const isSelected = selectedPresetId === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => handleSelectPreset(p.id)}
                      className={`p-2.5 rounded border text-left transition-colors ${
                        isSelected
                          ? "bg-[#EFF6FF] border-[#1E40AF] text-[#1E40AF]"
                          : "bg-[#F5F6F8] border-[#D9DDE3] hover:border-[#CBD0D8] text-[#171A1F]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-0.5">
                        <span className="font-bold font-mono">
                          {p.location_name || p.location}
                        </span>
                        <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-white border border-[#D9DDE3]">
                          {p.category || p.disaster_type}
                        </span>
                      </div>
                      <div className="font-semibold text-xs leading-snug truncate">
                        {p.title || p.name}
                      </div>
                      <p className="text-[10px] text-[#5F6670] line-clamp-2 mt-1">
                        {p.description}
                      </p>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Scenario Configuration Parameters */}
          <div className="bg-white border border-[#D9DDE3] rounded p-3.5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
              <span className="font-mono font-bold text-xs uppercase text-[#171A1F]">
                Scenario Parameters Configuration
              </span>
              <span className="text-[10px] font-mono text-[#5F6670]">
                Fine-Tune Variables
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-mono font-bold text-[#5F6670] mb-1">
                  Disaster Type
                </label>
                <select
                  value={formData.disaster_type}
                  onChange={(e) =>
                    setFormData({ ...formData, disaster_type: e.target.value })
                  }
                  className="w-full p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#171A1F] font-mono focus:outline-hidden focus:border-[#1E40AF]"
                >
                  <option value="Earthquake">Earthquake (Seismic Rupture)</option>
                  <option value="Flood">Flood (Riverine Inundation)</option>
                  <option value="Landslide">Landslide (Escarpment Slip)</option>
                  <option value="Cloudburst">Cloudburst (Urban Flash Surge)</option>
                  <option value="Cyclone">Cyclone (High Wind / Heavy Rain)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#5F6670] mb-1">
                  Pune Location
                </label>
                <select
                  value={formData.location_name}
                  onChange={(e) => {
                    const loc = e.target.value;
                    let lat = 18.5074,
                      lon = 73.8077;
                    if (loc === "Sinhagad Road") {
                      lat = 18.472;
                      lon = 73.834;
                    } else if (loc === "Bhor") {
                      lat = 18.1567;
                      lon = 73.6128;
                    } else if (loc === "Baner") {
                      lat = 18.559;
                      lon = 73.7868;
                    } else if (loc === "Shivajinagar") {
                      lat = 18.5314;
                      lon = 73.8446;
                    }
                    setFormData({
                      ...formData,
                      location_name: loc,
                      latitude: lat,
                      longitude: lon,
                    });
                  }}
                  className="w-full p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#171A1F] font-mono focus:outline-hidden focus:border-[#1E40AF]"
                >
                  <option value="Kothrud">Kothrud (Urban Core)</option>
                  <option value="Sinhagad Road">Sinhagad Road (Mutha Riverbank)</option>
                  <option value="Bhor">Bhor Pass / Varandha Ghat</option>
                  <option value="Baner">Baner / Pashan Catchment</option>
                  <option value="Shivajinagar">Shivajinagar (River Confluence)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#5F6670] mb-1">
                  Severity Level
                </label>
                <select
                  value={formData.severity}
                  onChange={(e) =>
                    setFormData({ ...formData, severity: e.target.value })
                  }
                  className="w-full p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#171A1F] font-mono focus:outline-hidden focus:border-[#1E40AF]"
                >
                  <option value="CRITICAL">CRITICAL (Red Alert)</option>
                  <option value="HIGH">HIGH (Orange Warning)</option>
                  <option value="MODERATE">MODERATE (Yellow Watch)</option>
                  <option value="LOW">LOW (Advisory)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#5F6670] mb-1">
                  Crowd Density
                </label>
                <select
                  value={formData.crowd_density}
                  onChange={(e) =>
                    setFormData({ ...formData, crowd_density: e.target.value })
                  }
                  className="w-full p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#171A1F] font-mono focus:outline-hidden focus:border-[#1E40AF]"
                >
                  <option value="CRITICAL">CRITICAL (Panic Surge)</option>
                  <option value="HIGH">HIGH (Dense Gatherings)</option>
                  <option value="MODERATE">MODERATE (Orderly Flow)</option>
                  <option value="LOW">LOW (Sparse)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#5F6670] mb-1">
                  People Requiring Assistance:{" "}
                  <span className="text-[#171A1F]">{formData.trapped_people}</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={formData.trapped_people}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      trapped_people: parseInt(e.target.value),
                    })
                  }
                  className="w-full accent-[#1E40AF]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-[#5F6670] mb-1">
                  Affected Population:{" "}
                  <span className="text-[#171A1F]">
                    {formData.affected_population.toLocaleString()}
                  </span>
                </label>
                <input
                  type="range"
                  min={500}
                  max={25000}
                  step={500}
                  value={formData.affected_population}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      affected_population: parseInt(e.target.value),
                    })
                  }
                  className="w-full accent-[#1E40AF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono font-bold text-[#5F6670] mb-1">
                Weather &amp; Hazard Briefing
              </label>
              <input
                type="text"
                value={formData.weather_summary}
                onChange={(e) =>
                  setFormData({ ...formData, weather_summary: e.target.value })
                }
                className="w-full p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#171A1F] font-sans text-xs focus:outline-hidden focus:border-[#1E40AF]"
              />
            </div>

            {/* Master Control Buttons */}
            <div className="pt-2 border-t border-[#D9DDE3] flex items-center gap-2 flex-wrap">
              {!activeScenario || activeScenario.status === "IDLE" ? (
                <button
                  onClick={handleStart}
                  disabled={actionLoading}
                  className="px-4 py-2 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                  <span>START DEMO PROTOCOL</span>
                </button>
              ) : (
                <>
                  {isRunning ? (
                    <button
                      onClick={handlePause}
                      disabled={actionLoading}
                      className="px-3 py-1.5 rounded bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#D97706] border border-[#FDE68A] font-mono font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[16px]">pause</span>
                      <span>PAUSE</span>
                    </button>
                  ) : (
                    <button
                      onClick={handleResume}
                      disabled={actionLoading}
                      className="px-3 py-1.5 rounded bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#16A34A] border border-[#BBF7D0] font-mono font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                      <span>RESUME</span>
                    </button>
                  )}

                  <button
                    onClick={handleReset}
                    disabled={actionLoading}
                    className="px-3 py-1.5 rounded bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] font-mono font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                    <span>RESET SIMULATION</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* External Mobile API Integration Architecture Notice */}
          <div className="bg-white border border-[#D9DDE3] rounded p-3 shadow-2xs space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#171A1F]">
              <span className="material-symbols-outlined text-[#1E40AF] text-[16px]">
                sync_alt
              </span>
              <span>External Mobile Application Integration Backend</span>
            </div>
            <p className="text-[11px] text-[#5F6670] leading-relaxed">
              Frontline citizen, police, and rescue applications connect directly to the backend API layer. Real-time events are dispatched over role-filtered WebSockets (`/ws/mobile/{'{role}'}`) and secure HTTPS REST endpoints.
            </p>
            <div className="flex items-center gap-2 pt-1 text-[10px] font-mono text-[#5F6670]">
              <span className="px-1.5 py-0.5 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                Citizen: /api/v1/mobile/citizen/*
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                Police: /api/v1/mobile/police/*
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                Rescue: /api/v1/mobile/rescue/*
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Scenario Map & Protocol Event Timeline (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          {/* Scenario GIS Map */}
          <div className="bg-white border border-[#D9DDE3] rounded p-3.5 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-xs uppercase text-[#171A1F]">
                Scenario Geospatial Map
              </span>
              <span className="text-[10px] font-mono text-[#5F6670]">
                {formData.location_name} Area ({formData.radius_meters}m)
              </span>
            </div>

            <div className="h-[280px] w-full rounded overflow-hidden">
              <DemoProtocolMap
                latitude={formData.latitude}
                longitude={formData.longitude}
                radiusMeters={formData.radius_meters}
                disasterType={formData.disaster_type}
                locationName={formData.location_name}
                severity={formData.severity}
                isActive={isRunning}
              />
            </div>
          </div>

          {/* Live Protocol Timeline Stream */}
          <div className="bg-white border border-[#D9DDE3] rounded p-3.5 shadow-2xs flex flex-col h-[320px]">
            <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[#1E40AF] text-[16px]">
                  timeline
                </span>
                <span className="font-mono font-bold text-xs uppercase text-[#171A1F]">
                  Live Protocol Timeline Stream
                </span>
              </div>
              <span className="text-[10px] font-mono bg-[#F5F6F8] text-[#5F6670] border border-[#D9DDE3] px-1.5 py-0.2 rounded">
                {events.length} Events
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 mt-2.5 pr-1">
              {!Array.isArray(events) || events.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-[#5F6670] text-center p-4">
                  <span className="material-symbols-outlined text-[28px] mb-1 text-[#9096A2]">
                    pending_actions
                  </span>
                  <div className="text-xs font-semibold">No protocol events logged</div>
                  <div className="text-[10px] text-[#9096A2] mt-0.5">
                    Click [ START DEMO PROTOCOL ] to begin scenario events.
                  </div>
                </div>
              ) : (
                events.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-xs space-y-0.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border ${
                            ev.actor_role === "CITIZEN"
                              ? "bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]"
                              : ev.actor_role === "POLICE"
                              ? "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]"
                              : ev.actor_role === "RESCUE"
                              ? "bg-[#FFEDD5] text-[#EA580C] border-[#FED7AA]"
                              : "bg-white text-[#5F6670] border-[#D9DDE3]"
                          }`}
                        >
                          {ev.actor_role}
                        </span>
                        <strong className="text-[#171A1F] truncate max-w-[200px]">
                          {ev.headline}
                        </strong>
                      </div>
                      <span className="text-[9px] font-mono text-[#5F6670] shrink-0">
                        {new Date(ev.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#5F6670] leading-snug">
                      {ev.detail}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-[#D9DDE3] mt-2 shrink-0 flex items-center justify-between text-[10px] text-[#5F6670] font-mono">
              <span>WS STREAM: /ws/demo</span>
              <span>PROVENANCE: SIMULATED</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
