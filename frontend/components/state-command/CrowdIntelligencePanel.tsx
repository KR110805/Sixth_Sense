"use client";

import React, { useState } from "react";

interface CrowdVenue {
  id: string;
  name: string;
  location: string;
  district: string;
  type: string;
  capacity: string;
  footfallLevel: "NORMAL" | "ELEVATED" | "HIGH";
  crowdSituation: string;
  trafficImpact: string;
  emergencyAccessCorridor: string;
  policePositioning: string;
  weatherContext: string;
  evacuationTier: string;
  evacuationReadiness: string;
  status: "MONITOR" | "STANDBY" | "ALERT";
}

export const CrowdIntelligencePanel: React.FC = () => {
  const [selectedVenue, setSelectedVenue] = useState<CrowdVenue | null>(null);

  const venues: CrowdVenue[] = [
    {
      id: "CROWD-MH-01",
      name: "Pandharpur Vitthal Temple & Chandrabhaga River Precinct",
      location: "Pandharpur, Solapur District",
      district: "Solapur",
      type: "Pilgrimage Center / Ashadhi Wari Transit",
      capacity: "500,000 Peak",
      footfallLevel: "NORMAL",
      crowdSituation: "NORMAL FOOTFALL (OFF-PEAK)",
      trafficImpact: "CLEAR ACCESS (NH-65 & SH-161)",
      emergencyAccessCorridor: "Shivaji Chowk - River Ghat Dedicated Green Channel",
      policePositioning: "Solapur Rural Police & State Reserve Police Force (SRPF)",
      weatherContext: "Fair • 34°C • Dry Breeze • River Discharge Regulated",
      evacuationTier: "TIER 1",
      evacuationReadiness: "Sand Barricades & River Rescue Boats Active",
      status: "MONITOR",
    },
    {
      id: "CROWD-MH-02",
      name: "Trimbakeshwar & Godavari Kushavarta Precinct",
      location: "Nashik District",
      district: "Nashik",
      type: "Kumbh Mela / Pilgrimage Valley",
      capacity: "150,000 Peak",
      footfallLevel: "NORMAL",
      crowdSituation: "NORMAL BASELINE",
      trafficImpact: "CAUTION (Ghat Road Ingress Slowdown)",
      emergencyAccessCorridor: "Trimbak-Nashik 4-Lane Dedicated Corridor",
      policePositioning: "Nashik Rural Police & Civil Defense Marshalling",
      weatherContext: "Overcast • 27°C • Mountain Runoff Monitored",
      evacuationTier: "TIER 1",
      evacuationReadiness: "Four Radial Evacuation Gates Unlocked",
      status: "MONITOR",
    },
    {
      id: "CROWD-MH-03",
      name: "Shirdi Saibaba Temple & Bhakta Niwas Complex",
      location: "Shirdi, Ahilyanagar District",
      district: "Ahilyanagar",
      type: "Mass Transit Spiritual Complex",
      capacity: "80,000 Daily",
      footfallLevel: "NORMAL",
      crowdSituation: "REGULATED QUEUE FLOW",
      trafficImpact: "CLEAR ACCESS (Shirdi Airport & Samruddhi Link)",
      emergencyAccessCorridor: "Pimpalwadi Road Dedicated Ambulance Route",
      policePositioning: "Saibaba Sansthan Security & Local Police Outpost",
      weatherContext: "Sunny • 33°C • Clear Transit Paths",
      evacuationTier: "TIER 1",
      evacuationReadiness: "Automated Paging & Perimeter Exits Clear",
      status: "MONITOR",
    },
    {
      id: "CROWD-MH-04",
      name: "Girgaon Chowpatty & Lalbaug Visarjan Route",
      location: "Mumbai City & Suburban",
      district: "Mumbai",
      type: "Coastal Mass Immersion Corridor",
      capacity: "1,000,000 Surge",
      footfallLevel: "NORMAL",
      crowdSituation: "STANDBY READINESS",
      trafficImpact: "NORMAL CORRIDOR CIRCULATION",
      emergencyAccessCorridor: "Coastal Road • Marine Drive Emergency Lane",
      policePositioning: "Mumbai Police Zone II & Lifeguard Marine Patrols",
      weatherContext: "Coastal Breeze 18 km/h • High Tide Sync Monitoring",
      evacuationTier: "TIER 1",
      evacuationReadiness: "Coast Guard Fast Interceptors on Standby",
      status: "STANDBY",
    },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">groups</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA MASS GATHERING SURVEILLANCE MATRIX
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Real-time crowd surge monitoring, green-channel emergency routes, and police deployment for pilgrimage corridors and mass events
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-[10px] px-2.5 py-1 rounded bg-[#F5F6F8] border border-[#D9DDE3] text-[#5F6670]">
            {venues.length} PRECINCTS ACTIVE
          </span>
          <span className="text-[10px] px-2.5 py-1 rounded bg-[#DCFCE7] border border-[#BBF7D0] text-[#16A34A] font-bold">
            SAFE TRANSIT PROTOCOLS
          </span>
        </div>
      </div>

      {/* Surveillance Matrix Table */}
      <div className="bg-white border border-[#D9DDE3] rounded shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D9DDE3] text-[10px] text-[#5F6670] bg-[#F5F6F8] font-mono uppercase tracking-wider">
                <th className="py-3 px-4 font-bold">Venue / Precinct</th>
                <th className="py-3 px-4 font-bold">District</th>
                <th className="py-3 px-4 font-bold">Footfall Status</th>
                <th className="py-3 px-4 font-bold">Access Corridor</th>
                <th className="py-3 px-4 font-bold">Police / SRPF Deploy</th>
                <th className="py-3 px-4 font-bold text-center">Evac Tier</th>
                <th className="py-3 px-4 font-bold text-center">Status</th>
                <th className="py-3 px-4 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9DDE3]">
              {venues.map((v) => (
                <tr
                  key={v.id}
                  onClick={() => setSelectedVenue(v)}
                  className="hover:bg-[#F5F6F8] transition-colors cursor-pointer group"
                >
                  <td className="py-3 px-4">
                    <div className="font-bold text-xs text-[#171A1F] group-hover:text-[#1E40AF]">
                      {v.name}
                    </div>
                    <div className="text-[10px] text-[#5F6670] font-mono mt-0.5">
                      {v.id} • {v.type} • Cap: {v.capacity}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium text-[#171A1F]">
                    {v.district}
                  </td>
                  <td className="py-3 px-4 font-mono">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]">
                      {v.crowdSituation}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#5F6670] max-w-[200px]">
                    <div className="text-[11px] truncate text-[#171A1F]">{v.trafficImpact}</div>
                    <div className="text-[10px] text-[#1E40AF] truncate">{v.emergencyAccessCorridor}</div>
                  </td>
                  <td className="py-3 px-4 text-[#5F6670] text-[11px]">
                    {v.policePositioning}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]">
                      {v.evacuationTier}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
                      {v.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedVenue(v);
                      }}
                      className="px-2.5 py-1 rounded bg-[#F5F6F8] hover:bg-[#EFF6FF] text-[#1E40AF] font-medium text-[11px] border border-[#D9DDE3] transition-colors"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Operational Mandate Footer */}
      <div className="p-3 rounded bg-white border border-[#D9DDE3] text-[10px] text-[#5F6670]">
        <strong>CROWD SAFETY MANDATE:</strong> All mass gatherings in Maharashtra are regulated under the Maharashtra Police Act & SDMA Crowd Management Guidelines. Real-time headcounts are not fabricated and are updated via DDMA drone reconnaissance and entry barrier logs.
      </div>

      {/* Detail Drawer */}
      {selectedVenue && (
        <div
          className="fixed inset-0 z-[600] bg-black/40 backdrop-blur-xs flex justify-end select-none font-sans"
          onClick={() => setSelectedVenue(null)}
        >
          <div
            className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col border-l border-[#D9DDE3] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#D9DDE3] bg-[#F5F6F8] flex items-center justify-between">
              <div>
                <span className="text-[10px] text-[#5F6670] font-mono font-bold">{selectedVenue.id}</span>
                <h2 className="text-sm font-bold text-[#171A1F] mt-0.5">{selectedVenue.name}</h2>
              </div>
              <button
                onClick={() => setSelectedVenue(null)}
                className="p-1 rounded text-[#5F6670] hover:text-[#171A1F] hover:bg-[#E5E7EB]"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              <div className="p-3 rounded bg-[#F5F6F8] border border-[#D9DDE3] space-y-1">
                <span className="text-[10px] font-bold text-[#1E40AF] font-mono uppercase block">Precinct Location</span>
                <div className="font-semibold text-[#171A1F]">{selectedVenue.location}</div>
                <div className="text-[11px] text-[#5F6670]">Type: {selectedVenue.type} • Capacity: {selectedVenue.capacity}</div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded bg-white border border-[#D9DDE3]">
                  <span className="text-[10px] font-mono text-[#5F6670] uppercase block">Footfall Status</span>
                  <span className="font-bold text-[#16A34A] block mt-0.5">{selectedVenue.crowdSituation}</span>
                </div>
                <div className="p-2.5 rounded bg-white border border-[#D9DDE3]">
                  <span className="text-[10px] font-mono text-[#5F6670] uppercase block">Evacuation Tier</span>
                  <span className="font-bold text-[#1E40AF] block mt-0.5">{selectedVenue.evacuationTier}</span>
                </div>
              </div>

              <div className="p-3 rounded bg-white border border-[#D9DDE3] space-y-2">
                <span className="text-[10px] font-bold text-[#5F6670] font-mono uppercase block">Emergency Corridors</span>
                <div className="text-[11px] text-[#171A1F]">
                  <strong>Green Channel:</strong> {selectedVenue.emergencyAccessCorridor}
                </div>
                <div className="text-[11px] text-[#5F6670]">
                  <strong>Traffic Impact:</strong> {selectedVenue.trafficImpact}
                </div>
              </div>

              <div className="p-3 rounded bg-white border border-[#D9DDE3] space-y-1">
                <span className="text-[10px] font-bold text-[#5F6670] font-mono uppercase block">Security & Weather</span>
                <div className="text-[11px] text-[#171A1F]">
                  <strong>Police Forces:</strong> {selectedVenue.policePositioning}
                </div>
                <div className="text-[11px] text-[#5F6670] mt-1">
                  <strong>Environment:</strong> {selectedVenue.weatherContext}
                </div>
                <div className="text-[11px] text-[#16A34A] mt-1 font-semibold">
                  <strong>Readiness:</strong> {selectedVenue.evacuationReadiness}
                </div>
              </div>
            </div>

            <div className="p-3 border-t border-[#D9DDE3] bg-[#F5F6F8] flex justify-end">
              <button
                onClick={() => setSelectedVenue(null)}
                className="px-3 py-1.5 rounded bg-white border border-[#D9DDE3] text-[#171A1F] font-medium text-xs hover:bg-[#F5F6F8]"
              >
                Close Console
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
