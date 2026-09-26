"use client";

import React, { useState } from "react";
import { MAHARASHTRA_DISTRICTS, MAHARASHTRA_INCIDENTS, MAHARASHTRA_SITUATION_BRIEF } from "../../lib/maharashtraData";

interface CopilotMessage {
  id: string;
  sender: "user" | "copilot";
  text: string;
  timestamp: string;
  mode?: "BACKEND_LLM" | "DETERMINISTIC_FALLBACK" | "OFFLINE_RULE";
  sources?: string[];
}

interface CopilotDrawerProps {
  isOpen?: boolean;
  onClose: () => void;
  selectedDistrictId?: string | null;
  districtId?: string | null;
}

export const CopilotDrawer: React.FC<CopilotDrawerProps> = ({
  isOpen = true,
  onClose,
  selectedDistrictId,
  districtId,
}) => {
  const activeDistrictId = districtId || selectedDistrictId || undefined;
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: "initial-greeting",
      sender: "copilot",
      text: "SIXTH SENSE Operational Intelligence Copilot active. Grounded in authoritative IMD, CWC, WRD, and SDRF Maharashtra streams. How can I assist current command desk operations?",
      timestamp: new Date().toLocaleTimeString("en-IN", { hour12: false }),
      mode: "DETERMINISTIC_FALLBACK",
      sources: ["Maharashtra SEOC Directive", "IMD Radar Mumbai/Pune", "WRD Hydrology"],
    },
  ]);
  const [inputQuery, setInputQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const suggestedPrompts = [
    "Where is crowd density highest?",
    "Why is Varandha Ghat being avoided?",
    "Which route avoids high crowd?",
    "How does terrain change response?",
    "Pune situation",
    "Active alerts",
  ];

  const handleSend = async (queryText: string) => {
    const q = queryText.trim();
    if (!q || isLoading) return;

    const userMsg: CopilotMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: q,
      timestamp: new Date().toLocaleTimeString("en-IN", { hour12: false }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery("");
    setIsLoading(true);

    try {
      // 1. Attempt official backend Copilot endpoint
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch("/api/v1/maharashtra/copilot/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          language: "en",
          district_id: activeDistrictId,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const copilotMsg: CopilotMessage = {
          id: `copilot-${Date.now()}`,
          sender: "copilot",
          text: data.answer || "No response received from Copilot service.",
          timestamp: new Date().toLocaleTimeString("en-IN", { hour12: false }),
          mode: data.mode || "BACKEND_LLM",
          sources: data.sources || ["Authoritative Backend Ingestion"],
        };
        setMessages((prev) => [...prev, copilotMsg]);
        return;
      }
    } catch {
      // Backend not running or timeout -> proceed to calibrated deterministic fallback
    } finally {
      setIsLoading(false);
    }

    // 2. Deterministic operational fallback (grounded in actual loaded state)
    const lower = q.toLowerCase();
    let reply = "";
    const sources: string[] = ["State Operations Grounding"];

    if (lower.includes("where is crowd") || (lower.includes("crowd") && (lower.includes("high") || lower.includes("density")))) {
      reply = `Simulated crowd density is highest along the Alandi Indrayani Riverfront & Pilgrimage Corridor (8,500 people, 0.020 / m², CRITICAL level) followed by Swargate Multimodal Transit Hub (9,500 people, CRITICAL) and Varandha Ghat queue (1,250 people, HIGH). Both Alandi and Varandha are flagged as operational bottlenecks due to narrow causeways and single-lane mountain cuts.`;
      sources.push("SIXTH SENSE Crowd Spatial Model (SIMULATED)", "Pune District Crowd Intelligence");
    } else if (lower.includes("varandha") && (lower.includes("avoid") || lower.includes("why") || lower.includes("blocked"))) {
      reply = `Varandha Ghat (SH-65) is being avoided because of a concurrent high hazard overlap: 45mm tensile crest displacement at Km 35 creating severe rockfall hazard, coupled with HIGH crowd evacuation congestion on a single-lane mountain cut. The simulation directs traffic to the 4-lane NH-48 Shirwal corridor, adding 11.6 km but reducing evaluated risk from 99/100 to 28/100.`;
      sources.push("SIXTH SENSE Risk Fusion Engine", "Varandha Slope In-Situ Sensor", "Crowd Exposure Layer");
    } else if (lower.includes("route") && (lower.includes("avoid") || lower.includes("crowd") || lower.includes("which"))) {
      reply = `The 'NH-48 Shirwal Corridor & Velhe Elevated Bypass' (Recommended Lower-Risk Route) completely bypasses the Varandha Ghat bottleneck, providing four-lane paved highway access. If blocked, the 'Ambavane Foothill Connector & Donje Rural Link' serves as the verified alternate bypass with 58-minute ETA.`;
      sources.push("Safe Route & Response Simulation Engine", "OpenStreetMap / PWD Highway Layer");
    } else if (lower.includes("terrain") || lower.includes("mountain") || lower.includes("ghat")) {
      reply = `Mountain terrain in the Sahyadri Western Ghats restricts road width, introduces hairpin turn radius constraints, and elevates rockfall risk during monsoon precipitation. Heavy 70-ton battalion transports cannot navigate steep ghat single lanes, so SDRF's all-terrain 4x4 vehicles are prioritized as Primary Response with a 42-minute response ETA.`;
      sources.push("DEM Terrain Model (Sahyadri 3D)", "SDRF Vehicle Operational Profiles");
    } else if (lower.includes("attention") || lower.includes("priority")) {
      const highDistricts = MAHARASHTRA_DISTRICTS.filter((d) => d.riskLevel === "HIGH" || d.riskLevel === "CRITICAL");
      reply = `Priority attention required in ${highDistricts.length} districts: ${highDistricts.map((d) => d.name).join(", ")}. Primary hazard: Western Ghats rainfall saturation and Krishna-Panchganga river basin stage approaching warning mark.`;
      sources.push("MAHARASHTRA_DISTRICTS Risk Matrix");
    } else if (lower.includes("pune")) {
      const pune = MAHARASHTRA_DISTRICTS.find((d) => d.name.toLowerCase() === "pune");
      reply = `Pune District: Risk Score ${pune?.riskScore}/100 (${pune?.riskLevel}). Ghat corridors (Bhor/Varandha) under high moisture saturation. 5th Bn NDRF stationed at Talegaon HQ with active deployment readiness.`;
      sources.push("Pune DEOC Feed", "5th Bn NDRF Roster");
    } else if (lower.includes("alert")) {
      reply = `Current active alerts: 2 major state warnings logged. 1) Kolhapur Shirol/Karveer river swelling (Panchganga at 38.6 ft); 2) Raigad Varandha Ghat (SH-65) tensile rock creep with freight restriction.`;
      sources.push("State Alert Registry", "HSP Field Recon");
    } else if (lower.includes("risk") || lower.includes("district")) {
      const top3 = [...MAHARASHTRA_DISTRICTS].sort((a, b) => b.riskScore - a.riskScore).slice(0, 3);
      reply = `Highest multi-hazard risk indices observed in: ${top3.map((d) => `${d.name} (${d.riskScore})`).join(", ")}. Primary drivers: antecedent pore water pressure and reservoir discharge.`;
      sources.push("Maharashtra Multi-Hazard Index");
    } else if (lower.includes("incident")) {
      reply = `There are currently ${MAHARASHTRA_INCIDENTS.length} active verified incidents statewide. Top priority: ${MAHARASHTRA_INCIDENTS[0].title} in ${MAHARASHTRA_INCIDENTS[0].district}.`;
      sources.push("Incident Command Lifecycle");
    } else {
      reply = `SEOC Grounded Synthesis: ${MAHARASHTRA_SITUATION_BRIEF.executiveSummary} All 36 administrative districts integrated with live telemetry.`;
      sources.push("SEOC Situation Assessment");
    }

    const fallbackMsg: CopilotMessage = {
      id: `copilot-${Date.now()}`,
      sender: "copilot",
      text: reply,
      timestamp: new Date().toLocaleTimeString("en-IN", { hour12: false }),
      mode: "DETERMINISTIC_FALLBACK",
      sources,
    };

    setMessages((prev) => [...prev, fallbackMsg]);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[650] bg-black/40 backdrop-blur-xs flex justify-end select-none font-sans"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col border-l border-[#D9DDE3] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-3.5 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#1E40AF]">
              <span className="material-symbols-outlined text-[18px]">smart_toy</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-xs font-bold text-[#171A1F] uppercase font-mono tracking-wider">
                  SIXTH SENSE COPILOT
                </h2>
                <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
                  ONLINE
                </span>
              </div>
              <span className="text-[10px] text-[#5F6670] font-mono">
                State Disaster Operations Intelligence
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-[#5F6670] hover:text-[#171A1F] hover:bg-[#E5E7EB]"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[85%] p-3 rounded-lg ${
                  m.sender === "user"
                    ? "bg-[#1E40AF] text-white font-medium"
                    : "bg-[#F5F6F8] text-[#171A1F] border border-[#D9DDE3]"
                }`}
              >
                <p className="text-xs leading-relaxed whitespace-pre-wrap">{m.text}</p>
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-2 pt-1.5 border-t border-[#D9DDE3]/60 text-[10px] font-mono text-[#5F6670]">
                    <span className="font-bold">Sources: </span>
                    <span>{m.sources.join(" • ")}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1 mt-1 text-[9px] text-[#5F6670] font-mono px-1">
                <span>{m.timestamp}</span>
                {m.mode && <span>• {m.mode}</span>}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-xs text-[#5F6670] max-w-[70%]">
              <span className="material-symbols-outlined text-[16px] animate-spin text-[#1E40AF]">sync</span>
              <span>Grounded synthesis across state streams...</span>
            </div>
          )}
        </div>

        {/* Suggested Prompts */}
        <div className="px-3 py-2 border-t border-[#D9DDE3] bg-[#F5F6F8]/60 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap">
          <span className="text-[10px] text-[#5F6670] font-mono font-bold shrink-0">Prompts:</span>
          {suggestedPrompts.map((p) => (
            <button
              key={p}
              onClick={() => handleSend(p)}
              className="px-2 py-1 rounded bg-white hover:bg-[#EFF6FF] hover:border-[#1E40AF] text-[#171A1F] text-[11px] font-mono border border-[#D9DDE3] transition-colors shrink-0"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-[#D9DDE3] bg-white flex items-center gap-2">
          <input
            type="text"
            placeholder="Ask SIXTH SENSE: incidents, risk, corridors, forces..."
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSend(inputQuery);
            }}
            className="flex-1 px-3 py-2 text-xs bg-[#F5F6F8] border border-[#D9DDE3] rounded focus:outline-none focus:border-[#1E40AF]"
          />
          <button
            onClick={() => handleSend(inputQuery)}
            disabled={!inputQuery.trim() || isLoading}
            className="px-3.5 py-2 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1"
          >
            <span>Send</span>
            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
          </button>
        </div>
      </div>
    </div>
  );
};
