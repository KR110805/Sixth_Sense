"use client";

import React from "react";
import Link from "next/link";
import { History, ArrowRight, ShieldCheck, AlertTriangle, Clock } from "lucide-react";

export const HistoricalValidationPreview: React.FC = () => {
  const timelineSteps = [
    { time: "T - 24h", risk: 34, level: "MODERATE", note: "Continuous monsoon rain (85 mm)", color: "border-yellow-500/40 text-yellow-600 bg-yellow-500/10" },
    { time: "T - 12h", risk: 52, level: "HIGH", note: "Pore pressure rises (18 kPa) — Earliest Elevated Signal", color: "border-amber-500/40 text-amber-600 bg-amber-500/10" },
    { time: "T - 6h", risk: 72, level: "HIGH", note: "Cloudburst surge (38 mm/h); shear creep accelerating", color: "border-amber-500/50 text-amber-600 bg-amber-500/15" },
    { time: "T - 2h", risk: 84, level: "CRITICAL", note: "Saturation threshold breach (325 mm 24h total)", color: "border-red-500/50 text-red-600 bg-red-500/15" },
    { time: "T - 0", risk: 93, level: "CRITICAL", note: "REPORTED INCIDENT: Multi-location slope failures along NH-6", color: "border-red-500 text-red-600 bg-red-50 font-bold" },
  ];

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 text-gray-900 shadow-sm">
      <div className="flex flex-wrap items-center justify-between pb-3 border-b border-gray-200 mb-3 gap-2">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-accent" />
          <h3 className="font-mono font-bold text-sm text-gray-900 font-medium">
            CAN WE SEE THE SIGNAL EARLY? — RETROSPECTIVE VALIDATION
          </h3>
        </div>
        <Link
          href="/analysis/validation"
          className="text-xs font-mono text-accent hover:text-accent flex items-center gap-1 font-semibold"
        >
          <span>Explore All 3 Historical Replays</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="mb-3">
        <div className="flex items-center justify-between text-xs font-mono text-gray-500">
          <span className="font-semibold text-gray-700">
            Case Benchmark: East Khasi Hills (Shillong / Cherrapunji) Extreme Rainfall (June 2022)
          </span>
          <span className="text-[11px] text-green-600 font-semibold bg-green-50 px-2 py-0.5 rounded border border-emerald-500/30">
            Earliest Elevated Warning: T - 12h
          </span>
        </div>
        <p className="text-xs text-gray-600 font-sans mt-1 leading-relaxed">
          When the authentic environmental conditions preceding this historical event are replayed, the deterministic risk indicator rises 12 hours before the reported mass slope failure.
        </p>
      </div>

      {/* Horizontal Timeline Visualization */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 my-4">
        {timelineSteps.map((step, idx) => (
          <div
            key={idx}
            className={`p-2.5 rounded border flex flex-col justify-between font-mono text-xs ${step.color}`}
          >
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-bold">{step.time}</span>
                <span className="text-[10px] px-1 py-0.2 rounded border uppercase">{step.level}</span>
              </div>
              <div className="text-xl font-extrabold my-1">
                {step.risk} <span className="text-xs font-normal opacity-70">/100</span>
              </div>
            </div>
            <p className="text-[10px] font-sans opacity-85 mt-1 leading-tight">
              {step.note}
            </p>
          </div>
        ))}
      </div>

      {/* Mandatory Scientific Disclaimer */}
      <div className="p-2.5 bg-gray-50/90 border border-gray-200 rounded flex items-start gap-2 text-[11px] text-gray-500 font-mono">
        <ShieldCheck className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
        <div className="leading-normal">
          <span className="text-gray-600 font-semibold">Scientific Transparency: </span>
          Historical replay demonstrates retrospective signal detection using available observations. It does not constitute a claim of operational landslide prediction accuracy.
        </div>
      </div>
    </div>
  );
};
