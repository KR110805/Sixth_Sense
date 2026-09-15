"use client";

import React from "react";
import { TrendingUp, Clock, AlertTriangle } from "lucide-react";
import { RiskAssessmentRecord } from "../../lib/api";

export const RiskTrend: React.FC<{ risk: RiskAssessmentRecord | null }> = ({ risk }) => {
  const currentScore = risk?.risk_score ?? 63;
  const trend = risk?.trend ?? "SLOW_INCREASE";

  // Simulated 24h chronological checkpoints for visualization
  const historyPoints = [
    { time: "T-24h", score: Math.max(10, currentScore - 22) },
    { time: "T-18h", score: Math.max(15, currentScore - 18) },
    { time: "T-12h", score: Math.max(20, currentScore - 12) },
    { time: "T-6h", score: Math.max(30, currentScore - 7) },
    { time: "T-3h", score: Math.max(40, currentScore - 3) },
    { time: "Current", score: currentScore },
  ];

  return (
    <div className="bg-white border border-gray-200 rounded p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between border-b border-gray-200 pb-3">
        <div>
          <h3 className="text-sm font-bold font-medium text-gray-400 text-gray-900 font-mono">
            24-Hour Hazard Index Evolution
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Temporal trajectory showing cumulative atmospheric saturation impact
          </p>
        </div>
        <span className="flex items-center gap-1 text-xs font-mono text-amber-600">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>{trend.replace("_", " ")}</span>
        </span>
      </div>

      {/* Trajectory Bar Grid */}
      <div className="grid grid-cols-6 gap-2 pt-2 items-end h-32">
        {historyPoints.map((pt, idx) => {
          const isCurrent = idx === historyPoints.length - 1;
          const barHeightPct = Math.max(12, pt.score);
          const barColor =
            pt.score > 75
              ? "bg-red-500"
              : pt.score > 50
              ? "bg-amber-500"
              : pt.score > 20
              ? "bg-yellow-500"
              : "bg-green-500";

          return (
            <div key={pt.time} className="flex flex-col items-center h-full justify-end group">
              <span className="text-[10px] font-mono text-gray-500 mb-1 group-hover:text-gray-900">
                {pt.score}
              </span>
              <div className="w-full max-w-[36px] bg-gray-100/80 rounded-t overflow-hidden h-full flex items-end">
                <div
                  className={`w-full ${barColor} transition-all duration-300 ${
                    isCurrent ? "opacity-100 ring-2 ring-gray-300" : "opacity-75"
                  }`}
                  style={{ height: `${barHeightPct}%` }}
                ></div>
              </div>
              <span
                className={`text-[10px] font-mono mt-1.5 ${
                  isCurrent ? "text-accent font-bold" : "text-gray-400"
                }`}
              >
                {pt.time}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
