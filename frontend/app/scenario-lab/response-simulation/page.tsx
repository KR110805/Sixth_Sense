"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SafeRouteSimulation } from "../../../components/response-planning/SafeRouteSimulation";
import { DisasterType } from "../../../lib/responseSimulationData";

function ResponseSimulationContent() {
  const searchParams = useSearchParams();
  const districtId = searchParams.get("district") || "pune";
  const incidentId = searchParams.get("incidentId") || undefined;
  const rawDisaster = searchParams.get("disaster") || "LANDSLIDE";
  const disasterType: DisasterType = (
    ["FLOOD", "LANDSLIDE", "EARTHQUAKE", "FIRE", "INDUSTRIAL_CHEMICAL", "HEATWAVE", "STORM", "DAM_RESERVOIR", "CROWD_EMERGENCY", "CUSTOM"].includes(rawDisaster)
      ? rawDisaster
      : "LANDSLIDE"
  ) as DisasterType;

  return (
    <div className="h-[calc(100vh-2.75rem)] w-full overflow-hidden">
      <SafeRouteSimulation
        initialDistrictId={districtId}
        initialIncidentId={incidentId}
        initialDisasterType={disasterType}
      />
    </div>
  );
}

export default function ResponseSimulationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-96 font-mono text-xs text-[#5F6670]">
          Loading Safe Route &amp; Response Simulation...
        </div>
      }
    >
      <ResponseSimulationContent />
    </Suspense>
  );
}
