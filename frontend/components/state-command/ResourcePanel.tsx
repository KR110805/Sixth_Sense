"use client";

import React, { useState } from "react";
import {
  MAHARASHTRA_RESPONSE_FORCES,
  MaharashtraResponseForce,
} from "../../lib/maharashtraData";

export const ResourcePanel: React.FC = () => {
  const [selectedForce, setSelectedForce] = useState<MaharashtraResponseForce | null>(null);

  const totalPersonnel = MAHARASHTRA_RESPONSE_FORCES.reduce((acc, f) => acc + f.personnelStrength, 0);
  const totalDeployed = MAHARASHTRA_RESPONSE_FORCES.reduce((acc, f) => acc + f.deployedCount, 0);

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#16A34A]">local_shipping</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA EMERGENCY RESPONSE FORCE MANIFEST
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Authoritative force readiness, equipment manifests, and operational deployment for NDRF, SDRF, Coast Guard, and DDMA Rapid Response teams
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-2.5 py-1 rounded bg-[#DCFCE7] border border-[#BBF7D0] text-[#16A34A] font-bold">
            {totalPersonnel} TOTAL PERSONNEL
          </span>
          <span className="px-2.5 py-1 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E40AF] font-bold">
            {totalDeployed} DEPLOYED IN FIELD
          </span>
        </div>
      </div>

      {/* Response Force Manifest Table */}
      <div className="bg-white border border-[#D9DDE3] rounded shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D9DDE3] text-[10px] text-[#5F6670] bg-[#F5F6F8] font-mono uppercase tracking-wider">
                <th className="py-3 px-4 font-bold">Unit / Force</th>
                <th className="py-3 px-4 font-bold">Force Type</th>
                <th className="py-3 px-4 font-bold">Station / HQ</th>
                <th className="py-3 px-4 font-bold text-center">Strength</th>
                <th className="py-3 px-4 font-bold text-center">Deployed</th>
                <th className="py-3 px-4 font-bold">Equipment Profile</th>
                <th className="py-3 px-4 font-bold text-center">Readiness</th>
                <th className="py-3 px-4 font-bold">Command Contact</th>
                <th className="py-3 px-4 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9DDE3]">
              {MAHARASHTRA_RESPONSE_FORCES.map((force) => (
                <tr
                  key={force.id}
                  onClick={() => setSelectedForce(force)}
                  className="hover:bg-[#F5F6F8] transition-colors cursor-pointer group"
                >
                  <td className="py-3 px-4">
                    <div className="font-bold text-xs text-[#171A1F] group-hover:text-[#1E40AF]">
                      {force.name}
                    </div>
                    <div className="text-[10px] text-[#5F6670] font-mono">
                      {force.id}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-[11px] text-[#1E40AF]">
                    {force.forceType}
                  </td>
                  <td className="py-3 px-4 text-[#5F6670]">
                    <div className="font-medium text-[#171A1F]">{force.headquartersDistrict}</div>
                    <div className="text-[10px]">{force.stationedAt}</div>
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-bold text-sm text-[#171A1F]">
                    {force.personnelStrength}
                  </td>
                  <td className="py-3 px-4 text-center font-mono">
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]">
                      {force.deployedCount}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#5F6670] max-w-[220px]">
                    <div className="text-[11px] truncate text-[#171A1F]">
                      {force.equipmentManifest.slice(0, 2).join(", ")}
                    </div>
                    <div className="text-[10px] text-[#5F6670]">
                      +{force.equipmentManifest.length - 2} specialized equipment kits
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
                      {force.operationalReadiness}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#5F6670] font-mono text-[11px] truncate max-w-[150px]">
                    {force.contactOfficer}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedForce(force);
                      }}
                      className="px-2.5 py-1 rounded bg-[#F5F6F8] hover:bg-[#EFF6FF] text-[#1E40AF] font-medium text-[11px] border border-[#D9DDE3] transition-colors"
                    >
                      Manifest
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Provenance Notice */}
      <div className="p-3 rounded bg-white border border-[#D9DDE3] text-[10px] text-[#5F6670]">
        <strong>FORCE PROVENANCE & MANDATE:</strong> Emergency response personnel rosters and deployment stages are verified against Government of Maharashtra Relief & Rehabilitation Department and NDRF Western Zone Command records.
      </div>

      {/* Force Detail Drawer */}
      {selectedForce && (
        <div
          className="fixed inset-0 z-[600] bg-black/40 backdrop-blur-xs flex justify-end select-none font-sans"
          onClick={() => setSelectedForce(null)}
        >
          <div
            className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col border-l border-[#D9DDE3] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#5F6670] font-mono font-bold">{selectedForce.id} • {selectedForce.forceType}</span>
                <h2 className="text-sm font-bold text-[#171A1F] mt-0.5">{selectedForce.name}</h2>
              </div>
              <button
                onClick={() => setSelectedForce(null)}
                className="p-1 rounded text-[#5F6670] hover:text-[#171A1F] hover:bg-[#E5E7EB]"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
                <span className="text-[10px] font-bold text-[#1E40AF] font-mono uppercase block">Headquarters & Station</span>
                <div className="font-semibold text-[#171A1F]">{selectedForce.stationedAt}</div>
                <div className="text-[11px] text-[#5F6670]">Jurisdiction: {selectedForce.headquartersDistrict} District & Regional Sectors</div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded bg-white border border-[#D9DDE3]">
                  <span className="text-[10px] font-mono text-[#5F6670] uppercase block">Total Strength</span>
                  <span className="font-mono font-bold text-base text-[#171A1F] block mt-0.5">{selectedForce.personnelStrength}</span>
                </div>
                <div className="p-2.5 rounded bg-white border border-[#D9DDE3]">
                  <span className="text-[10px] font-mono text-[#5F6670] uppercase block">Deployed</span>
                  <span className="font-mono font-bold text-base text-[#1E40AF] block mt-0.5">{selectedForce.deployedCount}</span>
                </div>
                <div className="p-2.5 rounded bg-white border border-[#D9DDE3]">
                  <span className="text-[10px] font-mono text-[#5F6670] uppercase block">Readiness</span>
                  <span className="font-mono font-bold text-xs text-[#16A34A] block mt-1">{selectedForce.operationalReadiness}</span>
                </div>
              </div>

              <div className="p-3 rounded bg-white border border-[#D9DDE3] space-y-2">
                <span className="text-[10px] font-bold text-[#5F6670] font-mono uppercase block">Full Equipment Manifest</span>
                <div className="space-y-1">
                  {selectedForce.equipmentManifest.map((eq, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-1.5 rounded bg-[#F5F6F8] text-[11px] text-[#171A1F]">
                      <span className="material-symbols-outlined text-[15px] text-[#16A34A]">check_circle</span>
                      <span>{eq}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded bg-white border border-[#D9DDE3] space-y-1 font-mono">
                <span className="text-[10px] font-bold text-[#5F6670] uppercase block">Command & Dispatch</span>
                <div className="text-[11px] text-[#171A1F]">Officer: {selectedForce.contactOfficer}</div>
                <div className="text-[11px] text-[#5F6670]">Coordinates: {selectedForce.coordinates[0].toFixed(4)}°N, {selectedForce.coordinates[1].toFixed(4)}°E</div>
              </div>
            </div>

            <div className="p-3 border-t border-[#D9DDE3] bg-[#F5F6F8] flex justify-end">
              <button
                onClick={() => setSelectedForce(null)}
                className="px-3 py-1.5 rounded bg-white border border-[#D9DDE3] text-[#171A1F] font-medium text-xs hover:bg-[#F5F6F8]"
              >
                Close Manifest
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
