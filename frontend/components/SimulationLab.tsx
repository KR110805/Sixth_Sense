"use client";

import React, { useMemo, useEffect, useState } from "react";
import { 
  ReactFlow, 
  Background, 
  Controls,
  Node,
  Edge,
  MarkerType
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useWebSocket } from "../lib/useWebSocket";
import { 
  Activity, 
  Server, 
  Database, 
  Cpu, 
  Radio, 
  Wifi, 
  AlertCircle
} from "lucide-react";

// Initial Node definitions for the Pipeline
const initialNodes: Node[] = [
  {
    id: "sim",
    type: "default",
    position: { x: 50, y: 150 },
    data: { label: "Python Simulator" },
    style: { background: "#1e293b", color: "#f8fafc", border: "1px solid #334155" }
  },
  {
    id: "mqtt",
    type: "default",
    position: { x: 250, y: 150 },
    data: { label: "Mosquitto (MQTT)" },
    style: { background: "#1e293b", color: "#f8fafc", border: "1px solid #334155" }
  },
  {
    id: "nodered",
    type: "default",
    position: { x: 450, y: 150 },
    data: { label: "Node-RED Router" },
    style: { background: "#1e293b", color: "#f8fafc", border: "1px solid #334155" }
  },
  {
    id: "fastapi",
    type: "default",
    position: { x: 650, y: 150 },
    data: { label: "FastAPI Backend" },
    style: { background: "#1e293b", color: "#f8fafc", border: "1px solid #334155" }
  },
  {
    id: "postgis",
    type: "default",
    position: { x: 850, y: 50 },
    data: { label: "PostGIS Storage" },
    style: { background: "#1e293b", color: "#f8fafc", border: "1px solid #334155" }
  },
  {
    id: "ws",
    type: "default",
    position: { x: 850, y: 250 },
    data: { label: "WebSocket Broadcast" },
    style: { background: "#1e293b", color: "#f8fafc", border: "1px solid #334155" }
  },
  {
    id: "lab",
    type: "default",
    position: { x: 1050, y: 250 },
    data: { label: "Simulation Lab (You)" },
    style: { background: "#0ea5e9", color: "#f8fafc", border: "1px solid #bae6fd", fontWeight: "bold" }
  }
];

const initialEdges: Edge[] = [
  { id: "e-sim-mqtt", source: "sim", target: "mqtt", animated: false, markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e-mqtt-nr", source: "mqtt", target: "nodered", animated: false, markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e-nr-fastapi", source: "nodered", target: "fastapi", animated: false, markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e-fastapi-db", source: "fastapi", target: "postgis", animated: false, markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e-fastapi-ws", source: "fastapi", target: "ws", animated: false, markerEnd: { type: MarkerType.ArrowClosed } },
  { id: "e-ws-lab", source: "ws", target: "lab", animated: false, markerEnd: { type: MarkerType.ArrowClosed } },
];

export const SimulationLab: React.FC = () => {
  const { isConnected, lastMessage, isStale } = useWebSocket();
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  const [pulseActive, setPulseActive] = useState(false);

  // Trigger animation pulse when a new message arrives
  useEffect(() => {
    if (lastMessage && !isStale) {
      setPulseActive(true);
      const timer = setTimeout(() => setPulseActive(false), 2000); // 2 sec pulse
      return () => clearTimeout(timer);
    }
  }, [lastMessage, isStale]);

  // Update edges dynamically based on pulse state
  useEffect(() => {
    setEdges((eds) => 
      eds.map((edge) => ({
        ...edge,
        animated: pulseActive,
        style: { stroke: pulseActive ? "#10b981" : "#475569", strokeWidth: pulseActive ? 2 : 1 }
      }))
    );
  }, [pulseActive]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
      <div className="lg:col-span-12 bg-surface border border-surface-border rounded-lg p-5">
        
        <div className="flex items-center justify-between border-b border-surface-border/60 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-surface-raised border border-surface-border text-teal-400">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                Telemetry Pipeline Simulation Lab
              </h3>
              <p className="text-xs text-gray-500 font-medium">
                Real-time ingestion flow visualization (Phase 2)
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`}></span>
              <span className="text-gray-600">WS: {isConnected ? 'Connected' : 'Disconnected'}</span>
            </div>
            {isStale && isConnected && (
              <div className="flex items-center gap-1.5 px-2 py-1 bg-yellow-500/10 text-yellow-500 border border-yellow-200 rounded text-xs">
                <AlertCircle className="w-3 h-3" />
                <span>Stale Data</span>
              </div>
            )}
          </div>
        </div>

        {/* Node Graph Container */}
        <div className="h-[350px] w-full border border-surface-border/50 rounded-lg bg-white/50 overflow-hidden relative">
          <ReactFlow 
            nodes={initialNodes} 
            edges={edges} 
            fitView 
            minZoom={0.5} 
            maxZoom={1.5}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#334155" gap={16} size={1} />
            <Controls />
          </ReactFlow>
          
          {/* Overlay Status Badge */}
          <div className="absolute top-4 left-4 z-10 bg-white/80 backdrop-blur-sm border border-gray-300 p-3 rounded shadow-sm max-w-xs">
            <h4 className="text-xs font-bold text-gray-600 font-medium text-gray-400 mb-2 flex items-center gap-2">
              <Radio className="w-3 h-3 text-sky-400" />
              Latest Telemetry
            </h4>
            
            {lastMessage ? (
              <div className="space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-gray-400">Sensor ID:</span>
                  <span className="text-white">{lastMessage.sensor_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Scenario:</span>
                  <span className="text-amber-600">{lastMessage.scenario}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Rainfall:</span>
                  <span className="text-sky-300">{lastMessage.rainfall_mm_hr !== null ? `${lastMessage.rainfall_mm_hr?.toFixed(1)} mm/hr` : 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Soil Moist:</span>
                  <span className="text-emerald-300">{lastMessage.soil_moisture_pct !== null ? `${lastMessage.soil_moisture_pct?.toFixed(1)} %` : 'N/A'}</span>
                </div>
                <div className="flex justify-between mt-2 pt-2 border-t border-gray-300/50">
                  <span className="text-gray-400">Source:</span>
                  <span className="text-fuchsia-400 font-semibold bg-fuchsia-400/10 px-1 rounded">SIMULATED SENSOR DATA</span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-gray-400 italic py-2">
                Awaiting telemetry data...
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
