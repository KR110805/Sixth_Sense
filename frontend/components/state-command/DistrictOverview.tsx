"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useDashboard } from "../dashboard/DashboardContext";
import {
  MAHARASHTRA_DISTRICTS,
  MaharashtraDistrict,
  MaharashtraDivision,
} from "../../lib/maharashtraData";
import { StateDistrictRecord } from "../../lib/stateCommandData";
import { DistrictSituationDrawer } from "./DistrictSituationDrawer";

export const DistrictOverview: React.FC = () => {
  const { setSelectedDistrict } = useDashboard();
  const [selectedDrawerDistrict, setSelectedDrawerDistrict] = useState<StateDistrictRecord | null>(null);
  const [filterDivision, setFilterDivision] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const divisions: ("ALL" | MaharashtraDivision)[] = [
    "ALL",
    "Konkan",
    "Pune",
    "Nashik",
    "Chhatrapati Sambhajinagar",
    "Amravati",
    "Nagpur",
  ];

  const filteredDistricts = MAHARASHTRA_DISTRICTS.filter((d) => {
    const matchesDiv = filterDivision === "ALL" || d.division === filterDivision;
    const matchesSearch =
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.marathiName.includes(searchQuery) ||
      d.headquarters.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDiv && matchesSearch;
  });

  const getSeverityStyle = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]";
      case "HIGH":
        return "bg-[#FFEDD5] text-[#EA580C] border-[#FED7AA]";
      case "WARNING":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "ADVISORY":
        return "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]";
      case "NORMAL":
      default:
        return "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]";
    }
  };

  const handleOpenDrawer = (dist: MaharashtraDistrict) => {
    const record: StateDistrictRecord = {
      id: dist.id,
      name: dist.name,
      marathiName: dist.marathiName,
      state: "Maharashtra",
      division: dist.division,
      headquarters: dist.headquarters,
      coordinates: dist.coordinates,
      isPilotMonitored: false,
      hazardVulnerability: dist.riskLevel === "HIGH" ? "HIGH" : "MODERATE",
      riskScore: dist.riskScore,
      riskLevel: dist.riskLevel,
      trend: dist.trend,
      majorCorridor: dist.majorCorridor,
      infrastructureCount: dist.criticalAssetsCount,
      sheltersCount: dist.sheltersCount,
      assignedSDRFUnit: dist.assignedSDRFForce,
      status: "OPERATIONAL",
      primaryHazards: dist.primaryHazards,
      weatherSummary: dist.weatherSummary,
      populationApprox: dist.populationApprox,
      activeIncidentsCount: dist.activeIncidentsCount,
      roadAccess: dist.roadAccess,
      resourcePressure: dist.resourcePressure,
      primaryRiskDriver: dist.primaryRiskDriver,
      lastUpdated: dist.lastUpdated,
    };
    setSelectedDrawerDistrict(record);
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto p-4 md:p-6 pb-12 select-none font-sans text-xs text-[#171A1F]">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA DISTRICT READINESS
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE] font-mono">
              36 DISTRICTS
            </span>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            Administrative division disaster operations, active incident pressure, and road corridor accessibility
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Division Filter */}
          <div className="flex items-center bg-[#F5F6F8] rounded border border-[#D9DDE3] p-0.5">
            {divisions.map((div) => (
              <button
                key={div}
                onClick={() => setFilterDivision(div)}
                className={`px-2 py-1 text-[11px] rounded transition-colors font-medium ${
                  filterDivision === div
                    ? "bg-[#1E40AF] text-white"
                    : "text-[#5F6670] hover:text-[#171A1F]"
                }`}
              >
                {div === "Chhatrapati Sambhajinagar" ? "Chh. Sambhajinagar" : div}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative">
            <span className="material-symbols-outlined text-[15px] absolute left-2.5 top-2 text-[#9096A2]">
              search
            </span>
            <input
              type="text"
              placeholder="Search district or taluka..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-[#F5F6F8] border border-[#D9DDE3] rounded text-xs text-[#171A1F] placeholder-[#9096A2] focus:outline-none focus:border-[#1E40AF] w-48"
            />
          </div>
        </div>
      </div>

      {/* Main Districts Table */}
      <div className="bg-white border border-[#D9DDE3] rounded shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D9DDE3] text-[10px] text-[#5F6670] bg-[#F5F6F8] font-mono uppercase tracking-wider">
                <th className="py-3 px-4 font-bold">District / Division</th>
                <th className="py-3 px-4 font-bold">Primary Hazards</th>
                <th className="py-3 px-4 font-bold text-center">Multi-Hazard Risk</th>
                <th className="py-3 px-4 font-bold">Trend</th>
                <th className="py-3 px-4 font-bold text-center">Active Incidents</th>
                <th className="py-3 px-4 font-bold">Road Access</th>
                <th className="py-3 px-4 font-bold">SDRF / Resources</th>
                <th className="py-3 px-4 font-bold text-right">Updated</th>
                <th className="py-3 px-4 font-bold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9DDE3]">
              {filteredDistricts.map((dist) => (
                <tr
                  key={dist.id}
                  className="hover:bg-[#F5F6F8] transition-colors group cursor-pointer"
                  onClick={() => handleOpenDrawer(dist)}
                >
                  <td className="py-3 px-4 font-medium">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-sm text-[#171A1F] group-hover:text-[#1E40AF]">
                        {dist.name}
                      </span>
                      <span className="text-[10px] text-[#5F6670] font-normal">
                        ({dist.marathiName})
                      </span>
                    </div>
                    <div className="text-[10px] text-[#5F6670] font-mono">
                      {dist.division} Div. • HQ: {dist.headquarters} • Pop: {dist.populationApprox}
                    </div>
                  </td>

                  <td className="py-3 px-4 text-[#5F6670]">
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                      {dist.primaryHazards.map((h, hIdx) => (
                        <span
                          key={hIdx}
                          className="px-1.5 py-0.2 rounded text-[10px] bg-[#F5F6F8] border border-[#D9DDE3] text-[#171A1F]"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="py-3 px-4 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="font-mono font-bold text-sm text-[#171A1F]">
                        {dist.riskScore}
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase border ${getSeverityStyle(
                          dist.riskLevel
                        )}`}
                      >
                        {dist.riskLevel}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`text-[10px] font-mono font-medium ${
                        dist.trend === "ELEVATED" || dist.trend === "SLOW_INCREASE"
                          ? "text-[#EA580C]"
                          : "text-[#5F6670]"
                      }`}
                    >
                      {dist.trend}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-center font-mono">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        dist.activeIncidentsCount > 0
                          ? "bg-[#FFEDD5] text-[#EA580C] border border-[#FED7AA]"
                          : "bg-[#F5F6F8] text-[#5F6670]"
                      }`}
                    >
                      {dist.activeIncidentsCount}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        dist.roadAccess === "NORMAL"
                          ? "text-[#16A34A] bg-[#DCFCE7]"
                          : "text-[#D97706] bg-[#FEF3C7]"
                      }`}
                    >
                      {dist.roadAccess}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-[#5F6670] max-w-[180px] truncate text-[11px]">
                    {dist.assignedSDRFForce}
                  </td>

                  <td className="py-3 px-4 text-right text-[10px] text-[#5F6670] font-mono">
                    {dist.lastUpdated}
                  </td>

                  <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/district/${dist.id}`}
                        className="px-2 py-1 rounded bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-[10px] font-mono font-bold transition-colors shadow-2xs"
                        title={`Open ${dist.name} DEOC Dashboard`}
                      >
                        DEOC →
                      </Link>
                      <button
                        onClick={() => handleOpenDrawer(dist)}
                        className="px-2 py-1 rounded bg-[#F5F6F8] hover:bg-[#EFF6FF] hover:text-[#1E40AF] text-[#171A1F] text-[10px] font-mono font-medium border border-[#D9DDE3] transition-colors"
                      >
                        Inspect
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* DISTRICT SITUATION DRAWER */}
      {selectedDrawerDistrict && (
        <DistrictSituationDrawer
          district={selectedDrawerDistrict}
          onClose={() => setSelectedDrawerDistrict(null)}
        />
      )}
    </div>
  );
};
