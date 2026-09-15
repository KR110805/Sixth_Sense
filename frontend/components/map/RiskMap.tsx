"use client";

import React from "react";
import { RealGisMap } from "./RealGisMap";
import { RoadSegment, RoadExposureEvaluation } from "../../lib/gis/roadNetwork";

interface RiskMapProps {
  onSelectRoad?: (road: RoadSegment, exposure: RoadExposureEvaluation) => void;
  selectedRoadId?: string | null;
}

export const RiskMap: React.FC<RiskMapProps> = ({ onSelectRoad, selectedRoadId }) => {
  return (
    <div className="flex-1 bg-white border border-gray-200 rounded flex flex-col justify-between relative overflow-hidden h-full min-h-[560px]">
      <RealGisMap
        heightClassName="h-full"
        onSelectRoad={onSelectRoad}
        selectedRoadId={selectedRoadId}
        compact={false}
      />
    </div>
  );
};
