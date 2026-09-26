"use client";

import React from "react";

export default function PreparednessPage() {
  const checklists = [
    {
      agency: "Maharashtra State Disaster Management Authority (SDMA / SEOC)",
      action: "Continuous multi-hazard index surveillance; synchronize with 36 District Emergency Operation Centers (DEOCs) and Mantralaya Control Room.",
      status: "ACTIVE",
    },
    {
      agency: "Public Works Department (PWD GoM) & MSRDC",
      action: "Pre-position heavy hydraulic excavators, rock-breaker rigs, and shoring materials along Mumbai-Pune Expressway (Bhor Ghat), Kasara Ghat (NH-48), and Varandha Ghat.",
      status: "DEPLOYED",
    },
    {
      agency: "Highway Safety Patrol (HSP) & Maharashtra State Police",
      action: "Establish control checkpoints at Khandala, Kasara, and Poladpur; enforce heavy vehicle restrictions and ghat speed advisories during active rainfall alerts.",
      status: "STANDBY",
    },
    {
      agency: "Directorate of Health Services (DHS GoM)",
      action: "Verify trauma blood reserves, emergency triage kits, anti-venom stock, and ICU bed availability at KEM Hospital Mumbai, Sassoon Hospital Pune, and CPR Hospital Kolhapur.",
      status: "VERIFIED",
    },
    {
      agency: "5th Battalion NDRF Pune & SDRF Battalions",
      action: "Pre-deploy flood rescue boat teams to Shirol (Kolhapur), Chiplun (Ratnagiri), and Mahad (Raigad) with inflatable Gemini boats and underwater cutting tools.",
      status: "DEPLOYED",
    },
    {
      agency: "Water Resources Department (WRD GoM)",
      action: "Automated hourly discharge monitoring at Koyna Dam (105.25 TMC), Radhanagari, Khadakwasla, and Jayakwadi; coordinate downstream flood warnings with Karnataka state authorities.",
      status: "ACTIVE",
    },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="border-b border-[#D9DDE3] pb-4">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[24px] text-[#16A34A]">checklist</span>
          <h1 className="text-xl font-bold uppercase tracking-wide font-mono text-[#171A1F]">
            MAHARASHTRA STATE DISASTER PREPAREDNESS • INTER-AGENCY READINESS
          </h1>
        </div>
        <p className="text-[13px] text-[#5F6670] mt-1">
          Inter-agency operating protocols, civil defense readiness checklists, and pre-monsoon mitigation directives across Government of Maharashtra departments.
        </p>
      </div>

      {/* Checklist items */}
      <div className="space-y-3">
        {checklists.map((c, idx) => (
          <div
            key={idx}
            className="p-4 rounded-lg bg-white border border-[#D9DDE3] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <span className="font-bold text-sm text-[#171A1F] block">{c.agency}</span>
              <p className="text-[12px] text-[#5F6670] leading-relaxed">{c.action}</p>
            </div>
            <span
              className={`text-[11px] font-mono px-3 py-1 rounded font-bold uppercase shrink-0 ${
                c.status === "DEPLOYED"
                  ? "bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]"
                  : c.status === "ACTIVE"
                  ? "bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]"
                  : "bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]"
              }`}
            >
              {c.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
