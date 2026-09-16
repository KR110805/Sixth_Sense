"use client";

import React from "react";

export default function ReportsPage() {
  return (
    <div className="max-w-[800px] mx-auto py-16 text-center">
      <span className="material-symbols-outlined text-slate-300 text-[64px]">assignment_turned_in</span>
      <h1 className="text-xl font-bold text-stitch-text-primary mt-4">Citizen Reports</h1>
      <p className="text-[13px] text-stitch-text-muted mt-2 max-w-md mx-auto leading-relaxed">
        Community-sourced incident reporting and field verification module. 
        Citizens can submit geo-tagged observations of ground conditions, 
        cracks, waterlogging, and slope deformation.
      </p>
      <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[12px] font-medium">
        <span className="material-symbols-outlined text-[16px]">construction</span>
        COMING SOON — Module Under Development
      </div>
      <p className="text-[11px] text-slate-400 mt-4 font-mono">
        SIXTH SENSE v2.0 • North-East Region Disaster Operations
      </p>
    </div>
  );
}
