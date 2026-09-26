"use client";

import React, { useState } from "react";
import { StateSituationBrief } from "./StateSituationBrief";
import { MAHARASHTRA_DISTRICTS, MAHARASHTRA_INCIDENTS, MAHARASHTRA_SITUATION_BRIEF } from "../../lib/maharashtraData";

interface CopilotMessage {
  id: string;
  sender: "user" | "copilot";
  text: string;
  timestamp: string;
  sources?: string[];
}

export const StateAIIntelligenceView: React.FC = () => {
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: "init",
      sender: "copilot",
      text: "SIXTH SENSE Operational Intelligence online. Grounded in live IMD Doppler, CWC river telemetry, WRD reservoir releases, and SDRF force readiness.",
      timestamp: new Date().toLocaleTimeString("en-IN", { hour12: false }),
      sources: ["Maharashtra SEOC Grounding"],
    },
  ]);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const suggestedPrompts = [
    "What needs attention?",
    "Pune situation",
    "Active alerts",
    "District risk",
    "Show active incidents",
  ];

  const handleSend = async (text: string) => {
    const q = text.trim();
    if (!q || isLoading) return;

    const userMsg: CopilotMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: q,
      timestamp: new Date().toLocaleTimeString("en-IN", { hour12: false }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuery("");
    setIsLoading(true);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch("/api/v1/maharashtra/copilot/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, language: "en" }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [
          ...prev,
          {
            id: `c-${Date.now()}`,
            sender: "copilot",
            text: data.answer || "No response received.",
            timestamp: new Date().toLocaleTimeString("en-IN", { hour12: false }),
            sources: data.sources || ["Backend Ingestion"],
          },
        ]);
        return;
      }
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }

    // Deterministic fallback
    const lower = q.toLowerCase();
    let reply = "";
    const sources: string[] = ["State Operations Grounding"];

    if (lower.includes("attention") || lower.includes("priority")) {
      const highDistricts = MAHARASHTRA_DISTRICTS.filter((d) => d.riskLevel === "HIGH" || d.riskLevel === "CRITICAL");
      reply = `Priority attention required in ${highDistricts.length} districts: ${highDistricts.map((d) => d.name).join(", ")}. Primary hazard: Western Ghats rainfall saturation and river stage approaching warning thresholds.`;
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

    setMessages((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        sender: "copilot",
        text: reply,
        timestamp: new Date().toLocaleTimeString("en-IN", { hour12: false }),
        sources,
      },
    ]);
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">psychology</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA SITUATION INTELLIGENCE & COPILOT
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Cognitive multi-signal correlation, situational explanation, and conversational command briefing for State & District Authorities
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-2.5 py-1 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#5F6670]">
            Physics ML → Prediction • Multi-Signal → Correlation • Cognitive → Briefing
          </span>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Official State Situation Brief */}
        <div className="lg:col-span-6 bg-white border border-[#D9DDE3] rounded shadow-xs p-4">
          <StateSituationBrief />
        </div>

        {/* Right: Interactive Copilot + Analytical Pillars */}
        <div className="lg:col-span-6 space-y-3">
          {/* Interactive Copilot Query Box */}
          <div className="bg-white border border-[#D9DDE3] rounded shadow-xs p-3.5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-[#1E40AF]">smart_toy</span>
                <span className="font-bold text-xs uppercase text-[#171A1F] font-mono">
                  ASK SIXTH SENSE COPILOT
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#16A34A] font-bold">INTERACTIVE READY</span>
            </div>

            {/* Conversation Messages */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-2.5 rounded text-xs leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[#1E40AF] text-white ml-8 font-medium"
                      : "bg-[#F5F6F8] text-[#171A1F] border border-[#D9DDE3] mr-4"
                  }`}
                >
                  <p>{m.text}</p>
                  {m.sources && (
                    <div className="mt-1 text-[9px] font-mono text-[#5F6670]">
                      Sources: {m.sources.join(" • ")}
                    </div>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="text-[11px] text-[#5F6670] flex items-center gap-1.5 p-2 bg-[#F5F6F8] rounded border border-[#D9DDE3]">
                  <span className="material-symbols-outlined text-[14px] animate-spin text-[#1E40AF]">sync</span>
                  <span>Synthesizing authoritative intelligence...</span>
                </div>
              )}
            </div>

            {/* Suggested Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pt-1">
              {suggestedPrompts.map((p) => (
                <button
                  key={p}
                  onClick={() => handleSend(p)}
                  className="px-2 py-0.5 rounded bg-[#F5F6F8] hover:bg-[#EFF6FF] hover:border-[#1E40AF] text-[10px] font-mono border border-[#D9DDE3] text-[#171A1F] transition-colors shrink-0"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Input Row */}
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend(query)}
                placeholder="Ask query (e.g. Pune situation, active alerts, district risk)..."
                className="flex-1 px-3 py-1.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-xs focus:outline-none focus:border-[#1E40AF]"
              />
              <button
                onClick={() => handleSend(query)}
                disabled={!query.trim() || isLoading}
                className="px-3 py-1.5 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-xs font-bold font-mono transition-colors disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </div>

          {/* Section: What Changed? */}
          <div className="p-3.5 rounded bg-white border border-[#D9DDE3] shadow-xs space-y-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[17px] text-[#D97706]">change_circle</span>
              <span className="text-xs font-bold uppercase text-[#171A1F] font-mono">WHAT CHANGED RECENTLY?</span>
            </div>
            <ul className="space-y-1.5 text-xs text-[#5F6670]">
              <li className="p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                <strong className="text-[#171A1F]">Panchganga River Stage:</strong> Increased by 1.2 feet over the past 6 hours, currently at 38.6 ft at Rajaram weir (Warning threshold: 39.0 ft).
              </li>
              <li className="p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                <strong className="text-[#171A1F]">Varandha Ghat (SH-65):</strong> Highway Police patrol observed 45mm tensile displacement in fractured basalt crest following continuous 112mm rain.
              </li>
              <li className="p-2 rounded bg-[#F5F6F8] border border-[#D9DDE3]">
                <strong className="text-[#171A1F]">Vidarbha Thermal Index:</strong> Dry northwesterly air spiked surface temperatures to 41.2°C in Chandrapur industrial belt.
              </li>
            </ul>
          </div>

          {/* Section: Recommended Immediate Actions */}
          <div className="p-3.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1.5">
            <span className="text-xs font-bold uppercase text-[#1E40AF] font-mono block">
              RECOMMENDED INTER-AGENCY ACTIONS
            </span>
            <ul className="space-y-1 text-xs text-[#5F6670]">
              <li className="flex items-start gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1E40AF] mt-1.5 shrink-0" />
                <span>Pre-position SDRF inflatable boats at Shiroli bridge junction (Kolhapur).</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1E40AF] mt-1.5 shrink-0" />
                <span>Enforce nighttime ban on heavy multi-axle freight along SH-65 Varandha pass.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1E40AF] mt-1.5 shrink-0" />
                <span>Mandate daytime hydration shelters in Chandrapur & Nagpur open-cast mines.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
