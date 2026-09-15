"use client";

import React, { useState, useEffect } from "react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "./DashboardContext";
import {
  ShieldAlert,
  Radio,
  Sliders,
  History,
  FileCode,
  Clock,
  MapPin,
  RefreshCw,
} from "lucide-react";

export const GlobalHeader: React.FC = () => {
  const {
    selectedLocation,
    setSelectedLocation,
    riskSummary,
    isWsConnected,
    isTelemetryStale,
    setWhatIfOpen,
    setHistoricalReplayOpen,
    openTechnicalDrawerWithTab,
    refreshAll,
    riskLoading,
  } = useDashboard();

  const [timeStr, setTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }) + " IST"
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const getDotColor = (severity?: string) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-rose-500";
      case "HIGH":
        return "bg-amber-500";
      case "MODERATE":
        return "bg-yellow-400";
      case "LOW":
        return "bg-emerald-400";
      default:
        return "bg-gray-400";
    }
  };

  return (
    <header className="border-b border-gray-200 bg-gray-50/95 backdrop-blur sticky top-0 z-40">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Left: Branding & Core Mission */}
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-white border border-gray-200 text-accent shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-cyan-950 text-accent border border-cyan-800">
                SIH26001
              </span>
              <h1 className="text-sm sm:text-base font-bold text-gray-900 tracking-tight">
                AI-Based Landslide Early Warning & Risk Monitoring
              </h1>
            </div>
            <p className="text-[11px] text-gray-500 font-mono">
              Geospatial Command Center • North Eastern Region (NER) Pilot Corridor
            </p>
          </div>
        </div>

        {/* Center: Location Quick-Switcher with live risk dot */}
        <div className="flex items-center bg-white border border-gray-200 p-1 rounded-lg gap-1">
          {(Object.keys(PILOT_LOCATIONS) as PilotLocationKey[]).map((key) => {
            const loc = PILOT_LOCATIONS[key];
            const isSelected = selectedLocation === key;
            const rec = riskSummary?.locations.find((l) => l.location.toLowerCase() === key);
            return (
              <button
                key={key}
                onClick={() => setSelectedLocation(key)}
                className={`flex items-center gap-2 px-3 py-1 rounded text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-gray-100 text-cyan-200 border border-gray-300 shadow-sm"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${getDotColor(rec?.risk_level)}`} />
                <span>{loc.name}</span>
                {rec && (
                  <span className="font-mono text-[10px] text-gray-500 font-semibold">
                    {rec.risk_score}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Operational Status & Global Tools */}
        <div className="flex items-center gap-2 text-xs font-mono">
          {/* Telemetry Stream Pill */}
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] ${
              isWsConnected && !isTelemetryStale
                ? "bg-emerald-950/60 border-emerald-800/80 text-emerald-300"
                : isTelemetryStale
                ? "bg-amber-950/60 border-amber-800/80 text-amber-300"
                : "bg-white border-gray-200 text-gray-500"
            }`}
          >
            <Radio className={`w-3 h-3 ${isWsConnected && !isTelemetryStale ? "animate-pulse" : ""}`} />
            <span>
              {isWsConnected ? (isTelemetryStale ? "STALE TELEMETRY" : "LIVE STREAM") : "WS OFFLINE"}
            </span>
          </div>

          {/* Clock */}
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-white border border-gray-200 rounded text-gray-500 text-[11px]">
            <Clock className="w-3 h-3" />
            <span>{timeStr || "Loading..."}</span>
          </div>

          {/* Modal / Action Buttons */}
          <button
            id="btn-what-if"
            onClick={() => setWhatIfOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-800 text-indigo-200 transition-colors"
            title="Open Counterfactual What-If Scenario Simulator"
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden md:inline">What-If</span>
          </button>

          <button
            id="btn-historical-replay"
            onClick={() => setHistoricalReplayOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white hover:bg-gray-100 border border-gray-200 text-gray-600 transition-colors"
            title="Open Historical Event Replay Lab"
          >
            <History className="w-3.5 h-3.5 text-gray-500" />
            <span className="hidden md:inline">Replay</span>
          </button>

          <button
            id="btn-technical-data"
            onClick={() => openTechnicalDrawerWithTab("telemetry")}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white hover:bg-gray-100 border border-gray-200 text-gray-600 transition-colors"
            title="Open Technical Data & Provenance Drawer"
          >
            <FileCode className="w-3.5 h-3.5 text-gray-500" />
            <span className="hidden md:inline">Data</span>
          </button>

          <button
            id="btn-refresh-all"
            onClick={refreshAll}
            disabled={riskLoading}
            className="p-1 rounded bg-white hover:bg-gray-100 border border-gray-200 text-gray-500 hover:text-gray-700 transition-colors"
            title="Refresh All System Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${riskLoading ? "animate-spin text-accent" : ""}`} />
          </button>
        </div>
      </div>
    </header>
  );
};
