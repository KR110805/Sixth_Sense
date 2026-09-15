"use client";

import React from "react";
import { AlertTriangle, Radio, ShieldCheck, MapPin, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useDashboard } from "../dashboard/DashboardContext";

export const ActiveAlertSummary: React.FC = () => {
  const { riskSummary, alarmStatus } = useDashboard();

  const locations = riskSummary?.locations || [];
  const highRiskCount = locations.filter((l) => l.risk_score > 50).length;
  const isAlarmTriggered =
    alarmStatus?.current_alarm_state === "HIGH_ALERT" ||
    alarmStatus?.current_alarm_state === "CRITICAL_ALARM";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {/* 1. System Operational Status */}
      <div className="p-3 bg-white border border-gray-200 rounded flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-500 text-xs">
          <span className="font-mono text-[11px] font-medium text-gray-400">System State</span>
          <ShieldCheck className="w-4 h-4 text-green-600" />
        </div>
        <div className="mt-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            <span className="text-base font-bold text-gray-900 font-mono tracking-tight">OPERATIONAL</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-0.5">PostGIS Database + MQTT Ingestion Online</p>
        </div>
      </div>

      {/* 2. High Risk Locations */}
      <div className="p-3 bg-white border border-gray-200 rounded flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-500 text-xs">
          <span className="font-mono text-[11px] font-medium text-gray-400">High Risk Zones</span>
          <MapPin className="w-4 h-4 text-red-600" />
        </div>
        <div className="mt-2">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-red-600">{highRiskCount}</span>
            <span className="text-xs text-gray-500 font-medium">of 3 Pilot Stations</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-0.5">Shillong (63) & Tawang (68) Elevated</p>
        </div>
      </div>

      {/* 3. Active Warnings */}
      <div className="p-3 bg-white border border-gray-200 rounded flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-500 text-xs">
          <span className="font-mono text-[11px] font-medium text-gray-400">Active Alerts</span>
          <AlertTriangle className={`w-4 h-4 ${isAlarmTriggered ? "text-red-600 animate-bounce" : "text-amber-600"}`} />
        </div>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <div className="flex items-baseline gap-2">
              <span className={`text-2xl font-bold font-mono ${isAlarmTriggered ? "text-red-600" : "text-amber-600"}`}>
                {isAlarmTriggered ? "TRIGGERED" : "2 ACTIVE"}
              </span>
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5">Physical Alarm Hub Linked</p>
          </div>
          <Link
            href="/alerts"
            className="p-1 rounded text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
            title="Inspect Alerts"
          >
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* 4. Sensor Network */}
      <div className="p-3 bg-white border border-gray-200 rounded flex flex-col justify-between">
        <div className="flex items-center justify-between text-gray-500 text-xs">
          <span className="font-mono text-[11px] font-medium text-gray-400">Telemetry Network</span>
          <Radio className="w-4 h-4 text-green-600" />
        </div>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-green-600">3 / 3</span>
              <span className="text-xs text-gray-500">Nodes Active</span>
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5">100% Telemetry Availability</p>
          </div>
          <Link
            href="/sensors"
            className="p-1 rounded text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
            title="Inspect Sensors"
          >
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
