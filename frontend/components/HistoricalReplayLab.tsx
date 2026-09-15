"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  fetchReplayScenarios,
  fetchScenarioDetails,
  evaluateReplayStep,
  fetchAlarmStatus,
  acknowledgeAlert,
  ScenarioSummary,
  HistoricalScenario,
  ReplayStep,
  AlarmStatusResponse,
} from "../lib/api";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  AlertTriangle,
  Radio,
  Wifi,
  Volume2,
  VolumeX,
  ShieldAlert,
  CheckCircle2,
  Info,
  Clock,
  Layers,
  Activity,
  Cpu,
  Compass,
} from "lucide-react";

export const HistoricalReplayLab: React.FC = () => {
  const [scenarios, setScenarios] = useState<ScenarioSummary[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("nepal_2024_kavre");
  const [scenario, setScenario] = useState<HistoricalScenario | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [currentStep, setCurrentStep] = useState<ReplayStep | null>(null);
  
  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1); // 1 = normal (2.5s), 2 = fast (1.2s)
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Alarm & Hardware state
  const [alarmStatus, setAlarmStatus] = useState<AlarmStatusResponse | null>(null);
  const [isMutedLocal, setIsMutedLocal] = useState<boolean>(false);
  const [mqttLogs, setMqttLogs] = useState<string[]>([]);
  
  // Web Audio Synthesizer ref
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Load scenarios on mount
  useEffect(() => {
    async function initScenarios() {
      const list = await fetchReplayScenarios();
      setScenarios(list);
      if (list.length > 0) {
        loadScenario(list[0].id);
      }
    }
    initScenarios();
  }, []);

  // Poll alarm status every 2 seconds
  useEffect(() => {
    async function updateAlarm() {
      const status = await fetchAlarmStatus();
      if (status) {
        setAlarmStatus(status);
        setIsMutedLocal(status.is_muted);
      }
    }
    updateAlarm();
    const interval = setInterval(updateAlarm, 2000);
    return () => clearInterval(interval);
  }, []);

  const loadScenario = async (id: string) => {
    setIsPlaying(false);
    if (timerRef.current) clearInterval(timerRef.current);
    setSelectedScenarioId(id);
    const data = await fetchScenarioDetails(id);
    if (data) {
      setScenario(data);
      setCurrentStepIndex(0);
      setCurrentStep(data.steps[0]);
    }
  };

  // Step progression handler
  const goToStep = useCallback(async (index: number) => {
    if (!scenario || index < 0 || index >= scenario.steps.length) return;
    setCurrentStepIndex(index);
    
    // Evaluate via backend API to trigger risk calculation and MQTT alert if High/Critical
    const evaluated = await evaluateReplayStep(scenario.id, index);
    if (evaluated) {
      setCurrentStep(evaluated);
      if (evaluated.triggered_alert) {
        const logEntry = `[${new Date().toLocaleTimeString()}] MQTT PUB ${evaluated.triggered_alert.mqtt_topic}: ${evaluated.triggered_alert.alert_id} (Score: ${evaluated.risk_assessment.risk_score})`;
        setMqttLogs((prev) => [logEntry, ...prev].slice(0, 8));
      }
    } else {
      setCurrentStep(scenario.steps[index]);
    }
  }, [scenario]);

  // Audio synthesis for physical alarm buzzer sound in browser
  const playBuzzerTone = (freq: number, duration: number) => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Audio context policy fallback
    }
  };

  // Drive audio siren based on risk level
  useEffect(() => {
    if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);

    if (currentStep && !isMutedLocal) {
      const level = currentStep.risk_assessment.risk_level;
      if (level === "CRITICAL") {
        audioIntervalRef.current = setInterval(() => {
          playBuzzerTone(920, 0.12);
        }, 220);
      } else if (level === "HIGH") {
        audioIntervalRef.current = setInterval(() => {
          playBuzzerTone(750, 0.2);
        }, 800);
      }
    }

    return () => {
      if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
    };
  }, [currentStep, isMutedLocal]);

  // Automatic playback loop
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);

    if (isPlaying && scenario) {
      const stepDuration = playbackSpeed === 2 ? 1400 : 2600;
      timerRef.current = setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev + 1 < scenario.steps.length) {
            const nextIdx = prev + 1;
            goToStep(nextIdx);
            return nextIdx;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, stepDuration);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, scenario, playbackSpeed, goToStep]);

  const handleTogglePlay = () => {
    if (currentStepIndex >= (scenario?.steps.length || 0) - 1) {
      // Restart if at end
      goToStep(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setIsPlaying(false);
    goToStep(0);
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    if (scenario && currentStepIndex + 1 < scenario.steps.length) {
      goToStep(currentStepIndex + 1);
    }
  };

  const handleAcknowledge = async () => {
    if (currentStep?.triggered_alert) {
      await acknowledgeAlert(currentStep.triggered_alert.alert_id);
    }
    setIsMutedLocal(true);
    setMqttLogs((prev) => [
      `[${new Date().toLocaleTimeString()}] MQTT PUB ner/alerts/ack (Muted by operator)`,
      ...prev,
    ].slice(0, 8));
  };

  const riskScore = currentStep?.risk_assessment.risk_score || 0;
  const riskLevel = currentStep?.risk_assessment.risk_level || "LOW";

  const getRiskColor = (level: string) => {
    switch (level) {
      case "CRITICAL": return "text-red-600 bg-red-500/10 border-red-500/30";
      case "HIGH": return "text-amber-600 bg-amber-500/10 border-amber-200";
      case "MODERATE": return "text-yellow-600 bg-yellow-500/10 border-yellow-500/30";
      default: return "text-green-600 bg-green-50 border-emerald-500/30";
    }
  };

  const getRiskBadgeColor = (level: string) => {
    switch (level) {
      case "CRITICAL": return "bg-red-600 text-white";
      case "HIGH": return "bg-amber-600 text-white";
      case "MODERATE": return "bg-yellow-600 text-white";
      default: return "bg-emerald-600 text-white";
    }
  };

  return (
    <div className="bg-surface border border-surface-border rounded-lg p-5 space-y-6">
      
      {/* 1. Header & Scenario Selection Bar */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-surface-border/60 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-wide">
                Historical Event Replay & Multi-Source Early Warning Demo
              </h2>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/30 rounded">
                SIH Phase 3 Demo
              </span>
            </div>
            <p className="text-xs text-gray-500 font-medium">
              Counterfactual simulation showing multi-signal data fusion and physical WiFi alarm activation
            </p>
          </div>
        </div>

        {/* Provenance Pill */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-gray-300 text-xs font-mono">
          <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="text-gray-600">
            Data Provenance:{" "}
            <strong className="text-amber-300">SIMULATED / RECONSTRUCTED DEMO DATA</strong>
          </span>
        </div>
      </div>

      {/* 2. Scenario Picker & Replay Control Toolbar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white/60 border border-surface-border p-3.5 rounded-lg">
        
        {/* Scenario Select */}
        <div className="lg:col-span-6 flex flex-col sm:flex-row items-start sm:items-center gap-2">
          <label className="text-xs font-mono text-gray-500 shrink-0">Select Disaster Event:</label>
          <select
            value={selectedScenarioId}
            onChange={(e) => loadScenario(e.target.value)}
            className="w-full bg-surface border border-surface-border text-gray-700 text-xs rounded px-3 py-1.5 focus:outline-none focus:border-teal-500 font-mono"
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.region.split("—")[0]})
              </option>
            ))}
          </select>
        </div>

        {/* Playback Buttons */}
        <div className="lg:col-span-6 flex items-center justify-end gap-2 flex-wrap">
          <button
            onClick={handleTogglePlay}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold tracking-wide transition-all ${
              isPlaying
                ? "bg-amber-600 hover:bg-amber-500 text-white"
                : "bg-teal-600 hover:bg-teal-500 text-white shadow-sm shadow-teal-900/30"
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? "PAUSE REPLAY" : "START REPLAY"}</span>
          </button>

          <button
            onClick={handleStepForward}
            disabled={isPlaying}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-surface border border-surface-border hover:bg-surface-raised text-gray-600 text-xs font-mono disabled:opacity-50"
            title="Step forward one timeline slice"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>STEP</span>
          </button>

          <button
            onClick={handleReset}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-surface border border-surface-border hover:bg-surface-raised text-gray-500 hover:text-gray-700 text-xs font-mono"
            title="Reset to T-48h baseline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>RESET</span>
          </button>

          {/* Speed Toggle */}
          <div className="flex items-center rounded border border-surface-border bg-surface text-[11px] font-mono overflow-hidden ml-2">
            <button
              onClick={() => setPlaybackSpeed(1)}
              className={`px-2 py-1 ${playbackSpeed === 1 ? "bg-teal-600 text-white" : "text-gray-500"}`}
            >
              1x
            </button>
            <button
              onClick={() => setPlaybackSpeed(2)}
              className={`px-2 py-1 border-l border-surface-border ${playbackSpeed === 2 ? "bg-teal-600 text-white" : "text-gray-500"}`}
            >
              2x
            </button>
          </div>
        </div>
      </div>

      {/* 3. Interactive Chronological Timeline Stepper */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs font-mono text-gray-500">
          <span className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-teal-400" />
            Chronological Timeline: <strong className="text-white">{currentStep?.time_offset}</strong> — {currentStep?.label}
          </span>
          <span>{currentStep?.authentic_context.historical_event_date}</span>
        </div>

        {/* Stepper Dots & Progress Line */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 pt-1">
          {scenario?.steps.map((st, idx) => {
            const isCurrent = idx === currentStepIndex;
            const isPast = idx < currentStepIndex;
            const stepSev = st.risk_assessment.risk_level;
            
            return (
              <button
                key={idx}
                onClick={() => {
                  setIsPlaying(false);
                  goToStep(idx);
                }}
                className={`p-2 rounded border text-left transition-all ${
                  isCurrent
                    ? "border-teal-400 bg-teal-500/20 shadow-md ring-1 ring-teal-400/50"
                    : isPast
                    ? "border-gray-300 bg-white/80 text-gray-500 hover:border-gray-300"
                    : "border-gray-100 bg-gray-50/40 text-gray-400 hover:border-gray-300"
                }`}
              >
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className={isCurrent ? "font-bold text-teal-300" : "text-gray-500"}>
                    {st.time_offset}
                  </span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      stepSev === "CRITICAL"
                        ? "bg-red-500 animate-pulse"
                        : stepSev === "HIGH"
                        ? "bg-amber-500"
                        : stepSev === "MODERATE"
                        ? "bg-yellow-500"
                        : "bg-green-500"
                    }`}
                  />
                </div>
                <div className="text-[11px] font-medium text-gray-700 truncate mt-1">
                  {st.label.split("—")[0]}
                </div>
                <div className="text-[9px] font-mono text-gray-500 mt-0.5">
                  Score: {st.risk_assessment.risk_score}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Three-Column Main Analysis View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
        
        {/* Column 1: Multi-Source Ingestion Streams (Input Signals) */}
        <div className="lg:col-span-4 bg-white/70 border border-surface-border rounded-lg p-4 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-surface-border pb-2.5 mb-3">
              <span className="text-xs font-bold text-gray-600 font-medium text-gray-400 flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-sky-400" />
                1. Multi-Source Signals
              </span>
              <span className="text-[10px] font-mono bg-sky-500/10 text-sky-400 px-1.5 py-0.5 rounded border border-sky-500/20">
                Input Fusion
              </span>
            </div>

            {/* Authentic Meteorological Observations */}
            <div className="space-y-2 mb-3">
              <div className="text-[11px] font-mono text-gray-500 font-semibold flex items-center justify-between">
                <span>Authentic Meteorological Ground Truth:</span>
                <span className="text-green-600 text-[9px] px-1 bg-green-50 rounded">VERIFIED</span>
              </div>
              <div className="p-2.5 rounded bg-surface border border-surface-border space-y-1.5 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-gray-500">Station / Agency:</span>
                  <span className="text-gray-700 text-right truncate max-w-[170px]">{currentStep?.authentic_context.reporting_agency}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">24h Rainfall:</span>
                  <span className="text-sky-300 font-bold">{currentStep?.authentic_context.recorded_rainfall_mm_24h} mm</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Storm Total:</span>
                  <span className="text-teal-300 font-bold">{currentStep?.authentic_context.recorded_cumulative_rain_mm} mm</span>
                </div>
              </div>
            </div>

            {/* Reconstructed Counterfactual In-situ IoT Telemetry */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono text-gray-500 font-semibold flex items-center justify-between">
                <span>In-Situ Geotechnical Sensors:</span>
                <span className="text-amber-600 text-[9px] px-1 bg-amber-500/10 rounded">RECONSTRUCTED</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2 rounded bg-surface border border-surface-border">
                  <span className="text-gray-500 text-[10px] block">1h Rain Rate</span>
                  <span className="text-sky-300 font-bold text-sm">
                    {currentStep?.reconstructed_telemetry.rainfall_1h_mm.toFixed(1)} <span className="text-[10px] text-gray-500">mm/h</span>
                  </span>
                </div>

                <div className="p-2 rounded bg-surface border border-surface-border">
                  <span className="text-gray-500 text-[10px] block">Soil Moisture</span>
                  <span className="text-emerald-300 font-bold text-sm">
                    {currentStep?.reconstructed_telemetry.soil_moisture_pct.toFixed(1)} <span className="text-[10px] text-gray-500">%</span>
                  </span>
                </div>

                <div className="p-2 rounded bg-surface border border-surface-border">
                  <span className="text-gray-500 text-[10px] block">Pore Pressure</span>
                  <span className="text-amber-300 font-bold text-sm">
                    {currentStep?.reconstructed_telemetry.pore_pressure_kpa.toFixed(1)} <span className="text-[10px] text-gray-500">kPa</span>
                  </span>
                </div>

                <div className="p-2 rounded bg-surface border border-surface-border">
                  <span className="text-gray-500 text-[10px] block">Displacement</span>
                  <span className="text-red-300 font-bold text-sm">
                    {currentStep?.reconstructed_telemetry.ground_movement_mm.toFixed(1)} <span className="text-[10px] text-gray-500">mm</span>
                  </span>
                </div>

                <div className="p-2 rounded bg-surface border border-surface-border">
                  <span className="text-gray-500 text-[10px] block">Borehole Tilt</span>
                  <span className="text-purple-300 font-bold text-sm">
                    {currentStep?.reconstructed_telemetry.tilt_deg.toFixed(1)} <span className="text-[10px] text-gray-500">deg</span>
                  </span>
                </div>

                <div className="p-2 rounded bg-surface border border-surface-border">
                  <span className="text-gray-500 text-[10px] block">InSAR Creep</span>
                  <span className="text-indigo-300 font-bold text-sm">
                    {currentStep?.reconstructed_telemetry.insar_velocity_mm_yr.toFixed(1)} <span className="text-[10px] text-gray-500">mm/y</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-surface-border/50 text-[10px] font-mono text-gray-500">
            Anchor: {currentStep?.authentic_context.verified_timeline_anchor}
          </div>
        </div>

        {/* Column 2: Deterministic Multi-Source Risk Engine & Contributing Factors */}
        <div className="lg:col-span-5 bg-white/70 border border-surface-border rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-surface-border pb-2.5">
            <span className="text-xs font-bold text-gray-600 font-medium text-gray-400 flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-teal-400" />
              2. Deterministic Risk Engine
            </span>
            <span className="text-[10px] font-mono bg-teal-500/10 text-teal-400 px-1.5 py-0.5 rounded border border-teal-500/20">
              Multi-Source Agreement: High
            </span>
          </div>

          {/* Big Risk Score Gauge */}
          <div className={`p-4 rounded-lg border ${getRiskColor(riskLevel)} flex items-center justify-between`}>
            <div>
              <span className="text-[10px] font-medium tracking-widest text-gray-500 block mb-0.5">
                Current Risk Score
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black font-mono">{riskScore}</span>
                <span className="text-xs font-mono text-gray-500">/ 100</span>
              </div>
              <span className="text-[11px] font-mono font-medium block mt-1">
                Trend: <strong className="text-white">{currentStep?.risk_assessment.trend}</strong>
              </span>
            </div>

            <div className="text-right">
              <span className={`inline-block px-3 py-1 rounded text-xs font-bold font-mono tracking-wider ${getRiskBadgeColor(riskLevel)}`}>
                {riskLevel} RISK
              </span>
              <span className="text-[10px] font-mono text-gray-500 block mt-1">
                Physics-Informed Index
              </span>
            </div>
          </div>

          {/* Top Contributing Factors Breakdown */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-gray-600 font-medium text-gray-400 flex justify-between">
              <span>Top Contributing Drivers</span>
              <span className="text-[10px] font-mono text-gray-500">Weight %</span>
            </div>

            <div className="space-y-2">
              {currentStep?.risk_assessment.contributing_factors.map((f, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-600 truncate max-w-[240px]">{f.factor_name}</span>
                    <span className="text-teal-300 font-bold">{f.weight_pct}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        f.severity === "CRITICAL"
                          ? "bg-red-500"
                          : f.severity === "HIGH"
                          ? "bg-amber-500"
                          : f.severity === "MODERATE"
                          ? "bg-yellow-500"
                          : "bg-teal-500"
                      }`}
                      style={{ width: `${Math.min(100, f.weight_pct)}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-gray-500 font-mono">
                    {f.description}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Advisory Bulletin */}
          <div className="p-3 rounded bg-surface border border-surface-border text-xs font-mono space-y-1.5">
            <div className="flex items-center gap-1.5 text-amber-600 font-bold">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>SOP Response Protocol:</span>
            </div>
            <p className="text-gray-600 font-medium">
              {currentStep?.triggered_alert?.recommended_response || "Continue routine geotechnical surveillance."}
            </p>
            {currentStep?.triggered_alert?.affected_infrastructure && currentStep.triggered_alert.affected_infrastructure.length > 0 && (
              <div className="pt-1 text-[11px] text-gray-500 border-t border-surface-border/40">
                <strong className="text-red-600">At-Risk Sectors:</strong> {currentStep.triggered_alert.affected_infrastructure.join(", ")}
              </div>
            )}
          </div>
        </div>

        {/* Column 3: WiFi / ESP32 Physical & Virtual Alarm Hub */}
        <div className="lg:col-span-3 bg-white/70 border border-surface-border rounded-lg p-4 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-surface-border pb-2.5 mb-3">
              <span className="text-xs font-bold text-gray-600 font-medium text-gray-400 flex items-center gap-2">
                <Wifi className="w-3.5 h-3.5 text-amber-600" />
                3. Alarm Hub
              </span>
              
              {/* Hardware Detection Badge */}
              {alarmStatus?.physical_esp32_connected ? (
                <span className="text-[10px] font-mono bg-green-50 text-green-600 px-1.5 py-0.5 rounded border border-green-200 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span>
                  PHYSICAL ESP32
                </span>
              ) : (
                <span className="text-[10px] font-mono bg-yellow-500/10 text-yellow-600 px-1.5 py-0.5 rounded border border-yellow-200">
                  VIRTUAL ALARM
                </span>
              )}
            </div>

            {/* Visual Hardware Chassis Indicator */}
            <div className="p-3.5 rounded-lg bg-surface border border-surface-border text-center space-y-3">
              <div className="flex justify-center items-center gap-4">
                {/* Green LED */}
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-4 h-4 rounded-full border ${
                    riskLevel === "LOW" ? "bg-green-500 border-emerald-300 shadow-sm shadow-emerald-500/50" : "bg-gray-100 border-gray-300"
                  }`} />
                  <span className="text-[9px] font-mono text-gray-500">LOW</span>
                </div>

                {/* Yellow LED */}
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-4 h-4 rounded-full border ${
                    riskLevel === "MODERATE" ? "bg-yellow-400 border-yellow-200 shadow-sm shadow-yellow-400/50" : "bg-gray-100 border-gray-300"
                  }`} />
                  <span className="text-[9px] font-mono text-gray-500">MOD</span>
                </div>

                {/* Red LED */}
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-4 h-4 rounded-full border ${
                    riskLevel === "CRITICAL"
                      ? "bg-red-600 border-red-300 shadow-sm shadow-red-500/80 animate-pulse"
                      : riskLevel === "HIGH"
                      ? "bg-amber-500 border-amber-300 shadow-sm shadow-amber-500/50"
                      : "bg-gray-100 border-gray-300"
                  }`} />
                  <span className="text-[9px] font-mono text-gray-500">HIGH/CRIT</span>
                </div>

                {/* Acoustic Siren Speaker */}
                <div className="flex flex-col items-center gap-1 pl-2 border-l border-surface-border">
                  <div className={`p-1.5 rounded-full ${
                    (riskLevel === "CRITICAL" || riskLevel === "HIGH") && !isMutedLocal
                      ? "bg-red-50 text-red-600 animate-bounce"
                      : "bg-gray-100 text-gray-400"
                  }`}>
                    {isMutedLocal ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </div>
                  <span className="text-[9px] font-mono text-gray-500">BUZZER</span>
                </div>
              </div>

              <div className="text-[11px] font-mono">
                Status:{" "}
                <strong className={
                  riskLevel === "CRITICAL" ? "text-red-600" :
                  riskLevel === "HIGH" ? "text-amber-600" : "text-gray-600"
                }>
                  {alarmStatus?.current_alarm_state || "IDLE"}
                </strong>
                {isMutedLocal && (
                  <span className="ml-1 text-gray-500">(Muted)</span>
                )}
              </div>

              {/* Mute Button */}
              <button
                onClick={handleAcknowledge}
                disabled={isMutedLocal || (riskLevel !== "HIGH" && riskLevel !== "CRITICAL")}
                className={`w-full py-1.5 px-3 rounded text-xs font-mono font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  isMutedLocal || (riskLevel !== "HIGH" && riskLevel !== "CRITICAL")
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : "bg-red-600 hover:bg-red-500 text-white shadow-sm shadow-red-950/40"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isMutedLocal ? "ALARM ACKNOWLEDGED" : "ACKNOWLEDGE / MUTE"}</span>
              </button>
            </div>

            {/* Live MQTT Event Feed */}
            <div className="mt-3 space-y-1.5">
              <div className="flex justify-between items-center text-[10px] font-mono text-gray-500">
                <span className="flex items-center gap-1">
                  <Radio className="w-3 h-3 text-sky-400" />
                  MQTT Alert Stream:
                </span>
                <span className="text-gray-500">port 1883</span>
              </div>
              <div className="p-2 rounded bg-black/70 border border-gray-200 font-mono text-[10px] text-gray-600 space-y-1 h-[88px] overflow-y-auto">
                {mqttLogs.length > 0 ? (
                  mqttLogs.map((lg, i) => (
                    <div key={i} className="truncate text-teal-400/90">
                      {lg}
                    </div>
                  ))
                ) : (
                  <div className="text-gray-500 italic">Listening on ner/alerts/# ...</div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-surface-border/50 text-[10px] font-mono text-gray-500">
            Dispatches to: <code className="text-gray-600">ner/alerts/{riskLevel}</code>
          </div>
        </div>

      </div>

    </div>
  );
};
