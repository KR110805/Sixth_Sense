import { Node, Edge } from "@xyflow/react";
import { ProtocolNodeData } from "./defaultProtocol";

export interface SimulationStep {
  nodeId: string;
  edgeId?: string;
  result: "PASS" | "FAIL" | "PENDING" | "INACTIVE";
  value?: string | number;
}

export interface SimulationResult {
  steps: SimulationStep[];
  phase1Triggered: boolean;
  phase2Triggered: boolean;
  warnings: string[];
  timestamp: string;
}

/**
 * Evaluates a condition node given the source value.
 */
function evaluateCondition(
  operator: string | undefined,
  value: number,
  threshold: number | undefined
): boolean {
  if (threshold === undefined) return false;
  switch (operator) {
    case ">": return value > threshold;
    case "<": return value < threshold;
    case ">=": return value >= threshold;
    case "<=": return value <= threshold;
    case "=": return value === threshold;
    default: return false;
  }
}

export interface ProtocolSimulationOptions {
  demoRiskScore?: number;
  targetPhase?: 1 | 2;
}

/**
 * Run the protocol simulation across the node graph.
 * Supports multi-phase demo simulation (Phase 1 WARNING -> Phase 2 HIGH ALERT).
 * Returns updated nodes + edges + simulation result.
 */
