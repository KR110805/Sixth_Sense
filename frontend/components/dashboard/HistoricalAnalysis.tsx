"use client";

import React from "react";
import { useDashboard } from "./DashboardContext";
import { HistoricalReplayLab } from "../HistoricalReplayLab";
import { X, History, AlertTriangle, ArrowLeft } from "lucide-react";

export const HistoricalAnalysis: React.FC = () => {
  const { historicalReplayOpen, setHistoricalReplayOpen } = useDashboard();

  if (!historicalReplayOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-2 md:p-6 animate-in fade-in">
      <div className="w-full max-w-6xl bg-white border border-gray-200 rounded-2xl shadow-lg overflow-hidden flex flex-col h-[92vh]">
        {/* Modal Top Header with Strong Warning Banner */}
        <div className="p-4 border-b border-gray-200 bg-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-amber-950 text-amber-600 border border-amber-800">
                <History className="w-4 h-4" />
              </span>
              <h2 className="text-base font-bold text-gray-900">
                Historical Analysis Lab — Event Replay
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-amber-950 text-amber-300 border border-amber-700">
                HISTORICAL REPLAY / COUNTERFACTUAL SIMULATION
              </span>
              <span className="text-xs text-gray-500 hidden sm:inline">
                Past disaster event evaluation • Strictly separated from Live Monitoring
              </span>
            </div>
          </div>

          <button
            id="btn-close-replay"
            onClick={() => setHistoricalReplayOpen(false)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-100 text-gray-700 text-xs font-semibold transition-colors border border-gray-300"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Live Monitoring</span>
          </button>
        </div>

        {/* Lab Content Body */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50/40">
          <HistoricalReplayLab />
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-xs font-mono text-gray-500">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Replay events contain reconstructed historical observations & sensor telemetry</span>
          </div>
          <button
            onClick={() => setHistoricalReplayOpen(false)}
            className="text-accent hover:text-accent font-semibold"
          >
            Close Replay [Esc]
          </button>
        </div>
      </div>
    </div>
  );
};
