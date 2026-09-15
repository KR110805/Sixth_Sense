"use client";

import React from "react";
import Link from "next/link";
import { Cpu, ArrowRight, Layers, Workflow, Bell, Database, Radio } from "lucide-react";

export const SystemArchitecturePreview: React.FC = () => {
  const pipelineStages = [
    { title: "Official Sources", desc: "IMD, MOSDAC, In-Situ Sensors, CartoDEM", icon: Database },
    { title: "n8n Orchestration", desc: "Automated ingestion & scheduled triggers", icon: Workflow },
    { title: "Validation Engine", desc: "Provenance checks & unit normalization", icon: Layers },
    { title: "Risk Intelligence", desc: "Deterministic multi-channel evaluation", icon: Cpu },
    { title: "Alert & Actuation", desc: "SDMA, WebSockets & WiFi Alarm", icon: Bell },
  ];

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 text-gray-900 shadow-sm">
      <div className="flex flex-wrap items-center justify-between pb-3 border-b border-gray-200 mb-3 gap-2">
        <div className="flex items-center gap-2">
          <Workflow className="w-4 h-4 text-accent" />
          <h3 className="font-mono font-bold text-sm text-gray-900 font-medium">
            HOW THE SYSTEM WORKS — OPERATIONAL ARCHITECTURE
          </h3>
        </div>
        <Link
          href="/architecture"
          className="text-xs font-mono text-accent hover:text-accent flex items-center gap-1 font-semibold"
        >
          <span>Open Interactive n8n Workflow Demo</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Engineering Pipeline Flow */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 my-3 font-mono text-xs">
        {pipelineStages.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <div
              key={idx}
              className="p-3 bg-gray-50 border border-gray-200/90 rounded flex flex-col justify-between hover:border-gray-300 transition"
            >
              <div>
                <div className="flex items-center justify-between text-gray-500 text-[10px] mb-2">
                  <span>STEP 0{idx + 1}</span>
                  <Icon className="w-4 h-4 text-accent" />
                </div>
                <h4 className="font-bold text-gray-900 text-xs mb-1">{stage.title}</h4>
                <p className="text-[11px] text-gray-500 font-sans leading-tight">
                  {stage.desc}
                </p>
              </div>
              {idx < 4 && (
                <div className="hidden sm:block mt-2 pt-1 text-right text-gray-400">
                  <span>→</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-gray-200 text-[11px] font-mono text-gray-500">
        <span className="text-gray-400">Architecture Paradigm: Transparent Engineering Pipeline (Zero Black-Box LLM in Risk Loop)</span>
        <Link href="/architecture" className="text-accent hover:text-accent underline underline-offset-2">
          View End-to-End Execution Trace
        </Link>
      </div>
    </div>
  );
};
