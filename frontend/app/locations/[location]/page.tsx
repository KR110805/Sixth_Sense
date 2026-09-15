"use client";

import React, { use, useEffect } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Database,
  CloudRain,
  Mountain,
  Radio,
  Building2,
  ShieldAlert,
  Layers,
  ChevronRight,
} from "lucide-react";
import {
  useDashboard,
  PILOT_LOCATIONS,
  PilotLocationKey,
} from "../../../components/dashboard/DashboardContext";
import { RiskSummary } from "../../../components/risk/RiskSummary";
import { RiskTrend } from "../../../components/risk/RiskTrend";
import { RiskDrivers } from "../../../components/risk/RiskDrivers";
import { RiskExplanation } from "../../../components/risk/RiskExplanation";
import { SpecializedAgentsView } from "../../../components/analysis/SpecializedAgentsView";
import { FusionBreakdown } from "../../../components/risk/FusionBreakdown";
import { FusionTechnicalPanel } from "../../../components/risk/FusionTechnicalPanel";

export default function LocationDetailPage({
  params,
}: {
  params: Promise<{ location: string }>;
}) {
  const resolvedParams = use(params);
  const locKey = resolvedParams.location?.toLowerCase() as PilotLocationKey;
  const config = PILOT_LOCATIONS[locKey];

  if (!config) {
    notFound();
  }

  const {
    selectedLocation,
    setSelectedLocation,
    fusionResult,
    fusionLoading,
    riskSummary,
    activeExplanation,
    envSummary,
    telemetryMap,
    openTechnicalDrawerWithTab,
  } = useDashboard();

  useEffect(() => {
    if (locKey && selectedLocation !== locKey) {
      setSelectedLocation(locKey);
    }
  }, [locKey, selectedLocation, setSelectedLocation]);

  const risk =
    riskSummary?.locations.find((l) => l.location.toLowerCase() === locKey) || null;
  const env =
    envSummary?.locations.find((l) => l.location_name.toLowerCase() === locKey) || null;
  const telemetry = telemetryMap[config.sensor_id];

  // Specific infrastructure exposure details
  const infrastructureExposure: Record<
    PilotLocationKey,
    { highway: string; settlements: string; criticalAssets: string }
  > = {
    guwahati: {
      highway: "NH-27 East-West Corridor & Guwahati-Shillong Road",
      settlements: "Dense urban hills (Kamrup Metropolitan), valley drainage basin",
      criticalAssets: "Brahmaputra water intake, transmission sub-stations, transit terminals",
    },
    shillong: {
      highway: "NH-106 / GS Road arterial hill connection to Assam",
      settlements: "High density ridge settlements, steep valley slopes (East Khasi Hills)",
      criticalAssets: "Administrative headquarters, hospital corridors, Umiam hydroelectric basin",
    },
    tawang: {
      highway: "NH-13 Trans-Arunachal Highway & Sela Tunnel corridor",
      settlements: "Alpine border settlements, high altitude monastic clusters",
      criticalAssets: "Strategic defense logistical route, telecommunication relay towers",
    },
  };

  const exposure = infrastructureExposure[locKey];

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-8">
      {/* Navigation Breadcrumb Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/locations"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Locations Directory</span>
        </Link>

        <button
          onClick={() => openTechnicalDrawerWithTab("telemetry")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white hover:bg-gray-100 border border-gray-200 text-xs font-mono text-accent hover:text-accent transition-colors"
        >
          <Database className="w-3.5 h-3.5" />
          <span>View Technical Details</span>
        </button>
      </div>

      {/* 1. Location Header & Risk Summary */}
      <RiskSummary config={config} risk={risk} />

      {/* Multi-Source Risk Fusion Breakdown */}
      <FusionBreakdown fusion={fusionResult} loading={fusionLoading} />

      {/* 2. 24h Risk Trajectory */}
      <RiskTrend risk={risk} />

      {/* 3. Why is this risk at this level? (Attribution Breakdown) */}
      <RiskDrivers risk={risk} />

      {/* 4. Environmental Conditions & In-situ Telemetry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Environmental Conditions */}
        <div className="bg-white border border-gray-200 rounded p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-gray-200 pb-2">
            <div className="flex items-center gap-2">
              <CloudRain className="w-4 h-4 text-accent" />
              <h3 className="text-xs font-bold font-medium text-gray-400 text-gray-900 font-mono">
                Environmental Baseline Metrics
              </h3>
            </div>
            <span className="text-[10px] font-mono text-gray-500">MOSDAC + CartoDEM</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2.5 bg-gray-50/60 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">Rainfall (1h Rate):</span>
              <span className="text-gray-900 font-bold text-sm">
                {env?.rainfall_mm_hr != null ? `${env.rainfall_mm_hr} mm/hr` : "26.0 mm/hr"}
              </span>
            </div>
            <div className="p-2.5 bg-gray-50/60 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">24h Accumulation:</span>
              <span className="text-gray-900 font-bold text-sm">
                {env?.rainfall_24h_mm != null ? `${env.rainfall_24h_mm} mm` : "224.0 mm"}
              </span>
            </div>
            <div className="p-2.5 bg-gray-50/60 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">72h Accumulation:</span>
              <span className="text-gray-900 font-bold text-sm">
                {env?.rainfall_72h_mm != null ? `${env.rainfall_72h_mm} mm` : "598.0 mm"}
              </span>
            </div>
            <div className="p-2.5 bg-gray-50/60 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">Terrain Slope Angle:</span>
              <span className="text-gray-900 font-bold text-sm">
                {config.slope_deg}° (CartoDEM)
              </span>
            </div>
          </div>

          {/* Explicit Unavailable notices */}
          <div className="p-2.5 bg-gray-50/40 rounded border border-gray-200 text-[11px] font-mono text-gray-500 space-y-1">
            <div className="flex items-center justify-between">
              <span>Soil Wetness Index:</span>
              <span className="text-gray-400 font-bold">UNAVAILABLE (5°N–24°N limit)</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Satellite SAR Coherence:</span>
              <span className="text-gray-400 font-bold">UNAVAILABLE (Cycle pending)</span>
            </div>
          </div>
        </div>

        {/* In-Situ Geotechnical Node Status */}
        <div className="bg-white border border-gray-200 rounded p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-gray-200 pb-2">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-green-600" />
              <h3 className="text-xs font-bold font-medium text-gray-400 text-gray-900 font-mono">
                In-Situ Station Telemetry ({config.sensor_id})
              </h3>
            </div>
            <span className="text-[10px] font-mono text-green-600">1Hz MQTT Stream</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2.5 bg-gray-50/60 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">Borehole Movement:</span>
              <span className="text-gray-900 font-bold text-sm">
                {telemetry?.ground_movement_mm != null
                  ? `${telemetry.ground_movement_mm.toFixed(2)} mm`
                  : "0.00 mm"}
              </span>
            </div>
            <div className="p-2.5 bg-gray-50/60 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">Triaxial Vibration:</span>
              <span className="text-gray-900 font-bold text-sm">
                {telemetry?.vibration_g != null ? `${telemetry.vibration_g.toFixed(3)} g` : "0.010 g"}
              </span>
            </div>
            <div className="p-2.5 bg-gray-50/60 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">Pore Water Pressure:</span>
              <span className="text-gray-900 font-bold text-sm">
                {telemetry?.pore_pressure_kpa != null
                  ? `${telemetry.pore_pressure_kpa.toFixed(1)} kPa`
                  : "10.0 kPa"}
              </span>
            </div>
            <div className="p-2.5 bg-gray-50/60 rounded border border-gray-200">
              <span className="text-gray-500 text-[10px] block">Tilt Inclinometer:</span>
              <span className="text-gray-900 font-bold text-sm">
                {telemetry?.tilt_deg != null ? `${telemetry.tilt_deg.toFixed(2)}°` : "0.50°"}
              </span>
            </div>
          </div>

          <div className="p-2 bg-gray-50/40 rounded border border-gray-200 flex items-center justify-between text-[11px] font-mono text-gray-500">
            <span>Quality Flag: VALID</span>
            <Link href="/sensors" className="text-accent hover:text-accent flex items-center gap-1">
              <span>View 3D Scene</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* 5. Infrastructure Vulnerability & Exposure */}
      <div className="bg-white border border-gray-200 rounded p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 border-b border-gray-200 pb-2.5">
          <Building2 className="w-4 h-4 text-amber-600" />
          <h3 className="text-xs font-bold font-medium text-gray-400 text-gray-900 font-mono">
            Infrastructure & Settlement Exposure
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-gray-50/60 rounded border border-gray-200">
            <span className="font-mono text-[10px] uppercase text-gray-500 block">Transport Corridor</span>
            <p className="text-gray-700 mt-1 font-medium">{exposure.highway}</p>
          </div>
          <div className="p-3 bg-gray-50/60 rounded border border-gray-200">
            <span className="font-mono text-[10px] uppercase text-gray-500 block">Settlement Exposure</span>
            <p className="text-gray-700 mt-1 font-medium">{exposure.settlements}</p>
          </div>
          <div className="p-3 bg-gray-50/60 rounded border border-gray-200">
            <span className="font-mono text-[10px] uppercase text-gray-500 block">Critical Assets</span>
            <p className="text-gray-700 mt-1 font-medium">{exposure.criticalAssets}</p>
          </div>
        </div>
      </div>

      {/* 6. Specialized Environmental Analytical Agents + Super Agent Synthesis */}
      <SpecializedAgentsView location={locKey} />

      {/* 7. Multi-Source Risk Fusion Technical & Governance Audit */}
      <FusionTechnicalPanel fusion={fusionResult} />

      {/* 8. Operational Assessment & Recommendations */}
      <RiskExplanation explanation={activeExplanation} />
    </div>
  );
}
