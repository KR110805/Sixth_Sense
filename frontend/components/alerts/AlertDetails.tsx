"use client";

import React, { useState } from "react";
import { AlertRecord } from "./AlertTable";
import {
  ShieldAlert,
  Building2,
  CheckCircle2,
  X,
  Gauge,
  Layers,
  Radio,
  ArrowUpRight,
  Database,
  HelpCircle,
} from "lucide-react";

export const AlertDetails: React.FC<{
  alert: AlertRecord | null;
  onClose?: () => void;
}> = ({ alert, onClose }) => {
  const [showRawJson, setShowRawJson] = useState(false);

  if (!alert) {
    return (
      <div className="w-80 bg-white border border-gray-200 rounded p-6 text-xs font-mono text-gray-500 flex flex-col items-center justify-center h-full text-center">
        <ShieldAlert className="w-10 h-10 text-gray-600 mb-3" />
        <span className="font-semibold text-gray-600">Select an Incident</span>
        <span className="text-[11px] text-gray-400 mt-1">
          Click any active alert or historical incident in the table to inspect multi-source risk fusion evidence.
        </span>
      </div>
    );
  }

  const getSeverityStyle = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "bg-red-50 text-red-600 border-red-200 font-bold";
      case "HIGH":
        return "bg-amber-50 text-amber-600 border-amber-200 font-semibold";
      case "MODERATE":
        return "bg-yellow-50 text-yellow-600 border-yellow-200";
      case "LOW":
      default:
        return "bg-green-500/15 text-green-600 border-green-200";
    }
  };

  return (
    <div className="w-80 sm:w-96 bg-white border border-gray-200 rounded p-4 flex flex-col justify-between h-full shrink-0 text-xs overflow-y-auto">
      <div className="space-y-4">
        {/* Header */}
        <div className="border-b border-gray-200 pb-3 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-gray-500 font-medium text-gray-400">
              <span>Incident Detail</span>
              <span>•</span>
              <span className="text-accent font-bold">{alert.id}</span>
            </div>
            <h3 className="text-base font-bold text-gray-900 uppercase tracking-tight mt-0.5">
              {alert.location}
            </h3>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded text-gray-500 hover:text-gray-700 hover:bg-gray-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Two-Phase Alert Banner */}
        {(alert.severity === "CRITICAL") ? (
          <div className="p-3 bg-red-50 border-2 border-red-300 rounded space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-red-600 text-[20px] animate-pulse">crisis_alert</span>
                <span className="text-[12px] font-bold text-red-700 uppercase tracking-wider">Phase 2: HIGH ALERT</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-600 text-white animate-pulse">SIREN ACTIVE</span>
            </div>
            <p className="text-[11px] text-red-700 leading-tight">Full escalation protocol active. Physical siren and mobile push notifications dispatched.</p>
          </div>
        ) : alert.severity === "HIGH" ? (
          <div className="p-3 bg-amber-50 border-2 border-amber-300 rounded space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-600 text-[20px]">warning</span>
                <span className="text-[12px] font-bold text-amber-700 uppercase tracking-wider">Phase 1: WARNING</span>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono border font-medium ${getSeverityStyle(alert.severity)}`}>{alert.severity}</span>
            </div>
            <p className="text-[11px] text-amber-700 leading-tight">Monitor the situation. Alert dispatched to operations team. Escalation criteria being evaluated.</p>
          </div>
        ) : (
          <div className="p-3 bg-gray-50 border border-gray-200 rounded flex items-center justify-between">
            <span className="text-[11px] font-mono text-gray-500 uppercase">Warning Level</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono border font-medium text-gray-400 ${getSeverityStyle(alert.severity)}`}>
              {alert.severity} HAZARD
            </span>
          </div>
        )}

        {/* Escalation Notice */}
        {alert.escalatedFrom && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded text-[11px] text-red-700 flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4 text-red-600 shrink-0" />
            <span>Escalated from previous alert: <strong>{alert.escalatedFrom}</strong></span>
          </div>
        )}

        {/* Risk Score & Data Quality Badges */}
        {(alert.riskScore != null || alert.dataQuality) && (
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 bg-gray-50 border border-gray-200 rounded">
              <span className="text-[10px] font-mono text-gray-500 uppercase flex items-center gap-1">
                <Gauge className="w-3 h-3 text-accent" />
                <span>Fused Risk</span>
              </span>
              <div className="text-base font-mono font-bold text-gray-900 mt-1">
                {alert.riskScore != null ? alert.riskScore.toFixed(1) : "N/A"}
                <span className="text-[10px] font-normal text-gray-500 ml-1">/ 100</span>
              </div>
            </div>

            <div className="p-2.5 bg-gray-50 border border-gray-200 rounded">
              <span className="text-[10px] font-mono text-gray-500 uppercase flex items-center gap-1">
                <Layers className="w-3 h-3 text-green-600" />
                <span>Quality Tier</span>
              </span>
              <div className="text-xs font-mono font-bold text-gray-700 mt-1">
                {alert.dataQuality || "FULL"}
              </div>
            </div>
          </div>
        )}

        {/* Fusion Source Availability */}
        {alert.fusionSources && (
          <div className="p-2.5 bg-gray-50 border border-gray-200 rounded space-y-1.5 font-mono text-[10px]">
            <span className="text-gray-500 font-medium text-gray-400 block font-sans text-[10px]">
              Multi-Source Input Verification
            </span>
            <div className="flex items-center justify-between text-gray-600">
              <span>Static Susceptibility (GPKG):</span>
              <span className={alert.fusionSources.susceptibility ? "text-green-600" : "text-gray-400"}>
                {alert.fusionSources.susceptibility ? "CONNECTED" : "UNAVAILABLE"}
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>RSF Early Warning ML:</span>
              <span className={alert.fusionSources.rsf ? "text-green-600" : "text-gray-400"}>
                {alert.fusionSources.rsf ? "CONNECTED" : "UNAVAILABLE"}
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-600">
              <span>Live Environment / Telemetry:</span>
              <span className={alert.fusionSources.environment ? "text-green-600" : "text-gray-400"}>
                {alert.fusionSources.environment ? "CONNECTED" : "UNAVAILABLE"}
              </span>
            </div>
          </div>
        )}

        {/* Triggered Drivers */}
        <div className="space-y-1">
          <span className="text-[10px] font-mono text-gray-500 font-medium text-gray-400">
            Trigger Reasons & Evidence
          </span>
          <div className="p-2.5 bg-gray-50 border border-gray-200 rounded text-gray-700 font-medium leading-relaxed">
            {alert.drivers && alert.drivers.length > 0 ? (
              <ul className="space-y-1 text-gray-600 list-disc list-inside">
                {alert.drivers.map((drv, i) => (
                  <li key={i} className="text-[11px] leading-snug">{drv}</li>
                ))}
              </ul>
            ) : (
              alert.trigger
            )}
          </div>
        </div>

        {/* Affected Area / Infrastructure */}
        <div className="space-y-1">
          <span className="text-[10px] font-mono text-gray-500 font-medium text-gray-400 flex items-center gap-1">
            <Building2 className="w-3 h-3 text-amber-600" />
            <span>Affected Infrastructure</span>
          </span>
          <div className="p-2.5 bg-gray-50 border border-gray-200 rounded text-gray-600 leading-relaxed text-[11px]">
            {alert.affectedInfrastructure}
          </div>
        </div>

        {/* Recommended Action */}
        <div className="space-y-1">
          <span className="text-[10px] font-mono text-amber-600 font-medium text-gray-400 flex items-center gap-1 font-semibold">
            <ShieldAlert className="w-3 h-3 text-amber-600" />
            <span>Recommended Response Protocol</span>
          </span>
          <div className="p-2.5 bg-amber-500/10 border border-amber-200 rounded text-gray-700 leading-relaxed text-[11px]">
            {alert.recommendedAction}
          </div>
        </div>

        {/* Temporal Record */}
        <div className="p-2.5 bg-gray-50/40 rounded border border-gray-200 font-mono text-[10px] text-gray-500 space-y-1">
          <div className="flex items-center justify-between">
            <span>Created Timestamp:</span>
            <span className="text-gray-600">{alert.timestamp}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Acknowledgement:</span>
            <span className={alert.acknowledged ? "text-green-600 font-semibold" : "text-amber-600"}>
              {alert.acknowledged
                ? `Yes (${alert.acknowledgedBy || "Operator"}${
                    alert.acknowledgedAt ? ` at ${alert.acknowledgedAt}` : ""
                  })`
                : "Pending Action"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Operational State:</span>
            <span className="text-amber-600 font-bold">{alert.status}</span>
          </div>
        </div>

        {/* Toggle Technical Payload */}
        <div className="pt-1">
          <button
            onClick={() => setShowRawJson(!showRawJson)}
            className="text-[10px] font-mono text-accent hover:text-accent flex items-center gap-1"
          >
            <Database className="w-3 h-3" />
            <span>{showRawJson ? "Hide Raw Payload" : "View Raw JSON Payload"}</span>
          </button>
          {showRawJson && (
            <pre className="mt-2 p-2 bg-gray-50 border border-gray-200 rounded text-[9px] font-mono text-gray-500 overflow-x-auto max-h-48">
              {JSON.stringify(alert, null, 2)}
            </pre>
          )}
        </div>
      </div>

      {/* Protocol Reference Footer */}
      <div className="border-t border-gray-200 pt-3 text-[10px] font-mono text-gray-400 space-y-1 mt-4">
        <div className="flex items-center justify-between">
          <span>MQTT Topic:</span>
          <span className="text-gray-500">ner/alerts/{alert.severity.toLowerCase()}</span>
        </div>
        <div className="text-[9px] text-gray-400">
          Prototype Early Warning System. Not certified for civil defense life-safety broadcasts.
        </div>
      </div>
    </div>
  );
};
