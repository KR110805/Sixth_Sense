"use client";

import React from "react";
import { RegionalRiskIndex } from "./RegionalRiskIndex";
import { LocationsAttentionList } from "./LocationsAttentionList";
import { CriticalAlertBanner } from "./CriticalAlertBanner";
import { OverviewRiskMap } from "./OverviewRiskMap";
import { StitchLocationInspector } from "./StitchLocationInspector";
import { SystemServicesStrip } from "./SystemServicesStrip";

export const Overview: React.FC = () => {
  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-8">
      {/* LEVEL 1: SITUATION (Top Summary Strip) */}
      <section
        aria-label="Level 1 Situation Summary"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4"
      >
        {/* Regional Risk Index (col-span-3) */}
        <div className="lg:col-span-3">
          <RegionalRiskIndex />
        </div>

        {/* Priority Locations Requiring Attention (col-span-5) */}
        <div className="lg:col-span-5">
          <LocationsAttentionList />
        </div>

        {/* Priority Alert Banner (col-span-4) */}
        <div className="lg:col-span-4">
          <CriticalAlertBanner />
        </div>
      </section>

      {/* LEVEL 2 & 3: GEOSPATIAL MAP & LOCATION INSPECTOR */}
      <section
        aria-label="Geospatial Map and Location Inspector"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Large Primary GIS Map Viewport (col-span-8) */}
        <div className="lg:col-span-8">
          <OverviewRiskMap />
        </div>

        {/* Standardized Location Inspector (col-span-4) */}
        <div className="lg:col-span-4">
          <StitchLocationInspector />
        </div>
      </section>

      {/* LEVEL 4: SYSTEM STATUS STRIP */}
      <SystemServicesStrip />
    </div>
  );
};
