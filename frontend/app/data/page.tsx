"use client";

import React from "react";
import Link from "next/link";
import { EnvironmentalSummary } from "../../components/environment/EnvironmentalSummary";
import { EnvironmentalTable } from "../../components/environment/EnvironmentalTable";
import {
  useDashboard,
  PILOT_LOCATIONS,
  PilotLocationKey,
} from "../../components/dashboard/DashboardContext";
import { Database, ArrowRight, ShieldCheck } from "lucide-react";

export default function EnvironmentalDataPage() {
  const { selectedLocation, setSelectedLocation, selectedConfig } = useDashboard();

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-8">
      {/* Header with Station Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500">
            Spatially aligned observations from ISRO MOSDAC and Bhuvan portals
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Station Tabs */}
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs">
            {(["guwahati", "shillong", "tawang"] as PilotLocationKey[]).map((key) => {
              const isSelected = selectedLocation === key;
              const cfg = PILOT_LOCATIONS[key];
              return (
                <button
                  key={key}
                  onClick={() => setSelectedLocation(key)}
                  className={`px-3 py-1.5 rounded-md transition-all capitalize ${
                    isSelected
                      ? "bg-white text-gray-900 font-medium shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {cfg.name}
                </button>
              );
            })}
          </div>

          <Link
            href="/data/provenance"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-gray-50 text-gray-700 text-xs border border-gray-200 transition-colors"
          >
            <Database className="w-3.5 h-3.5 text-gray-400" />
            <span>Provenance</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Environmental Metrics */}
      <EnvironmentalSummary selectedConfig={selectedConfig} />

      {/* Data Tables */}
      <EnvironmentalTable selectedConfig={selectedConfig} />

      {/* Non-Fabrication Footer */}
      <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-between text-xs text-gray-500">
        <span className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-green-600" />
          <span>Non-fabrication policy: unavailable data products remain NULL</span>
        </span>
        <span className="text-gray-400">EPSG:4326 (WGS84)</span>
      </div>
    </div>
  );
}
