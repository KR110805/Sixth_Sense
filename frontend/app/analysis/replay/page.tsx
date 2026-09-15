"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, History, ShieldAlert } from "lucide-react";
import { HistoricalReplayLab } from "../../../components/HistoricalReplayLab";

export default function HistoricalReplayPage() {
  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-8">
      {/* Navigation Header */}
      <div className="flex items-center justify-between">
        <Link
          href="/analysis"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Risk Analysis</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded bg-amber-500/10 text-amber-600 font-mono text-xs border border-amber-500/30 font-bold font-medium text-gray-400">
            HISTORICAL EVENT REPLAY
          </span>
        </div>
      </div>

      {/* Replay Notice */}
      <div className="p-3 bg-white border border-gray-200 rounded text-xs font-mono text-gray-500 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong className="text-gray-700 uppercase">DEMO FOUNDATION DISCLAIMER:</strong> Past event replay demonstrates how the deterministic multi-source risk engine and physical alarm hub would have processed historical observations. This simulation does NOT constitute proof of real-time prediction capability for the historical event.
        </div>
      </div>

      {/* Main Historical Replay Lab Component */}
      <div className="bg-white border border-gray-200 rounded p-4 sm:p-5">
        <HistoricalReplayLab />
      </div>
    </div>
  );
}
