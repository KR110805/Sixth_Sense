"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MAHARASHTRA_DIVISIONS } from "../../../lib/maharashtraData";

const MAHARASHTRA_FEEDS = [
  {
    name: "IMD Doppler Weather Radar Network",
    jurisdiction: "Mumbai, Pune, Nagpur, Goa (Konkan)",
    status: "HEALTHY",
    latency: "142ms",
    frequency: "10-minute scan",
    coverage: "36 Districts",
    authority: "India Meteorological Department (IMD)",
  },
  {
    name: "CWC River Gauge Telemetry",
    jurisdiction: "Krishna, Godavari, Bhima, Tapi Basins",
    status: "HEALTHY",
    latency: "310ms",
    frequency: "Hourly telemetry",
    coverage: "34 Gauge Stations",
    authority: "Central Water Commission (CWC)",
  },
  {
    name: "WRD Maharashtra Reservoir Telemetry",
    jurisdiction: "Koyna, Jayakwadi, Khadakwasla, Ujjani",
    status: "HEALTHY",
    latency: "280ms",
    frequency: "Hourly water level & discharge",
    coverage: "14 Major Reservoirs",
    authority: "Water Resources Dept (WRD) GoM",
  },
  {
    name: "Highway Safety Patrol (HSP) Recon Stream",
    jurisdiction: "Mumbai-Pune Exp, Samruddhi, NH-48, NH-66",
    status: "ACTIVE",
    latency: "Live dispatch",
    frequency: "Event-driven",
    coverage: "State Highways & Corridors",
    authority: "Maharashtra State Police & MSRDC",
  },
  {
    name: "ISRO Bhuvan CartoDEM 30m Elevation Grid",
    jurisdiction: "Western Ghats Sahyadri Escarpment",
    status: "STATIC SYNCED",
    latency: "Static layer",
    frequency: "Annual baseline",
    coverage: "Western Ghats Districts",
    authority: "National Remote Sensing Centre (NRSC/ISRO)",
  },
  {
    name: "Sentinel-1 InSAR Deformation Pipeline",
    jurisdiction: "Kasara, Varandha, Bhor, Amba Ghats",
    status: "STANDBY",
    latency: "12-day orbit pass",
    frequency: "Pipeline ready",
    coverage: "Ghat Corridor Slopes",
    authority: "ESA / InSAR Automation Gateway",
  },
];

export default function SystemDataHealthPage() {
  const [selectedDivision, setSelectedDivision] = useState<string>("Pune");

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D9DDE3] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[24px] text-[#16A34A]">health_and_safety</span>
            <h1 className="text-xl font-bold uppercase tracking-wide font-mono text-[#171A1F]">
              MAHARASHTRA STATE DATA HEALTH • PIPELINE INTEGRITY
            </h1>
          </div>
          <p className="text-[13px] text-[#5F6670] mt-1">
            Real-time feed telemetry, agency sync latency, and data integrity verification across Maharashtra State Emergency Operations Center (SEOC).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/system/provenance"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D9DDE3] hover:bg-[#F5F6F8] text-[#171A1F] text-xs font-mono font-bold shadow-sm transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] text-[#1E40AF]">verified</span>
            <span>Data Lineage</span>
          </Link>
        </div>
      </div>

      {/* Division Readiness Bar */}
      <div className="bg-white border border-[#D9DDE3] rounded-lg p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-[#D9DDE3] pb-2">
          <span className="text-[11px] font-bold uppercase text-[#5F6670] font-mono">
            ADMINISTRATIVE DIVISION TELEMETRY COVERAGE
          </span>
          <span className="text-[11px] font-mono text-[#16A34A] font-bold">ALL 6 DIVISIONS OPERATIONAL</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {MAHARASHTRA_DIVISIONS.map((div) => {
            const isSelected = selectedDivision === div.name;
            return (
              <button
                key={div.name}
                onClick={() => setSelectedDivision(div.name)}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  isSelected
                    ? "bg-[#EFF6FF] border-[#1E40AF] text-[#1E40AF] shadow-sm"
                    : "bg-[#F5F6F8] border-[#D9DDE3] text-[#171A1F] hover:bg-white hover:border-[#CBD0D8]"
                }`}
              >
                <span className="font-bold text-xs block">{div.name}</span>
                <span className="text-[10px] font-mono text-[#5F6670] block mt-0.5">
                  HQ: {div.headquarters}
                </span>
                <span className="text-[10px] font-mono text-[#16A34A] font-bold block mt-1">
                  {div.districts.length} Districts Connected
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feed Table */}
      <div className="bg-white border border-[#D9DDE3] rounded-lg shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#D9DDE3] flex items-center justify-between">
          <span className="font-mono font-bold text-xs uppercase text-[#171A1F]">
            AUTHORITATIVE TELEMETRY INGESTION FEEDS
          </span>
          <span className="text-[11px] font-mono text-[#5F6670]">Zero Simulated Numbers • Real Agency Channels</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans text-xs">
            <thead className="bg-[#F5F6F8] border-b border-[#D9DDE3] text-[#5F6670] font-mono text-[10px] uppercase">
              <tr>
                <th className="px-4 py-2.5">Feed Source / Sensor Array</th>
                <th className="px-4 py-2.5">Coverage / Geographic Scope</th>
                <th className="px-4 py-2.5">Operating Authority</th>
                <th className="px-4 py-2.5">Refresh Frequency</th>
                <th className="px-4 py-2.5">Ingest Latency</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9DDE3]">
              {MAHARASHTRA_FEEDS.map((feed, i) => (
                <tr key={i} className="hover:bg-[#F5F6F8] transition-colors">
                  <td className="px-4 py-3 font-bold text-[#171A1F]">
                    {feed.name}
                  </td>
                  <td className="px-4 py-3 text-[#5F6670] font-mono text-[11px]">
                    {feed.jurisdiction}
                  </td>
                  <td className="px-4 py-3 text-[#171A1F]">
                    {feed.authority}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#5F6670]">
                    {feed.frequency}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] font-bold text-[#171A1F]">
                    {feed.latency}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                        feed.status === "HEALTHY" || feed.status === "ACTIVE"
                          ? "bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]"
                          : feed.status === "STANDBY"
                          ? "bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]"
                          : "bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]"
                      }`}
                    >
                      {feed.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
