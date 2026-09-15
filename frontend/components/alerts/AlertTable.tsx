"use client";

import React, { useState, useMemo } from "react";
import {
  AlertTriangle,
  Volume2,
  VolumeX,
  CheckCircle,
  Clock,
  ShieldAlert,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Info,
} from "lucide-react";
import { useDashboard } from "../dashboard/DashboardContext";
import { AlertPayload } from "../../lib/api";

export interface AlertRecord {
  id: string;
  timestamp: string;
  location: string;
  severity: "CRITICAL" | "HIGH" | "MODERATE" | "LOW";
  trigger: string;
  status: "ACTIVE" | "WATCH" | "RESOLVED" | "ESCALATED";
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  affectedInfrastructure: string;
  recommendedAction: string;
  riskScore?: number;
  dataQuality?: string;
  fusionSources?: { susceptibility?: boolean; rsf?: boolean; environment?: boolean };
  drivers?: string[];
  escalatedFrom?: string;
  provenance?: Record<string, any>;
}

export function payloadToRecord(p: AlertPayload): AlertRecord {
  const locStr =
    typeof p.location === "string"
      ? p.location
      : p.location?.name
      ? `${p.location.name} (${p.location.district || p.location.state || ""})`
      : "North-East Sector";

  const triggerStr =
    p.drivers && p.drivers.length > 0
      ? p.drivers.join(" • ")
      : p.title || (p.risk_score != null ? `Fused Risk Score ${p.risk_score.toFixed(1)}/100` : "Multi-source threshold breach");

  const recAction =
    p.recommended_actions && p.recommended_actions.length > 0
      ? p.recommended_actions.join(" ")
      : p.severity === "CRITICAL"
      ? "IMMEDIATE EVACUATION: Sound emergency siren, notify District Disaster Management Authority (DDMA), and clear downhill transport corridors."
      : p.severity === "HIGH"
      ? "HIGH HAZARD ADVISORY: Restrict arterial slope transit, alert response teams, and maintain continuous 15s telemetry polling."
      : "Standard geotechnical surveillance and routine drainage clearance.";

  return {
    id: p.alert_id,
    timestamp: p.timestamp
      ? p.timestamp.includes("T")
        ? new Date(p.timestamp).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }) + " IST"
        : p.timestamp
      : "Just now",
    location: locStr,
    severity: p.severity,
    trigger: triggerStr,
    status: p.status || "ACTIVE",
    acknowledged: !!p.acknowledged,
    acknowledgedBy: p.acknowledged_by || undefined,
    acknowledgedAt: p.acknowledged_at || undefined,
    affectedInfrastructure:
      Array.isArray(p.affected_infrastructure)
        ? p.affected_infrastructure.join(", ")
        : p.affected_infrastructure ||
          "Critical hillside transit corridors, valley highway links, and slope residential sectors",
    recommendedAction: recAction,
    riskScore: p.risk_score,
    dataQuality: p.data_quality,
    fusionSources: p.fusion_sources,
    drivers: p.drivers,
    escalatedFrom: p.escalated_from || undefined,
    provenance: p.provenance || undefined,
  };
}

