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

/**
 * Run the protocol simulation across the node graph.
 * Returns updated nodes + edges + simulation result.
 */
export function runProtocolSimulation(
  nodes: Node<ProtocolNodeData>[],
  edges: Edge[]
): { nodes: Node<ProtocolNodeData>[]; edges: Edge[]; result: SimulationResult } {
  const nodeMap = new Map(nodes.map((n) => [n.id, { ...n, data: { ...n.data } }]));
  const edgeMap = new Map(edges.map((e) => [e.id, { ...e }]));
  const steps: SimulationStep[] = [];
  const warnings: string[] = [];

  // Step 1: Evaluate all data source nodes (mark as PASS — they provide values)
  const dataSources = nodes.filter((n) => n.data.category === "data-source");
  for (const ds of dataSources) {
    const node = nodeMap.get(ds.id)!;
    node.data.result = "PASS";
    steps.push({ nodeId: ds.id, result: "PASS", value: ds.data.value });
  }

  // Step 2: Evaluate condition nodes
  const conditionNodes = nodes.filter((n) => n.data.category === "condition");
  for (const cn of conditionNodes) {
    const node = nodeMap.get(cn.id)!;
    // Find the incoming edge to determine source data node
    const inEdge = edges.find((e) => e.target === cn.id);
    if (inEdge) {
      const sourceNode = nodeMap.get(inEdge.source);
      const value = typeof sourceNode?.data.value === "number" ? sourceNode.data.value : 0;
      const pass = evaluateCondition(cn.data.operator, value, cn.data.threshold);
      node.data.result = pass ? "PASS" : "FAIL";
      node.data.value = value;

      // Animate the edge
      const edge = edgeMap.get(inEdge.id);
      if (edge) edge.animated = true;

      steps.push({ nodeId: cn.id, edgeId: inEdge.id, result: pass ? "PASS" : "FAIL", value });
    } else {
      node.data.result = "FAIL";
      steps.push({ nodeId: cn.id, result: "FAIL" });
    }
  }

  // Step 3: Evaluate decision nodes
  const decisionNodes = nodes.filter((n) => n.data.category === "decision");
  for (const dn of decisionNodes) {
    const node = nodeMap.get(dn.id)!;
    // Find all incoming edges
    const inEdges = edges.filter((e) => e.target === dn.id);
    const sourceResults = inEdges.map((e) => {
      const src = nodeMap.get(e.source);
      return src?.data.result === "PASS";
    });

    let pass: boolean;
    if (node.data.operator === "AND") {
      pass = sourceResults.length > 0 && sourceResults.every(Boolean);
    } else if (node.data.operator === "OR") {
      pass = sourceResults.some(Boolean);
    } else if (node.data.operator === ">") {
      // For escalation: check risk score > threshold
      const sourceNode = inEdges.length > 0 ? nodeMap.get(inEdges[0].source) : null;
      const value = typeof sourceNode?.data.value === "number" ? sourceNode.data.value : 0;
      pass = evaluateCondition(">", value, node.data.threshold);
    } else {
      pass = sourceResults.some(Boolean);
    }

    node.data.result = pass ? "PASS" : "FAIL";

    // Animate incoming edges
    for (const e of inEdges) {
      const edge = edgeMap.get(e.id);
      if (edge) edge.animated = true;
    }

    steps.push({ nodeId: dn.id, result: pass ? "PASS" : "FAIL" });
  }

  // Step 4: Evaluate action nodes
  const phase1Triggered = nodeMap.get("warning-decision")?.data.result === "PASS";
  const phase2Triggered = nodeMap.get("escalation-decision")?.data.result === "PASS";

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
    if (sourceTriggered) {
      for (const e of inEdges) {
        const edge = edgeMap.get(e.id);
        if (edge) edge.animated = true;
      }
    }

    steps.push({ nodeId: an.id, result: sourceTriggered ? "PASS" : "INACTIVE" });
  }

  // Warnings
  if (phase1Triggered) {
    warnings.push("PHASE 1 WARNING triggered — conditions met for monitoring alert");
  }
  if (phase2Triggered) {
    warnings.push("PHASE 2 HIGH ALERT + SIREN triggered — risk above critical threshold");
  }
  if (!phase1Triggered && !phase2Triggered) {
    warnings.push("No alert conditions met — all thresholds below trigger levels");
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
 * Reset all nodes to PENDING and edges to non-animated.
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
        result: n.data.category === "action" ? "INACTIVE" : "PENDING",
      },
    })),
    edges: edges.map((e) => ({ ...e, animated: false })),
  };
}
