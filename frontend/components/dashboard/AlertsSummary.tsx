"use client";

import React, { useState } from "react";
import { useDashboard, PilotLocationKey } from "./DashboardContext";
import { acknowledgeAlert } from "../../lib/api";
import {
  Bell,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Volume2,
  VolumeX,
  Clock,
  MapPin,
  ChevronRight,
  ExternalLink,
} from "lucide-react";

export const AlertsSummary: React.FC = () => {
  const {
    riskSummary,
    selectedLocation,
    setSelectedLocation,
    alarmStatus,
    openTechnicalDrawerWithTab,
    refreshAll,
  } = useDashboard();

  const [ackLoading, setAckLoading] = useState(false);

  const handleAcknowledge = async () => {
    setAckLoading(true);
    try {
      await acknowledgeAlert("OPERATOR_DISPATCH");
      await refreshAll();
    } catch (e) {
      console.error("Failed to acknowledge alarm", e);
    } finally {
      setAckLoading(false);
    }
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

  // Compile active warnings from riskSummary locations
  const activeAlerts = (riskSummary?.locations || [])
    .filter((loc) => loc.risk_score >= 50 || loc.risk_level === "HIGH" || loc.risk_level === "CRITICAL")
    .sort((a, b) => b.risk_score - a.risk_score);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-md bg-gray-100 text-rose-400 border border-gray-300">
            <Bell className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-gray-900 font-medium">
              Early Warnings & Alerts
            </h3>
            <p className="text-[11px] text-gray-500 font-mono">
              Operational alert feed & physical WiFi alarm link
            </p>
          </div>
        </div>

        {/* Alarm Siren / Acknowledge State */}
        {(alarmStatus?.virtual_alarm_active ||
          alarmStatus?.current_alarm_state === "HIGH_ALERT" ||
          alarmStatus?.current_alarm_state === "CRITICAL_ALARM") && (
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-rose-950 text-rose-300 border border-rose-600 flex items-center gap-1.5 animate-pulse">
              <Volume2 className="w-3.5 h-3.5" />
              <span>SIREN ACTIVE</span>
            </span>
            <button
              onClick={handleAcknowledge}
              disabled={ackLoading}
              className="px-2.5 py-1 text-xs font-semibold rounded bg-rose-700 hover:bg-rose-600 text-white transition-colors shadow-sm"
            >
              {ackLoading ? "Silencing..." : "Acknowledge"}
            </button>
          </div>
        )}
      </div>

      {/* Alert Feed List */}
      <div className="space-y-2">
        {activeAlerts.length === 0 ? (
          <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span>No critical early warnings active across North East monitoring corridor.</span>
            </div>
            <span className="text-[10px] font-mono text-gray-400">Normal Baseline</span>
          </div>
        ) : (
          activeAlerts.map((alert) => {
            const locKey = alert.location.toLowerCase() as PilotLocationKey;
            const isSelected = selectedLocation === locKey;

            return (
              <div
                key={alert.location}
                onClick={() => setSelectedLocation(locKey)}
                className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                  isSelected
                    ? "bg-gray-100/90 border-cyan-500/70 shadow-sm"
                    : "bg-gray-50 border-gray-200/90 hover:border-gray-300"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${getSeverityBadgeClass(
                      alert.risk_level
                    )}`}
                  >
                    {alert.risk_level}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                      <span>{alert.location}</span>
                      <span className="text-gray-500 font-mono font-normal">Score: {alert.risk_score}/100</span>
                    </div>
                    <div className="text-[10px] font-mono text-gray-500 flex items-center gap-2 mt-0.5">
                      <span className="capitalize">{alert.trend.toLowerCase().replace("_", " ")}</span>
                      <span>•</span>
                      <span>{alert.top_contributing_factors[0]?.name || "Elevated Hazard"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-gray-500 text-xs font-mono">
                  <span className="text-[10px] text-gray-400">Live Assessment</span>
                  <ChevronRight className={`w-4 h-4 ${isSelected ? "text-accent" : "text-gray-400"}`} />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Hardware / ESP32 Status Line */}
      <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500 font-mono">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Physical ESP32 Alarm Link: </span>
          <span className="text-gray-600 font-semibold">
            {alarmStatus?.virtual_alarm_active
              ? "TRIGGERED (CRITICAL/HIGH)"
              : alarmStatus?.physical_esp32_connected
              ? "CONNECTED (STANDBY)"
              : "STANDBY (MONITORING)"}
          </span>
        </div>

        <button
          onClick={() => openTechnicalDrawerWithTab("telemetry")}
          className="text-accent hover:text-accent hover:underline flex items-center gap-1"
        >
          <span>Telemetry Stream</span>
          <ChevronRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
