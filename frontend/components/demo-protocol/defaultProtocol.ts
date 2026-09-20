import { Node, Edge } from "@xyflow/react";

export type NodeCategory = "data-source" | "condition" | "decision" | "action";

export interface ProtocolNodeData {
  label: string;
  category: NodeCategory;
  icon: string;
  value?: string | number;
  threshold?: number;
  unit?: string;
  operator?: ">" | "<" | "=" | ">=" | "<=" | "AND" | "OR";
  result?: "PASS" | "FAIL" | "PENDING" | "INACTIVE";
  description?: string;
  phase?: 1 | 2;
  color?: string;
  isElevated?: boolean;
  [key: string]: unknown;
}

export const DEFAULT_NODES: Node<ProtocolNodeData>[] = [
  // Data Sources (left column)
  {
    id: "rainfall",
    type: "protocolNode",
    position: { x: 50, y: 50 },
    data: {
      label: "Rainfall Sensor",
      category: "data-source",
      icon: "water_drop",
      value: 182,
      unit: "mm/24h",
      description: "Live rainfall from IMD / in-situ gauge",
      result: "PENDING",
    },
  },
  {
    id: "soil-moisture",
    type: "protocolNode",
    position: { x: 50, y: 200 },
    data: {
      label: "Soil Moisture",
      category: "data-source",
      icon: "opacity",
      value: 0.78,
      unit: "index",
      description: "Soil wetness index from piezometer",
      result: "PENDING",
    },
  },
  {
    id: "ground-movement",
    type: "protocolNode",
    position: { x: 50, y: 350 },
    data: {
      label: "Ground Movement",
      category: "data-source",
      icon: "vibration",
      value: 2.4,
      unit: "mm/hr",
      description: "Inclinometer creep rate",
      result: "PENDING",
    },
  },
  {
    id: "risk-score",
    type: "protocolNode",
    position: { x: 50, y: 500 },
    data: {
      label: "Fused Risk Score",
      category: "data-source",
      icon: "speed",
      value: 68,
      unit: "/100",
      description: "Composite risk from fusion engine",
      result: "PENDING",
    },
  },

  // Condition nodes (middle column)
  {
    id: "rain-check",
    type: "protocolNode",
    position: { x: 380, y: 50 },
    data: {
      label: "Rainfall Threshold",
      category: "condition",
      icon: "rule",
      operator: ">",
      threshold: 150,
      unit: "mm/24h",
      result: "PENDING",
    },
  },
  {
    id: "soil-check",
    type: "protocolNode",
    position: { x: 380, y: 200 },
    data: {
      label: "Soil Saturation",
      category: "condition",
      icon: "rule",
      operator: ">",
      threshold: 0.7,
      unit: "index",
      result: "PENDING",
    },
  },
  {
    id: "movement-check",
    type: "protocolNode",
    position: { x: 380, y: 350 },
    data: {
      label: "Movement Threshold",
      category: "condition",
      icon: "rule",
      operator: ">",
      threshold: 1.5,
      unit: "mm/hr",
      result: "PENDING",
    },
  },

  // Decision nodes
  {
    id: "warning-decision",
    type: "protocolNode",
    position: { x: 700, y: 120 },
    data: {
      label: "Phase 1: WARNING",
      category: "decision",
      icon: "gavel",
      description: "Evaluate if conditions warrant Phase 1 warning",
      operator: "AND",
      result: "PENDING",
      phase: 1,
    },
  },
  {
    id: "escalation-decision",
    type: "protocolNode",
    position: { x: 700, y: 380 },
    data: {
      label: "Phase 2: ESCALATION",
      category: "decision",
      icon: "priority_high",
      description: "Risk score above critical threshold triggers full escalation",
      threshold: 75,
      operator: ">",
      result: "PENDING",
      phase: 2,
    },
  },

  // Action nodes (right column)
  {
    id: "warning-alert",
    type: "protocolNode",
    position: { x: 1020, y: 50 },
    data: {
      label: "⚠ WARNING Alert",
      category: "action",
      icon: "warning",
      description: "Issue Phase 1 Warning to monitoring team",
      phase: 1,
      result: "INACTIVE",
      color: "amber",
    },
  },
  {
    id: "dashboard-alert",
    type: "protocolNode",
    position: { x: 1020, y: 200 },
    data: {
      label: "Dashboard Alert",
      category: "action",
      icon: "dashboard_customize",
      description: "Update command center dashboard with alert banner",
      result: "INACTIVE",
    },
  },
  {
    id: "high-alert",
    type: "protocolNode",
    position: { x: 1020, y: 350 },
    data: {
      label: "🚨 HIGH ALERT",
      category: "action",
      icon: "crisis_alert",
      description: "Issue Phase 2 High Alert — full escalation",
      phase: 2,
      result: "INACTIVE",
      color: "red",
    },
  },
  {
    id: "siren-action",
    type: "protocolNode",
    position: { x: 1020, y: 500 },
    data: {
      label: "🔊 SIREN Activation",
      category: "action",
      icon: "campaign",
      description: "Activate physical siren at sensor station + mobile push",
      phase: 2,
      result: "INACTIVE",
      color: "red",
    },
  },
];

export const DEFAULT_EDGES: Edge[] = [
  // Data → Conditions
  { id: "e-rain", source: "rainfall", target: "rain-check", animated: false },
  { id: "e-soil", source: "soil-moisture", target: "soil-check", animated: false },
  { id: "e-move", source: "ground-movement", target: "movement-check", animated: false },

  // Conditions → Warning Decision
  { id: "e-rc-wd", source: "rain-check", target: "warning-decision", animated: false },
  { id: "e-sc-wd", source: "soil-check", target: "warning-decision", animated: false },
  { id: "e-mc-wd", source: "movement-check", target: "warning-decision", animated: false },

  // Warning Decision → Warning Actions
  { id: "e-wd-wa", source: "warning-decision", target: "warning-alert", animated: false },
  { id: "e-wd-da", source: "warning-decision", target: "dashboard-alert", animated: false },

  // Risk Score → Escalation Decision
  { id: "e-rs-ed", source: "risk-score", target: "escalation-decision", animated: false },

  // Escalation Decision → Critical Actions
  { id: "e-ed-ha", source: "escalation-decision", target: "high-alert", animated: false },
  { id: "e-ed-sa", source: "escalation-decision", target: "siren-action", animated: false },
];
