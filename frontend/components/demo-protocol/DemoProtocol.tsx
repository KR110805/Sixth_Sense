"use client";

import React, { useState, useCallback, useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { nodeTypes } from "./nodeTypes";
import { DEFAULT_NODES, DEFAULT_EDGES, ProtocolNodeData } from "./defaultProtocol";
import { runProtocolSimulation, resetProtocol, SimulationResult } from "./protocolEngine";

const CATEGORY_LEGEND = [
  { key: "data-source", label: "Data Source", color: "bg-blue-500" },
  { key: "condition", label: "Condition", color: "bg-amber-500" },
  { key: "decision", label: "Decision", color: "bg-purple-500" },
  { key: "action", label: "Action", color: "bg-slate-500" },
];

export const DemoProtocol: React.FC = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState(DEFAULT_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState(DEFAULT_EDGES);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedNode, setSelectedNode] = useState<ProtocolNodeData | null>(null);

  const memoizedNodeTypes = useMemo(() => nodeTypes, []);

  const handleRun = useCallback(() => {
    setIsRunning(true);

    // Reset first
    const resetState = resetProtocol(nodes, edges);
    setNodes(resetState.nodes);
    setEdges(resetState.edges);

    // Run after brief delay to show reset
    setTimeout(async () => {
      const { nodes: newNodes, edges: newEdges, result } = runProtocolSimulation(
        resetState.nodes,
        resetState.edges
      );
      setNodes(newNodes);
      setEdges(newEdges);
      setSimResult(result);
      setIsRunning(false);

      if (result.phase2Triggered) {
        try {
          await fetch("/api/v1/alerts/demo", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ severity: "HIGH", location: "Shillong" }),
          });
        } catch (err) {
          console.warn("Failed to trigger authoritative demo alert on backend:", err);
        }
      } else if (result.phase1Triggered) {
        try {
          await fetch("/api/v1/alerts/demo", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ severity: "WARNING", location: "Shillong" }),
          });
        } catch (err) {
          console.warn("Failed to trigger demo warning on backend:", err);
        }
      }
    }, 600);
  }, [nodes, edges, setNodes, setEdges]);

  const handleReset = useCallback(async () => {
    const resetState = resetProtocol(nodes, edges);
    setNodes(resetState.nodes);
    setEdges(resetState.edges);
    setSimResult(null);
    setSelectedNode(null);

    try {
      await fetch("/api/v1/alerts/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ severity: "NORMAL", location: "Shillong" }),
      });
    } catch (err) {
      console.warn("Failed to reset demo alert on backend:", err);
    }
  }, [nodes, edges, setNodes, setEdges]);

  const handleNodeClick = useCallback((_: React.MouseEvent, node: any) => {
    setSelectedNode(node.data as ProtocolNodeData);
  }, []);

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] gap-4">
      {/* Top Toolbar */}
      <div className="bg-surface-card border border-border-subtle rounded p-3 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-primary text-[20px]">model_training</span>
          <div>
            <h2 className="text-[14px] font-bold text-stitch-text-primary">
              Demo Protocol — Alert Escalation Workflow
            </h2>
            <p className="text-[11px] text-stitch-text-muted">
              SIMULATION ONLY — Connect data sources → conditions → decisions → actions
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
            DEMO PROTOCOL
          </span>
          <button
            onClick={handleReset}
            className="bg-surface-card hover:bg-slate-100 text-stitch-text-primary border border-stitch-border-strong text-[12px] font-medium px-3 py-1.5 rounded transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[14px]">restart_alt</span>
            Reset
          </button>
          <button
            onClick={handleRun}
            disabled={isRunning}
            className={`text-on-primary text-[12px] font-semibold px-4 py-1.5 rounded transition-colors flex items-center gap-1.5 shadow-sm ${
              isRunning
                ? "bg-slate-400 cursor-wait"
                : "bg-primary hover:bg-primary-container"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {isRunning ? "hourglass_top" : "play_arrow"}
            </span>
            {isRunning ? "RUNNING…" : "RUN PROTOCOL"}
          </button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* React Flow Canvas */}
        <div className="flex-1 bg-surface-card border border-border-subtle rounded shadow-sm overflow-hidden">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            nodeTypes={memoizedNodeTypes}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            defaultEdgeOptions={{
              type: "smoothstep",
              style: { strokeWidth: 2, stroke: "#94A3B8" },
            }}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="#E2E8F0" />
            <Controls position="bottom-left" className="!shadow-sm !border-border-subtle" />
            <MiniMap
              position="bottom-right"
              nodeColor={(node: any) => {
                const cat = node.data?.category;
                if (cat === "data-source") return "#3B82F6";
                if (cat === "condition") return "#F59E0B";
                if (cat === "decision") return "#8B5CF6";
                if (cat === "action") return "#64748B";
                return "#94A3B8";
              }}
              className="!border-border-subtle !shadow-sm"
            />
            {/* Legend Panel */}
            <Panel position="top-left">
              <div className="bg-surface-card/95 backdrop-blur-sm border border-border-subtle rounded px-3 py-2 shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-wider text-stitch-text-muted mb-1.5">
                  Node Types
                </div>
                <div className="flex items-center gap-3">
                  {CATEGORY_LEGEND.map((cat) => (
                    <span key={cat.key} className="flex items-center gap-1.5 text-[11px] text-stitch-text-muted">
                      <span className={`w-2.5 h-2.5 rounded-sm ${cat.color}`} />
                      {cat.label}
                    </span>
                  ))}
                </div>
              </div>
            </Panel>
          </ReactFlow>
        </div>

        {/* Right Inspector Panel */}
        <div className="w-[280px] shrink-0 bg-surface-card border border-border-subtle rounded shadow-sm p-4 flex flex-col gap-4 overflow-y-auto">
          {/* Node Inspector */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-stitch-text-muted mb-2">
              Node Inspector
            </div>
            {selectedNode ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[18px]">
                    {selectedNode.icon}
                  </span>
                  <span className="text-[13px] font-semibold text-stitch-text-primary">
                    {selectedNode.label}
                  </span>
                </div>
                <div className="text-[11px] text-stitch-text-muted">
                  Category: <strong className="text-stitch-text-primary capitalize">{selectedNode.category?.replace("-", " ")}</strong>
                </div>
                {selectedNode.value !== undefined && (
                  <div className="text-[11px] text-stitch-text-muted">
                    Value: <strong className="text-stitch-text-primary">{selectedNode.value} {selectedNode.unit}</strong>
                  </div>
                )}
                {selectedNode.threshold !== undefined && (
                  <div className="text-[11px] text-stitch-text-muted">
                    Threshold: <strong className="text-stitch-text-primary">{selectedNode.operator} {selectedNode.threshold} {selectedNode.unit}</strong>
                  </div>
                )}
                {selectedNode.description && (
                  <p className="text-[11px] text-stitch-text-muted leading-snug">
                    {selectedNode.description}
                  </p>
                )}
                {selectedNode.phase && (
                  <div className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded inline-block ${
                    selectedNode.phase === 1 ? "bg-amber-100 text-amber-800 border border-amber-300" : "bg-red-100 text-red-800 border border-red-300"
                  }`}>
                    Phase {selectedNode.phase} {selectedNode.phase === 1 ? "WARNING" : "HIGH ALERT"}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-stitch-text-muted">
                Click a node on the canvas to inspect its properties.
              </p>
            )}
          </div>

          {/* Simulation Results */}
          <div className="border-t border-border-subtle pt-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-stitch-text-muted mb-2">
              Simulation Results
            </div>
            {simResult ? (
              <div className="space-y-2">
                {/* Phase indicators */}
                <div className="space-y-1">
                  <div className={`flex items-center gap-2 text-[11px] font-medium px-2 py-1.5 rounded ${
                    simResult.phase1Triggered ? "bg-amber-100 text-amber-800" : "bg-slate-50 text-slate-500"
                  }`}>
                    <span className="material-symbols-outlined text-[14px]">
                      {simResult.phase1Triggered ? "warning" : "check_circle"}
                    </span>
                    Phase 1: {simResult.phase1Triggered ? "TRIGGERED" : "Not triggered"}
                  </div>
                  <div className={`flex items-center gap-2 text-[11px] font-medium px-2 py-1.5 rounded ${
                    simResult.phase2Triggered ? "bg-red-100 text-red-800" : "bg-slate-50 text-slate-500"
                  }`}>
                    <span className="material-symbols-outlined text-[14px]">
                      {simResult.phase2Triggered ? "crisis_alert" : "check_circle"}
                    </span>
                    Phase 2: {simResult.phase2Triggered ? "HIGH ALERT + SIREN" : "Not triggered"}
                  </div>
                </div>

                {/* Warnings */}
                {simResult.warnings.map((w, i) => (
                  <p key={i} className="text-[10px] text-stitch-text-muted leading-tight">
                    • {w}
                  </p>
                ))}

                {/* Steps summary */}
                <div className="text-[10px] text-stitch-text-muted border-t border-border-subtle pt-2 mt-2">
                  {simResult.steps.filter((s) => s.result === "PASS").length} / {simResult.steps.length} nodes activated
                </div>
                <div className="text-[10px] font-mono text-slate-400">
                  {new Date(simResult.timestamp).toLocaleTimeString("en-IN")}
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-stitch-text-muted">
                Click &quot;RUN PROTOCOL&quot; to simulate the alert escalation workflow.
              </p>
            )}
          </div>

          {/* Protocol Info */}
          <div className="border-t border-border-subtle pt-3 mt-auto">
            <div className="p-2 rounded bg-amber-50 border border-amber-200">
              <p className="text-[10px] text-amber-800 font-medium leading-tight">
                <strong>DEMO PROTOCOL</strong> — This is a simulation environment. No real alerts are dispatched. All data values are from the live backend where available, otherwise explicitly labeled as DEMO.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
