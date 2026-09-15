"use client";

import React, { useEffect, useState } from "react";
import { Activity, Clock, AlertTriangle, CloudRain, ShieldAlert, Zap } from "lucide-react";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";
import { TelemetryReadingOut } from "../../lib/telemetry";

interface TimelineEvent {
  id: string;
  timestamp: string;
  sensorId: string;
  locationName: string;
  type: "telemetry" | "rainfall" | "movement" | "anomaly" | "alert";
  description: string;
}

export const SensorEventTimeline: React.FC = () => {
  const { lastWsMessage, telemetryMap, activeAlerts } = useDashboard();
  const [events, setEvents] = useState<TimelineEvent[]>([]);

  // Function to generate events from a new telemetry message
  useEffect(() => {
    if (!lastWsMessage) return;

    const newEvents: TimelineEvent[] = [];
    const ts = lastWsMessage.timestamp;
    const sensorId = lastWsMessage.sensor_id;
    
    // Find location name
    let locationName = "Unknown";
    for (const key of Object.keys(PILOT_LOCATIONS)) {
      if (PILOT_LOCATIONS[key as PilotLocationKey].sensor_id === sensorId) {
        locationName = PILOT_LOCATIONS[key as PilotLocationKey].name;
        break;
      }
    }

    const previousState = telemetryMap[sensorId];
    
    // Anomaly detected
    if (lastWsMessage.quality_flag?.toUpperCase() === "ANOMALY" && 
       (!previousState || previousState.quality_flag?.toUpperCase() !== "ANOMALY")) {
      newEvents.push({
        id: `anom-${lastWsMessage.id}-${Date.now()}`,
        timestamp: ts,
        sensorId,
        locationName,
        type: "anomaly",
        description: "Anomaly detected"
      });
    }

    // Significant Rainfall update
    if (lastWsMessage.rainfall_mm_hr != null) {
      if (!previousState || 
          previousState.rainfall_mm_hr == null || 
          Math.abs(lastWsMessage.rainfall_mm_hr - previousState.rainfall_mm_hr) > 5) {
        newEvents.push({
          id: `rain-${lastWsMessage.id}-${Date.now()}`,
          timestamp: ts,
          sensorId,
          locationName,
          type: "rainfall",
          description: `Rainfall update: ${lastWsMessage.rainfall_mm_hr.toFixed(1)} mm/hr`
        });
      }
    }

    // Significant Ground Movement update
    if (lastWsMessage.ground_movement_mm != null) {
      if (!previousState || 
          previousState.ground_movement_mm == null || 
          (lastWsMessage.ground_movement_mm > 0 && Math.abs(lastWsMessage.ground_movement_mm - previousState.ground_movement_mm) > 0.5)) {
        newEvents.push({
          id: `mov-${lastWsMessage.id}-${Date.now()}`,
          timestamp: ts,
          sensorId,
          locationName,
          type: "movement",
          description: `Ground movement: ${lastWsMessage.ground_movement_mm.toFixed(2)} mm`
        });
      }
    }

    // General telemetry received (only if no specific event was added and we want a heartbeat, or just general)
    if (newEvents.length === 0) {
      newEvents.push({
        id: `gen-${lastWsMessage.id}-${Date.now()}`,
        timestamp: ts,
        sensorId,
        locationName,
        type: "telemetry",
        description: "Telemetry received"
      });
    }

    setEvents(prev => [...newEvents, ...prev].slice(0, 20));
  }, [lastWsMessage]);

  const formatTime = (ts: string) => {
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString("en-IN", { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }) + " IST";
    } catch {
      return ts;
    }
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case "anomaly": return <AlertTriangle className="w-3.5 h-3.5 text-red-600" />;
      case "alert": return <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />;
      case "rainfall": return <CloudRain className="w-3.5 h-3.5 text-blue-400" />;
      case "movement": return <Activity className="w-3.5 h-3.5 text-amber-600" />;
      case "telemetry": default: return <Zap className="w-3.5 h-3.5 text-green-600" />;
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded p-3 text-xs font-mono select-none">
      <div className="flex items-center gap-2 mb-3 text-gray-500 font-bold font-medium text-gray-400 text-[10px]">
        <Clock className="w-3.5 h-3.5 text-accent" />
        <span>Live Sensor Event Timeline</span>
      </div>
      
      <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
        {events.length === 0 ? (
          <div className="text-gray-400 text-[11px] italic">Waiting for telemetry events...</div>
        ) : (
          events.map((ev, i) => (
            <div key={ev.id} className={`flex items-start gap-3 p-2 rounded border ${i === 0 ? 'bg-gray-100/80 border-gray-300' : 'bg-gray-50/40 border-gray-100'}`}>
              <div className="shrink-0 mt-0.5">
                {getEventIcon(ev.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-accent font-bold">{ev.sensorId}</span>
                  <span className="text-[10px] text-gray-400">{formatTime(ev.timestamp)}</span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-gray-600">{ev.locationName}</span>
                  <span className="text-gray-400 text-[10px]">&bull;</span>
                  <span className={`truncate ${ev.type === 'anomaly' ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
                    {ev.description}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
