"use client";

import React from "react";

export default function HistoricalEventsPage() {
  const events = [
    {
      id: "HIST-1993-LTR",
      name: "1993 Killari (Latur) Intraplate Earthquake",
      date: "September 30, 1993",
      magnitude: "Mw 6.2 (Depth 10 km)",
      consequence: "Devastating damage across Killari and 52 villages in Latur and Osmanabad (Dharashiv). Catalyzed India's modern disaster management institutional framework.",
      provenance: "National Centre for Seismology & Government of Maharashtra Official Inquiry",
    },
    {
      id: "HIST-2005-BOM",
      name: "2005 Mumbai-Konkan Extreme Cloudburst & Deluge",
      date: "July 26, 2005",
      rainfall: "944 mm in 24 hours (Santacruz Observatory)",
      consequence: "Catastrophic urban inundation of Mumbai Metropolitan Region, Mithi River overflow, and railway/airport shutdown.",
      provenance: "IMD Synoptic Archive & Chitale Committee Disaster Report",
    },
    {
      id: "HIST-2014-MLN",
      name: "2014 Malin Landslide (Pune District)",
      date: "July 30, 2014",
      rainfall: "108 mm continuous high-intensity rainfall over 48 hours",
      consequence: "Massive debris avalanche buried entire village in Ambegaon taluka. Led to establishment of automated rain-gauge networks across Sahyadri Ghats.",
      provenance: "Geological Survey of India (GSI) & Pune District Collectorate Report",
    },
    {
      id: "HIST-2019-KLP",
      name: "2019 Kolhapur-Sangli Krishna & Panchganga Basin Inundation",
      date: "August 2019",
      rainfall: "Continuous extreme precipitation in Koyna & Radhanagari catchments",
      consequence: "Severe river swelling, submerging NH-48 Pune-Bengaluru Highway for over 9 days, isolating Kolhapur city.",
      provenance: "Vadnere Committee Report & Maharashtra Water Resources Department",
    },
    {
      id: "HIST-2021-CHP",
      name: "2021 Chiplun Flash Flood & Taliye (Raigad) Landslide",
      date: "July 22, 2021",
      rainfall: "Over 400 mm in 24 hours in Western Ghats Konkan catchments",
      consequence: "Vashishti River flash surge inundated Chiplun bazaar to 12 feet; catastrophic hillside collapse at Taliye, Mahad taluka.",
      provenance: "SDMA Maharashtra & Ratnagiri / Raigad DDMA Forensic Record",
    },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="border-b border-[#D9DDE3] pb-4">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[24px] text-[#1E40AF]">history</span>
          <h1 className="text-xl font-bold uppercase tracking-wide font-mono text-[#171A1F]">
            MAHARASHTRA HISTORICAL DISASTER FORENSICS &amp; EVENT ARCHIVE
          </h1>
        </div>
        <p className="text-[13px] text-[#5F6670] mt-1">
          Authoritative archive of documented Maharashtra disaster catastrophes: precipitation signatures, geotechnical failure triggers, and institutional response findings.
        </p>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="p-5 rounded-lg bg-white border border-[#D9DDE3] shadow-sm space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-[#D9DDE3] pb-2">
              <span className="font-mono font-bold text-xs text-[#B45309]">{ev.id}</span>
              <span className="text-[11px] font-mono text-[#5F6670]">{ev.date}</span>
            </div>

            <h3 className="text-base font-bold text-[#171A1F]">{ev.name}</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#5F6670] pt-1">
              <div>
                <strong className="text-[#171A1F]">Hazard Signature: </strong>
                <span>{ev.rainfall || ev.magnitude}</span>
              </div>
              <div>
                <strong className="text-[#171A1F]">Consequence &amp; Impact: </strong>
                <span>{ev.consequence}</span>
              </div>
            </div>

            <div className="text-[11px] font-mono text-[#5F6670] pt-2 border-t border-[#D9DDE3] flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px] text-[#1E40AF]">verified</span>
              <span>Authority: {ev.provenance}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
