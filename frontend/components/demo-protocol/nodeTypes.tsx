"use client";

import React from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import type { ProtocolNodeData, NodeCategory } from "./defaultProtocol";

const CATEGORY_STYLES: Record<NodeCategory, { bg: string; border: string; icon_bg: string }> = {
  "data-source": { bg: "bg-blue-50", border: "border-blue-200", icon_bg: "bg-blue-100 text-blue-700" },
  condition: { bg: "bg-amber-50", border: "border-amber-200", icon_bg: "bg-amber-100 text-amber-700" },
  decision: { bg: "bg-purple-50", border: "border-purple-200", icon_bg: "bg-purple-100 text-purple-700" },
  action: { bg: "bg-slate-50", border: "border-slate-200", icon_bg: "bg-slate-100 text-slate-700" },
};

const RESULT_STYLES: Record<string, string> = {
  PASS: "bg-emerald-100 text-emerald-800 border-emerald-300",
  FAIL: "bg-red-100 text-red-800 border-red-300",
  PENDING: "bg-slate-100 text-slate-500 border-slate-200",
  INACTIVE: "bg-slate-50 text-slate-400 border-slate-200",
};

function ProtocolNodeComponent({ data, selected }: NodeProps) {
  const nodeData = data as unknown as ProtocolNodeData;
  const category = nodeData.category || "data-source";
  const style = CATEGORY_STYLES[category];
  const result = nodeData.result || "PENDING";

  const isActive = result === "PASS";
  const isAction = category === "action";
  const isHighAlert = isAction && nodeData.phase === 2 && isActive;
  const isWarning = isAction && nodeData.phase === 1 && isActive;

  let nodeBg = style.bg;
  let nodeBorder = style.border;

  if (isHighAlert) {
    nodeBg = "bg-red-100";
    nodeBorder = "border-red-400";
  } else if (isWarning) {
    nodeBg = "bg-amber-100";
    nodeBorder = "border-amber-400";
  } else if (isActive && !isAction) {
    nodeBorder = "border-emerald-400";
  }

  return (
    <div
      className={`${nodeBg} border-2 ${nodeBorder} rounded-lg px-3 py-2.5 min-w-[200px] max-w-[240px] transition-all duration-300 ${
        selected ? "ring-2 ring-primary ring-offset-1" : ""
      } ${isHighAlert ? "shadow-lg shadow-red-200" : isWarning ? "shadow-lg shadow-amber-200" : "shadow-sm"}`}
    >
      {/* Input handle */}
      {category !== "data-source" && (
        <Handle
          type="target"
          position={Position.Left}
          className="!w-2.5 !h-2.5 !bg-slate-400 !border-2 !border-white"
        />
      )}

      {/* Header */}
      <div className="flex items-center gap-2 mb-1.5">
        <span className={`${style.icon_bg} w-6 h-6 rounded flex items-center justify-center`}>
          <span className="material-symbols-outlined text-[14px]">{nodeData.icon}</span>
        </span>
        <span className="text-[12px] font-semibold text-stitch-text-primary leading-tight flex-1 truncate">
          {nodeData.label}
        </span>
      </div>

      {/* Value / Threshold display */}
      {category === "data-source" && nodeData.value !== undefined && (
        <div className="flex items-baseline gap-1.5 mb-1">
          <div className={`text-[18px] font-bold leading-none ${nodeData.isElevated ? "text-red-700" : "text-stitch-text-primary"}`}>
            {nodeData.value}
            <span className="text-[11px] font-normal text-stitch-text-muted ml-1">{nodeData.unit}</span>
          </div>
          {nodeData.isElevated && (
            <span className="text-[9px] font-bold uppercase px-1 py-0.5 rounded bg-red-100 text-red-700 border border-red-300 animate-pulse">
              DEMO ELEVATED
            </span>
          )}
        </div>
      )}

      {category === "condition" && (
        <div className="text-[11px] text-stitch-text-muted mb-1">
          Value {nodeData.operator} {nodeData.threshold} {nodeData.unit}
        </div>
      )}

      {category === "decision" && (
        <div className="text-[11px] text-stitch-text-muted mb-1">
          {nodeData.operator === "AND" ? "All inputs must PASS" : nodeData.operator === "OR" ? "Any input must PASS" : `Score ${nodeData.operator} ${nodeData.threshold}`}
        </div>
      )}

      {nodeData.description && (
        <p className="text-[10px] text-stitch-text-muted leading-tight mb-1.5 line-clamp-2">
          {nodeData.description}
        </p>
      )}

      {/* Result badge */}
      <div
        className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded border inline-block ${
          isHighAlert
            ? "bg-red-200 text-red-900 border-red-400 font-extrabold"
            : isWarning
            ? "bg-amber-200 text-amber-900 border-amber-400 font-extrabold"
            : RESULT_STYLES[result] || RESULT_STYLES.PENDING
        }`}
      >
        {isAction && isActive ? "ACTIVE / PASS" : result}
      </div>

      {/* Output handle */}
      {category !== "action" && (
        <Handle
          type="source"
          position={Position.Right}
          className="!w-2.5 !h-2.5 !bg-slate-400 !border-2 !border-white"
        />
      )}
    </div>
  );
}

export const nodeTypes = {
  protocolNode: ProtocolNodeComponent,
};