export function runProtocolSimulation(
  nodes: Node<ProtocolNodeData>[],
  edges: Edge[],
  options?: ProtocolSimulationOptions
): { nodes: Node<ProtocolNodeData>[]; edges: Edge[]; result: SimulationResult } {
  const targetPhase = options?.targetPhase ?? 2;
  const demoRiskScore = options?.demoRiskScore ?? (targetPhase === 2 ? 80 : 68);

  const nodeMap = new Map(nodes.map((n) => [n.id, { ...n, data: { ...n.data } }]));
  const edgeMap = new Map(edges.map((e) => [e.id, { ...e }]));
  const steps: SimulationStep[] = [];
  const warnings: string[] = [];

  // Step 1: Evaluate all data source nodes (mark as PASS — they provide values)
  const dataSources = nodes.filter((n) => n.data.category === "data-source");
  for (const ds of dataSources) {
    const node = nodeMap.get(ds.id)!;
    node.data.result = "PASS";
    if (ds.id === "risk-score") {
      node.data.value = demoRiskScore;
      node.data.isElevated = demoRiskScore > 75;
    }
    steps.push({ nodeId: ds.id, result: "PASS", value: node.data.value });
  }

  // Step 2: Evaluate condition nodes
  const conditionNodes = nodes.filter((n) => n.data.category === "condition");
  for (const cn of conditionNodes) {
    const node = nodeMap.get(cn.id)!;
    const inEdge = edges.find((e) => e.target === cn.id);
    if (inEdge) {
      const sourceNode = nodeMap.get(inEdge.source);
      const value = typeof sourceNode?.data.value === "number" ? sourceNode.data.value : 0;
      const pass = evaluateCondition(cn.data.operator, value, cn.data.threshold);
      node.data.result = pass ? "PASS" : "FAIL";
      node.data.value = value;

      const edge = edgeMap.get(inEdge.id);
      if (edge) edge.animated = true;

      steps.push({ nodeId: cn.id, edgeId: inEdge.id, result: pass ? "PASS" : "FAIL", value });
    } else {
      node.data.result = "FAIL";
      steps.push({ nodeId: cn.id, result: "FAIL" });
    }
  }

  // Step 3: Evaluate decision nodes
  // Phase 1 Warning Decision
  const warningNode = nodeMap.get("warning-decision");
  let phase1Triggered = false;
  if (warningNode) {
    const inEdges = edges.filter((e) => e.target === "warning-decision");
    const sourceResults = inEdges.map((e) => {
      const src = nodeMap.get(e.source);
      return src?.data.result === "PASS";
    });
    phase1Triggered = sourceResults.length > 0 && sourceResults.every(Boolean);
    warningNode.data.result = phase1Triggered ? "PASS" : "FAIL";
    for (const e of inEdges) {
      const edge = edgeMap.get(e.id);
      if (edge) edge.animated = phase1Triggered;
    }
    steps.push({ nodeId: "warning-decision", result: phase1Triggered ? "PASS" : "FAIL" });
  }

  // Phase 2 Escalation Decision
  const escalationNode = nodeMap.get("escalation-decision");
  let phase2Triggered = false;
  if (escalationNode) {
    const inEdges = edges.filter((e) => e.target === "escalation-decision");
    if (targetPhase === 1) {
      // During Phase 1 execution, escalation decision is pending / evaluating
      escalationNode.data.result = "PENDING";
      for (const e of inEdges) {
        const edge = edgeMap.get(e.id);
        if (edge) edge.animated = false;
      }
      steps.push({ nodeId: "escalation-decision", result: "PENDING" });
    } else {
      // In Phase 2: evaluate demo risk score > threshold (80 > 75 -> PASS)
      const sourceNode = inEdges.length > 0 ? nodeMap.get(inEdges[0].source) : null;
      const value = typeof sourceNode?.data.value === "number" ? sourceNode.data.value : demoRiskScore;
      phase2Triggered = evaluateCondition(">", value, escalationNode.data.threshold);
      escalationNode.data.result = phase2Triggered ? "PASS" : "FAIL";
      for (const e of inEdges) {
        const edge = edgeMap.get(e.id);
        if (edge) edge.animated = phase2Triggered;
      }
      steps.push({ nodeId: "escalation-decision", result: phase2Triggered ? "PASS" : "FAIL" });
    }
  }

  // Step 4: Evaluate action nodes
  const actionNodes = nodes.filter((n) => n.data.category === "action");
  for (const an of actionNodes) {
    const node = nodeMap.get(an.id)!;
    const inEdges = edges.filter((e) => e.target === an.id);
    const sourceTriggered = inEdges.some((e) => {
      const src = nodeMap.get(e.source);
      return src?.data.result === "PASS";
    });

    node.data.result = sourceTriggered ? "PASS" : "INACTIVE";

    // Animate edges to active actions
    for (const e of inEdges) {
      const edge = edgeMap.get(e.id);
      if (edge) edge.animated = sourceTriggered;
    }

    steps.push({ nodeId: an.id, result: sourceTriggered ? "PASS" : "INACTIVE" });
  }

  // Warnings
  if (phase1Triggered) {
    warnings.push("Phase 1: WARNING TRIGGERED — Environmental thresholds exceeded (Rainfall > 150mm, Soil > 0.7, Creep > 1.5mm/h).");
  }
  if (phase2Triggered) {
    warnings.push(`Phase 2: HIGH ALERT TRIGGERED — Fused risk score (${demoRiskScore}) crossed critical threshold (>75).`);
    warnings.push("Authoritative demo alert dispatched to backend. FCM alert sent to Android for physical siren activation.");
  } else if (targetPhase === 1) {
    warnings.push("Phase 2: ESCALATION PENDING — Evaluating threshold for critical alert...");
  } else {
    warnings.push("No critical alert conditions met — risk score below escalation threshold.");
  }

  return {
    nodes: Array.from(nodeMap.values()),
    edges: Array.from(edgeMap.values()),
    result: {
      steps,
      phase1Triggered,
      phase2Triggered,
      warnings,
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Reset all nodes to PENDING and edges to non-animated, restoring baseline score 68.
 */
export function resetProtocol(
  nodes: Node<ProtocolNodeData>[],
  edges: Edge[]
): { nodes: Node<ProtocolNodeData>[]; edges: Edge[] } {
  return {
    nodes: nodes.map((n) => ({
      ...n,
      data: {
        ...n.data,
        value: n.id === "risk-score" ? 68 : n.data.value,
        result: n.data.category === "action" ? "INACTIVE" : "PENDING",
        isElevated: false,
      },
    })),
    edges: edges.map((e) => ({ ...e, animated: false })),
  };
}
