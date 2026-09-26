"use client";

import React from "react";
import Link from "next/link";

export default function SpecializedRiskPage() {
  const modules = [
    {
      title: "Specialized Physical Risk Map",
      href: "/specialized-risk/map",
      icon: "map",
      badge: "PILOT GIS",
      desc: "Slope GIS, Bhuvan CartoDEM 30m morphometry, and corridor exposure from the 3-station environmental research pilot.",
    },
    {
      title: "Historical Event Replay Lab",
      href: "/specialized-risk/replay",
      icon: "replay",
      badge: "RESEARCH ARCHIVE",
      desc: "Step through documented past catastrophes with authentic telemetry reconstruction and deterministic physics replay.",
    },
    {
      title: "Emergency Response Protocol Simulator",
      href: "/specialized-risk/protocol",
      icon: "account_tree",
      badge: "DISPATCH LOGIC",
      desc: "Interactive alert escalation graph, multi-agency dispatch workflows, and physical buzzer trigger simulation.",
    },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Return to Command Center Link */}
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E40AF] hover:text-[#1D4ED8] font-mono"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Return to Maharashtra State Operations Center</span>
        </Link>
        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-[#D9DDE3] text-[#5F6670]">
          RESEARCH SUBSYSTEM • STANDALONE
        </span>
      </div>

      {/* Prominent Formal Header & Isolation Disclaimer */}
      <div className="bg-white border-2 border-[#D9DDE3] rounded-lg p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#D9DDE3] pb-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[24px] text-[#1E40AF]">science</span>
            <div>
              <h1 className="text-xl font-bold uppercase tracking-wide font-mono text-[#171A1F]">
                SPECIALIZED RISK PREDICTION • MODEL RESEARCH SUITE
              </h1>
              <span className="text-[11px] font-mono text-[#5F6670] uppercase">
                Geotechnical • Historical Reconstructed Baseline
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold px-2 py-1 rounded bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
              RESEARCH PILOT ARCHIVE
            </span>
          </div>
        </div>

        {/* Regulatory & Scoping Box */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 font-mono text-[11px]">
          <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
            <span className="font-bold text-[#171A1F] uppercase block">Data Scope:</span>
            <p className="text-[#5F6670] font-sans text-xs">
              Historical / reconstructed environmental pilot data (Guwahati, Shillong, Tawang pilot stations).
            </p>
          </div>
          <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
            <span className="font-bold text-[#171A1F] uppercase block">Purpose &amp; Boundary:</span>
            <p className="text-[#5F6670] font-sans text-xs">
              Model demonstration and specialized prediction research. This section is strictly isolated and does NOT represent current Maharashtra operational conditions.
            </p>
          </div>
        </div>
      </div>

      {/* Module Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {modules.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="p-5 rounded-lg bg-white border border-[#D9DDE3] hover:border-[#1E40AF] hover:shadow-md transition-all flex flex-col justify-between group shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#1E40AF]">
                  <span className="material-symbols-outlined text-[24px]">{m.icon}</span>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#5F6670]">
                  {m.badge}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#171A1F] group-hover:text-[#1E40AF] transition-colors mt-4">
                {m.title}
              </h3>
              <p className="text-[12px] text-[#5F6670] font-sans mt-2 leading-relaxed">
                {m.desc}
              </p>
            </div>
            <div className="pt-3 border-t border-[#D9DDE3] mt-5 flex items-center justify-between text-[#1E40AF] font-bold text-[12px] font-mono">
              <span>Open Pilot Module</span>
              <span className="material-symbols-outlined text-[16px] group-hover:translate-x-1 transition-transform">
                arrow_forward
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
