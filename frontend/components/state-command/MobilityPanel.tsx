"use client";

import React, { useState } from "react";
import { MAHARASHTRA_CORRIDORS, MaharashtraCorridor } from "../../lib/maharashtraData";
import { StateMap } from "./StateMap";

export const MobilityPanel: React.FC = () => {
  const [selectedCorridor, setSelectedCorridor] = useState<MaharashtraCorridor | null>(null);

  const constrainedCorridors = MAHARASHTRA_CORRIDORS.filter((c) => c.status !== "NORMAL");

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">alt_route</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA MOBILITY & HIGHWAY CORRIDORS
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Expressway lifelines, Western Ghats mountain pass constraints, and emergency response convoy routing
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] px-2 py-1 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#5F6670] font-mono">
            HSP & MSRDC Telemetry
          </span>
          <span className="text-[10px] px-2 py-1 rounded bg-[#FEF3C7] border border-[#FDE68A] text-[#D97706] font-bold font-mono">
            {constrainedCorridors.length} GHAT CORRIDORS CAUTION
          </span>
        </div>
      </div>

      {/* TOP COMPACT STATUS STRIP */}
      <div className="bg-white border border-[#D9DDE3] rounded shadow-xs p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase text-[#5F6670] font-mono">Road State:</span>
          <span className="font-bold text-[#16A34A] font-mono">PASSABLE IN PLAINS</span>
          <span className="text-[#D9DDE3]">•</span>
          <span className="text-[#D97706] font-medium">Ghat Caution: Varandha & Kasara</span>
        </div>
        <div className="flex items-center gap-4 text-[11px] font-mono">
          <div>
            <span className="text-[#5F6670]">Samruddhi Mahamarg: </span>
            <strong className="text-[#16A34A]">CLEAR (701 km)</strong>
          </div>
          <div className="border-l border-[#D9DDE3] pl-3">
            <span className="text-[#5F6670]">Mumbai-Pune Expwy: </span>
            <strong className="text-[#D97706]">SLOW (72 km/h)</strong>
          </div>
          <div className="border-l border-[#D9DDE3] pl-3">
            <span className="text-[#5F6670]">NH-66 Konkan: </span>
            <strong className="text-[#D97706]">CAUTION (52 km/h)</strong>
          </div>
        </div>
      </div>

      {/* MAP & CORRIDORS STATUS LEDGER */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Real Maharashtra GIS Map with Corridors */}
        <div className="xl:col-span-6 bg-white rounded border border-[#D9DDE3] shadow-xs overflow-hidden h-[500px]">
          <StateMap onSelectRoad={(road) => setSelectedCorridor(road)} heightClassName="h-full" />
        </div>

        {/* Highway / Corridor Status Ledger */}
        <div className="xl:col-span-6 bg-white rounded border border-[#D9DDE3] shadow-xs flex flex-col justify-between overflow-hidden">
          <div className="p-3.5 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wide text-[#171A1F] font-mono">
                HIGHWAY / CORRIDOR STATUS LEDGER
              </span>
              <div className="text-[10px] text-[#5F6670] font-mono mt-0.5">
                {MAHARASHTRA_CORRIDORS.length} MONITORED CRITICAL LIFELINES
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-[#D9DDE3] text-[#5F6670]">
              State Traffic Police Baseline
            </span>
          </div>

          <div className="flex-1 overflow-x-auto overflow-y-auto max-h-[400px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F6F8] border-b border-[#D9DDE3] text-[#5F6670] font-mono text-[10px] uppercase sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 px-3 font-bold">Corridor</th>
                  <th className="py-2.5 px-3 font-bold">Route Type</th>
                  <th className="py-2.5 px-3 font-bold text-center">Length</th>
                  <th className="py-2.5 px-3 font-bold text-center">Speed</th>
                  <th className="py-2.5 px-3 font-bold">Restriction</th>
                  <th className="py-2.5 px-3 font-bold text-center">Status</th>
                  <th className="py-2.5 px-3 font-bold text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9DDE3]">
                {MAHARASHTRA_CORRIDORS.map((c) => {
                  const isSelected = selectedCorridor?.id === c.id;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedCorridor(c)}
                      className={`hover:bg-[#F5F6F8] transition-colors cursor-pointer group ${
                        isSelected ? "bg-[#EFF6FF]" : ""
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-xs text-[#171A1F] group-hover:text-[#1E40AF]">
                          {c.name}
                        </div>
                        <div className="text-[10px] text-[#5F6670] truncate max-w-[160px]">
                          {c.connects}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-1.5 py-0.5 rounded font-mono text-[10px] font-bold bg-[#F5F6F8] text-[#5F6670] border border-[#D9DDE3]">
                          {c.routeType}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-[11px] text-[#171A1F]">
                        {c.lengthKm} km
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-[11px]">
                        <span className={c.averageSpeedKmph < 60 ? "text-[#D97706] font-bold" : "text-[#16A34A] font-semibold"}>
                          {c.averageSpeedKmph} km/h
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[10px] max-w-[180px]">
                        {c.activeRestriction ? (
                          <span className="text-[#D97706] font-medium bg-[#FEF3C7] px-1.5 py-0.5 rounded border border-[#FDE68A] block truncate">
                            ⚠️ {c.activeRestriction}
                          </span>
                        ) : (
                          <span className="text-[#16A34A] font-mono">NORMAL TRANSIT</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase ${
                            c.status === "NORMAL"
                              ? "bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]"
                              : "bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]"
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCorridor(c);
                          }}
                          className="px-2 py-0.5 rounded bg-white hover:bg-[#EFF6FF] text-[#1E40AF] text-[11px] font-medium border border-[#D9DDE3] transition-colors"
                        >
                          Trace
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-2.5 bg-[#F5F6F8] border-t border-[#D9DDE3] text-[10px] text-[#5F6670] flex items-center justify-between">
            <span>DISASTER ROUTING: Heavy convoys coordinate with Highway Safety Patrol (HSP) VHF Band 3</span>
            <span className="font-mono text-[#1E40AF] font-bold">CALIBRATED TRANSIT MODEL</span>
          </div>
        </div>
      </div>
    </div>
  );
};
