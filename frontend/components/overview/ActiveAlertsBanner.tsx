"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ShieldCheck, ArrowRight, Volume2, ShieldAlert } from "lucide-react";
import { useDashboard } from "../dashboard/DashboardContext";

export const ActiveAlertsBanner: React.FC = () => {
  const { activeAlerts, alarmStatus } = useDashboard();

  const isAlarmTriggered =
    alarmStatus?.current_alarm_state === "HIGH_ALERT" ||
    alarmStatus?.current_alarm_state === "CRITICAL_ALARM" ||
    activeAlerts.some((a) => a.severity === "CRITICAL" || a.severity === "HIGH");

  const criticalCount = activeAlerts.filter((a) => a.severity === "CRITICAL").length;
  const highCount = activeAlerts.filter((a) => a.severity === "HIGH").length;

  if (activeAlerts.length === 0) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-white/60 border border-gray-200 rounded-lg text-xs">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded-full bg-green-50 text-green-600 border border-green-200 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-gray-700">
                0 ACTIVE EMERGENCY ALERTS
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-green-50 text-green-600 border border-green-200">
                ALL SECTORS NOMINAL
              </span>
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5 font-sans">
              Continuous 15s multi-source risk fusion surveillance active across Guwahati, Shillong, and Tawang.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-[10px] font-mono text-gray-400 hidden md:inline">
            Prototype Early Warning System
          </span>
          <Link
            href="/alerts"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-gray-100 hover:bg-gray-100 text-gray-600 hover:text-white font-mono text-[11px] border border-gray-300 transition-colors"
          >
            <span>Alert History</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`p-4 rounded-lg border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
        criticalCount > 0
          ? "bg-red-950/40 border-red-500/50 shadow-sm shadow-red-950/30"
          : "bg-amber-950/30 border-amber-500/40 shadow-sm shadow-amber-950/20"
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`p-2.5 rounded-lg border shrink-0 mt-0.5 ${
            criticalCount > 0
              ? "bg-red-50 border-red-200 text-red-600 animate-pulse"
              : "bg-amber-50 border-amber-500/40 text-amber-600"
          }`}
        >
          {criticalCount > 0 ? (
            <Volume2 className="w-5 h-5" />
          ) : (
            <AlertTriangle className="w-5 h-5" />
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-mono text-xs font-black font-medium text-gray-400 px-2 py-0.5 rounded border ${
                criticalCount > 0
                  ? "bg-red-500/30 text-red-300 border-red-400"
                  : "bg-amber-500/30 text-amber-300 border-amber-400"
              }`}
            >
              {criticalCount > 0 ? "CRITICAL EMERGENCY" : "HIGH HAZARD WARNING"}
            </span>
            <span className="font-mono text-xs font-bold text-gray-900">
              {activeAlerts.length} Active {activeAlerts.length === 1 ? "Alert" : "Alerts"} Pending
            </span>
            <span className="text-[10px] font-mono text-gray-500">
              ({criticalCount} Critical, {highCount} High)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {activeAlerts.slice(0, 3).map((alt) => {
              const locName = typeof alt.location === "string"
                ? alt.location
                : alt.location?.name || "Sector";
              return (
                <span
                  key={alt.alert_id}
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2 py-0.5 rounded bg-white/80 border border-gray-300 text-gray-700"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      alt.severity === "CRITICAL" ? "bg-red-500 animate-ping" : "bg-amber-400"
                    }`}
                  />
                  <span className="font-semibold">{locName}</span>
                  <span className="text-gray-500 text-[10px]">
                    ({alt.risk_score != null ? `${alt.risk_score.toFixed(0)}/100` : alt.severity})
                  </span>
                </span>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-[10px] font-mono text-gray-500 pt-0.5">
            <span>
              Virtual Siren:{" "}
              <strong className={isAlarmTriggered ? "text-red-600" : "text-green-600"}>
                {isAlarmTriggered ? "BROADCASTING" : "STANDBY"}
              </strong>
            </span>
            <span>•</span>
            <span>
              ESP32 Hardware Siren:{" "}
              <strong className={alarmStatus?.physical_esp32_connected ? "text-green-600" : "text-gray-500"}>
                {alarmStatus?.physical_esp32_connected ? "ONLINE" : "OFFLINE (DEMO MODE)"}
              </strong>
            </span>
          </div>
        </div>
      </div>

      <div className="flex sm:flex-col items-end justify-between sm:justify-center gap-2 shrink-0 border-t sm:border-t-0 border-gray-200 pt-2 sm:pt-0">
        <Link
          href="/alerts"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-red-600 hover:bg-red-500 text-white font-mono text-xs font-semibold shadow transition-colors"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Open Alert Center</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <span className="text-[9px] font-mono text-gray-500 text-right">
          Prototype Early Warning
        </span>
      </div>
    </div>
  );
};