export const AlertTable: React.FC<{
  onSelectAlert: (alert: AlertRecord) => void;
  selectedAlertId?: string;
}> = ({ onSelectAlert, selectedAlertId }) => {
  const {
    alarmStatus,
    activeAlerts: rawActiveAlerts,
    allAlerts: rawAllAlerts,
    alertsLoading,
    acknowledgeAlert,
    refreshAlerts,
  } = useDashboard();

  const [acknowledgingId, setAcknowledgingId] = useState<string | null>(null);

  // Map backend AlertPayload[] to AlertRecord[]
  const activeAlerts: AlertRecord[] = useMemo(() => {
    return (rawActiveAlerts || []).map(payloadToRecord);
  }, [rawActiveAlerts]);

  const alertHistory: AlertRecord[] = useMemo(() => {
    // History contains non-active or acknowledged alerts from rawAllAlerts
    const activeIds = new Set((rawActiveAlerts || []).map((a) => a.alert_id));
    return (rawAllAlerts || [])
      .filter((a) => !activeIds.has(a.alert_id) || a.status === "RESOLVED" || a.acknowledged)
      .map(payloadToRecord);
  }, [rawAllAlerts, rawActiveAlerts]);

  const isAlarmTriggered =
    alarmStatus?.current_alarm_state === "HIGH_ALERT" ||
    alarmStatus?.current_alarm_state === "CRITICAL_ALARM" ||
    activeAlerts.some((a) => a.severity === "CRITICAL" || a.severity === "HIGH");

  const handleAcknowledge = async (alertId: string) => {
    setAcknowledgingId(alertId);
    try {
      await acknowledgeAlert(alertId, "Control Room Operator");
      await refreshAlerts();
    } catch (err) {
      console.error("Failed to acknowledge alert:", err);
    } finally {
      setAcknowledgingId(null);
    }
  };

  const getSeverityBadge = (level: string) => {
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
    <div className="space-y-4">
      {/* Disclaimer Banner */}
      <div className="p-3 bg-white/60 border border-gray-200 rounded flex items-center justify-between text-[11px] font-mono text-gray-500">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-accent shrink-0" />
          <span>
            Research / Demonstration Alert System — Integrated with Phase 4.5 Multi-Source Risk Fusion.
          </span>
        </div>
        <button
          onClick={() => refreshAlerts()}
          disabled={alertsLoading}
          className="flex items-center gap-1 text-gray-600 hover:text-white transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${alertsLoading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Alarm Status & Siren Link Header */}
      <div className="p-4 bg-white border border-gray-200 rounded flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded border ${
              isAlarmTriggered
                ? "bg-red-50 border-red-200 text-red-600 animate-pulse"
                : "bg-gray-100 border-gray-300 text-gray-500"
            }`}
          >
            {isAlarmTriggered ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-gray-900 uppercase">
                Audible Alert State:
              </span>
              <span
                className={`text-xs font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                  isAlarmTriggered
                    ? "bg-red-50 text-red-600 border-red-200"
                    : "bg-green-50 text-green-600 border-green-200"
                }`}
              >
                {alarmStatus?.current_alarm_state || (isAlarmTriggered ? "HIGH ALERT" : "NORMAL")}
              </span>
            </div>
            <p className="text-[11px] font-mono text-gray-500 mt-0.5">
              Physical ESP32 Siren:{" "}
              <span className={alarmStatus?.physical_esp32_connected ? "text-green-600" : "text-gray-600"}>
                {alarmStatus?.physical_esp32_connected
                  ? "CONNECTED (WIFI/MQTT)"
                  : "STANDBY / VIRTUAL SIREN ONLY (NO PHYSICAL ESP32 HEARTBEAT)"}
              </span>
            </p>
          </div>
        </div>

        {activeAlerts.length > 0 && (
          <button
            onClick={() => {
              const target = selectedAlertId
                ? activeAlerts.find((a) => a.id === selectedAlertId) || activeAlerts[0]
                : activeAlerts[0];
              if (target) handleAcknowledge(target.id);
            }}
            disabled={acknowledgingId !== null}
            className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white font-mono text-xs font-semibold shadow transition-colors flex items-center justify-center gap-2 self-start sm:self-auto"
          >
            <CheckCircle className="w-4 h-4" />
            <span>
              {acknowledgingId !== null ? "Acknowledging..." : "Acknowledge / Silence Active Alert"}
            </span>
          </button>
        )}
      </div>

      {/* Active Alerts Table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <div className="p-3 border-b border-gray-200 bg-gray-50/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h3 className="text-xs font-bold font-mono text-gray-900 font-medium">
              Active Early Warnings ({activeAlerts.length})
            </h3>
          </div>
          <span className="text-[10px] font-mono text-amber-600 font-medium text-gray-400">
            Live Risk Fusion Feed
          </span>
        </div>

        {activeAlerts.length === 0 ? (
          <div className="p-8 text-center flex flex-col items-center justify-center space-y-2 text-gray-500">
            <ShieldCheck className="w-8 h-8 text-green-600" />
            <span className="font-mono text-xs text-gray-600 font-semibold">
              No Active Emergency Alerts
            </span>
            <p className="text-[11px] text-gray-400 max-w-md font-sans">
              All monitored pilot sectors (Guwahati, Shillong, Tawang) are currently operating below warning thresholds. Continuous automated multi-source evaluation is active.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead>
                <tr className="border-b border-gray-200 text-[11px] font-mono text-gray-500 font-medium text-gray-400 bg-gray-50">
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Trigger Drivers</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Ack</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {activeAlerts.map((alt) => (
                  <tr
                    key={alt.id}
                    onClick={() => onSelectAlert(alt)}
                    className={`hover:bg-gray-100/40 transition-colors cursor-pointer ${
                      selectedAlertId === alt.id ? "bg-gray-100/60 border-l-2 border-l-amber-400" : ""
                    }`}
                  >
                    <td className="py-3 px-3 font-mono text-gray-500 whitespace-nowrap">{alt.timestamp}</td>
                    <td className="py-3 px-3 font-semibold text-gray-900 whitespace-nowrap">{alt.location}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono border font-medium text-gray-400 ${getSeverityBadge(
                          alt.severity
                        )}`}
                      >
                        {alt.severity}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-gray-600 max-w-[240px] truncate" title={alt.trigger}>
                      {alt.trigger}
                    </td>
                    <td className="py-3 px-3 font-mono text-amber-600 font-bold text-[11px] whitespace-nowrap">
                      {alt.status}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap">
                      {alt.acknowledged ? (
                        <span className="text-green-600">ACKNOWLEDGED</span>
                      ) : (
                        <span className="text-amber-600">PENDING</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {!alt.acknowledged && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAcknowledge(alt.id);
                            }}
                            disabled={acknowledgingId === alt.id}
                            className="px-2.5 py-1 rounded bg-red-600/80 hover:bg-red-500 text-white text-[11px] border border-red-500 transition-colors"
                          >
                            {acknowledgingId === alt.id ? "..." : "Ack"}
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectAlert(alt);
                          }}
                          className="px-2.5 py-1 rounded bg-gray-100 hover:bg-gray-100 text-gray-700 text-xs border border-gray-300 inline-flex items-center gap-1"
                        >
                          <span>Details</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Alert History Table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <div className="p-3 border-b border-gray-200 bg-gray-50/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-500" />
            <h3 className="text-xs font-bold font-mono text-gray-700 font-medium">
              Incident & Warning Archive ({alertHistory.length})
            </h3>
          </div>
          <span className="text-[10px] font-mono text-gray-500">Resolved & Acknowledged Feed</span>
        </div>

        {alertHistory.length === 0 ? (
          <div className="p-6 text-center text-xs font-mono text-gray-400">
            No historical alert events logged in this session.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans opacity-85">
              <thead>
                <tr className="border-b border-gray-200 text-[11px] font-mono text-gray-500 font-medium text-gray-400 bg-gray-50">
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Trigger Driver</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Resolution / Ack By</th>
                  <th className="py-2.5 px-3 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {alertHistory.map((alt) => (
                  <tr
                    key={alt.id}
                    onClick={() => onSelectAlert(alt)}
                    className={`hover:bg-gray-100/40 transition-colors cursor-pointer ${
                      selectedAlertId === alt.id ? "bg-gray-100/60 border-l-2 border-l-cyan-400" : ""
                    }`}
                  >
                    <td className="py-2.5 px-3 font-mono text-gray-500 whitespace-nowrap">{alt.timestamp}</td>
                    <td className="py-2.5 px-3 text-gray-700 font-medium whitespace-nowrap">{alt.location}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono border font-medium text-gray-400 ${getSeverityBadge(
                          alt.severity
                        )}`}
                      >
                        {alt.severity}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-gray-500 max-w-[240px] truncate" title={alt.trigger}>
                      {alt.trigger}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-gray-500 text-[11px] whitespace-nowrap">{alt.status}</td>
                    <td className="py-2.5 px-3 font-mono text-gray-500 text-[11px] whitespace-nowrap">
                      {alt.acknowledgedBy ? `Ack by ${alt.acknowledgedBy}` : alt.status}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectAlert(alt);
                        }}
                        className="px-2 py-0.5 rounded bg-gray-100 hover:bg-gray-100 text-gray-600 text-xs border border-gray-300"
                      >
                        Log
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
