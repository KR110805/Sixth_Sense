"use client";

import React, { useState } from "react";
import Link from "next/link";
import { StateDistrictRecord } from "../../lib/stateCommandData";
import {
  MAHARASHTRA_INFRASTRUCTURE,
  MAHARASHTRA_RESPONSE_FORCES,
  MAHARASHTRA_INCIDENTS,
  MAHARASHTRA_CORRIDORS,
} from "../../lib/maharashtraData";

interface DistrictSituationDrawerProps {
  district: StateDistrictRecord;
  onClose: () => void;
}

type DistrictTab = "OVERVIEW" | "HAZARDS" | "INFRA" | "MOBILITY" | "RESOURCES" | "BRIEF";

export const DistrictSituationDrawer: React.FC<DistrictSituationDrawerProps> = ({
  district,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DistrictTab>("OVERVIEW");

  // Filter district-specific assets
  const districtInfra = MAHARASHTRA_INFRASTRUCTURE.filter((i) => i.district === district.name);
  const districtResources = MAHARASHTRA_RESPONSE_FORCES.filter(
    (r) => r.headquartersDistrict === district.name
  );
  const districtIncidents = MAHARASHTRA_INCIDENTS.filter(
    (i) => i.district === district.name
  );

  return (
    <div className="fixed inset-0 z-[600] flex justify-end select-none font-sans">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />

      {/* Drawer Body */}
      <div className="relative w-full max-w-xl h-full bg-white border-l border-[#D9DDE3] shadow-2xl flex flex-col z-10 text-xs text-[#171A1F]">
        {/* Drawer Header */}
        <div className="p-3 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-white border border-[#D9DDE3] flex items-center justify-center text-[#1E40AF] shadow-xs">
              <span className="material-symbols-outlined text-[20px]">domain</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#171A1F] uppercase tracking-wide">
                  {district.name} ({district.marathiName})
                </h2>
                <span className="text-[10px] px-1.5 py-0.2 rounded font-bold uppercase bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]">
                  {district.division} DIVISION
                </span>
              </div>
              <p className="text-[11px] text-[#5F6670]">
                HQ: {district.headquarters} • Pop: {district.populationApprox} • Main Corridor: {district.majorCorridor}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/district/${district.id}`}
              className="px-2.5 py-1 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-mono font-bold text-[10px] flex items-center gap-1 transition-colors shadow-xs"
              title={`Open ${district.name} DEOC Local Operations Dashboard`}
            >
              <span>OPEN DEOC</span>
              <span className="material-symbols-outlined text-[13px]">open_in_new</span>
            </Link>
            <button
              onClick={onClose}
              className="p-1.5 text-[#5F6670] hover:text-[#171A1F] rounded bg-white border border-[#D9DDE3] transition-colors"
              aria-label="Close Drawer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        </div>

        {/* Compact Status Row */}
        <div className="px-3 py-2 bg-white border-b border-[#D9DDE3] flex items-center gap-3 overflow-x-auto text-[11px]">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">Risk:</span>
            <span className="text-sm font-bold text-[#EA580C] font-mono">{district.riskScore}/100</span>
            <span className="text-[9px] px-1 py-0.5 rounded font-bold uppercase bg-[#FFEDD5] text-[#EA580C] border border-[#FED7AA]">{district.riskLevel}</span>
          </div>
          <div className="h-3.5 w-px bg-[#D9DDE3] shrink-0" />
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">Road:</span>
            <span className="font-bold text-[#171A1F]">{district.roadAccess}</span>
          </div>
          <div className="h-3.5 w-px bg-[#D9DDE3] shrink-0" />
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">Incidents:</span>
            <span className="font-bold text-[#171A1F] font-mono">{districtIncidents.length}</span>
          </div>
          <div className="h-3.5 w-px bg-[#D9DDE3] shrink-0" />
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">Force:</span>
            <span className="font-bold text-[#16A34A] truncate max-w-[120px]">{district.assignedSDRFUnit}</span>
          </div>
        </div>

        {/* Drawer Tabs Bar */}
        <div className="flex border-b border-[#D9DDE3] bg-[#F5F6F8] px-3">
          {[
            { key: "OVERVIEW", label: "Overview", icon: "info" },
            { key: "HAZARDS", label: "Multi-Hazard Profile", icon: "warning" },
            { key: "INFRA", label: `Infrastructure (${districtInfra.length})`, icon: "apartment" },
            { key: "MOBILITY", label: "Road Lifelines", icon: "alt_route" },
            { key: "RESOURCES", label: "Response Forces", icon: "local_shipping" },
            { key: "BRIEF", label: "DDMA Assessment", icon: "assignment" },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key as DistrictTab)}
              className={`px-3 py-2 text-[11px] font-bold uppercase transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === t.key
                  ? "border-[#1E40AF] text-[#1E40AF] bg-white"
                  : "border-transparent text-[#5F6670] hover:text-[#171A1F]"
              }`}
            >
              <span className="material-symbols-outlined text-[14px]">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Drawer Body Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* TAB 1: OVERVIEW */}
          {activeTab === "OVERVIEW" && (
            <div className="space-y-3">
              <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-2">
                <span className="text-[10px] text-[#1E40AF] uppercase font-bold tracking-wider font-mono block">
                  DISTRICT VULNERABILITY CONTEXT
                </span>
                <p className="text-xs leading-relaxed text-[#171A1F]">
                  {district.name} lies within the {district.division} Division of Maharashtra. Operational intelligence identifies <strong>{district.primaryRiskDriver}</strong> as the current primary driver.
                </p>
                <div className="text-[11px] text-[#5F6670] pt-1">
                  <strong>Meteorological Observation:</strong> {district.weatherSummary}
                </div>
              </div>

              {districtIncidents.length > 0 && (
                <div className="p-3 rounded bg-[#FFEDD5] border border-[#FED7AA] space-y-2">
                  <span className="text-[10px] text-[#EA580C] uppercase font-bold tracking-wider font-mono block">
                    ACTIVE OPERATIONAL INCIDENTS IN DISTRICT
                  </span>
                  {districtIncidents.map((inc) => (
                    <div key={inc.id} className="p-2 rounded bg-white border border-[#FED7AA]">
                      <div className="font-bold text-xs text-[#171A1F]">{inc.title}</div>
                      <div className="text-[11px] text-[#5F6670] mt-0.5">{inc.summary}</div>
                      <div className="text-[10px] text-[#EA580C] font-mono mt-1 font-bold">
                        STATUS: {inc.responseStatus} • ROAD: {inc.roadAccessibility}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: HAZARDS */}
          {activeTab === "HAZARDS" && (
            <div className="space-y-3">
              <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-2">
                <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono block">
                  PRIMARY HAZARDS &amp; VULNERABILITY
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {district.primaryHazards.map((hazard, hIdx) => (
                    <span
                      key={hIdx}
                      className="px-2.5 py-1 rounded bg-white text-[#171A1F] border border-[#D9DDE3] font-medium text-xs shadow-2xs"
                    >
                      ⚠️ {hazard}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded bg-white border border-[#D9DDE3] text-xs text-[#5F6670] space-y-1.5">
                <div className="font-bold text-[#171A1F]">Geological &amp; Hydrological Baseline</div>
                <p>
                  Coordinates: {district.coordinates[0].toFixed(4)}°N, {district.coordinates[1].toFixed(4)}°E. Terrain gradient and regional river channels monitored via continuous satellite and gauge feeds.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: INFRASTRUCTURE */}
          {activeTab === "INFRA" && (
            <div className="space-y-2">
              {districtInfra.length > 0 ? (
                districtInfra.map((item) => (
                  <div key={item.id} className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#171A1F]">{item.name}</span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded font-bold uppercase bg-white border border-[#D9DDE3]">
                        {item.category}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5F6670]">{item.capacityInfo}</div>
                    <div className="text-[10px] text-[#1E40AF]">Emergency: {item.contactEmergency}</div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-[#5F6670] bg-[#F5F6F8] rounded border border-[#D9DDE3]">
                  No apex state dams or major civil hospitals mapped directly within taluka headquarters perimeter.
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MOBILITY */}
          {activeTab === "MOBILITY" && (
            <div className="space-y-2">
              <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
                <div className="text-[10px] font-bold text-[#5F6670] uppercase font-mono">
                  CORRIDOR STATUS
                </div>
                <div className="text-xs font-semibold text-[#171A1F]">{district.majorCorridor}</div>
                <div className="text-[11px] text-[#5F6670]">
                  Road Accessibility: <strong className="text-[#171A1F]">{district.roadAccess}</strong>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: RESOURCES */}
          {activeTab === "RESOURCES" && (
            <div className="space-y-2">
              <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
                <div className="text-[10px] font-bold text-[#5F6670] uppercase font-mono">
                  ASSIGNED RESPONSE CONTINGENT
                </div>
                <div className="text-xs font-bold text-[#16A34A]">{district.assignedSDRFUnit}</div>
                <div className="text-[11px] text-[#5F6670]">
                  Readiness: <strong className="text-[#171A1F]">{district.resourcePressure}</strong>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: BRIEF */}
          {activeTab === "BRIEF" && (
            <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-2 text-xs">
              <span className="text-[10px] text-[#1E40AF] uppercase font-bold font-mono block">
                DDMA OPERATIONAL DIRECTIVE
              </span>
              <p className="text-[#171A1F] leading-relaxed">
                Collectorate and District Disaster Management Authority (DDMA) {district.name} have maintained standard emergency protocols. Inter-agency communication link with State Emergency Operations Center (SEOC), Mantralaya remains active.
              </p>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-3 border-t border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
          <span className="text-[10px] text-[#5F6670] font-mono">
            COORDINATES: {district.coordinates[0].toFixed(4)}°N, {district.coordinates[1].toFixed(4)}°E
          </span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-white hover:bg-[#F5F6F8] text-[#171A1F] border border-[#D9DDE3] font-medium text-xs transition-colors"
          >
            Close Console
          </button>
        </div>
      </div>
    </div>
  );
};
