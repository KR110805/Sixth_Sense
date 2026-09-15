"use client";

import React from "react";
import { useDashboard } from "../dashboard/DashboardContext";

export const OverviewRiskMap: React.FC = () => {
  const { isWsConnected } = useDashboard();

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden h-[480px] relative">
      {/* Map header */}
      <div className="absolute top-3 left-3 z-[500] bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded shadow-sm border border-gray-200">
        <span className="text-xs font-medium text-gray-700">Regional Risk Map</span>
        <span className="text-xs text-gray-400 ml-2">GHY – SLG – TWG Corridor</span>
      </div>

      {/* Real GIS Map (dynamic import to avoid SSR issues) */}
      <RealGisMapLoader />
    </div>
  );
};

/** Dynamic import wrapper for Leaflet (requires window) */
const RealGisMapLoader: React.FC = () => {
  const [MapComponent, setMapComponent] = React.useState<React.ComponentType<any> | null>(null);

  React.useEffect(() => {
    import("../map/RealGisMap").then((mod) => {
      setMapComponent(() => mod.RealGisMap);
    });
  }, []);

  if (!MapComponent) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-50">
        <span className="text-sm text-gray-400">Loading map…</span>
      </div>
    );
  }

  return <MapComponent compact />;
};
