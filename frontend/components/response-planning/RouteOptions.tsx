"use client";

import React, { useState } from "react";
import { CandidateRoute } from "../../lib/responseSimulationData";

interface RouteOptionsProps {
  routes: CandidateRoute[];
  activeRouteId: string;
  onSelectRoute: (routeId: string) => void;
  onSimulateBlockage?: () => void;
}

export const RouteOptions: React.FC<RouteOptionsProps> = ({
  routes,
  activeRouteId,
  onSelectRoute,
  onSimulateBlockage,
}) => {
  const [expandedRouteId, setExpandedRouteId] = useState<string | null>(null);

  const getRiskColor = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]";
      case "HIGH":
        return "bg-[#FFEDD5] text-[#EA580C] border-[#FED7AA]";
      case "MODERATE":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "LOW":
      default:
        return "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]";
    }
  };

  const getCrowdColor = (exposure: string) => {
    switch (exposure) {
      case "HIGH":
      case "CRITICAL":
        return "text-[#DC2626] bg-[#FEE2E2]";
      case "MODERATE":
        return "text-[#D97706] bg-[#FEF3C7]";
      case "LOW":
      default:
        return "text-[#166534] bg-[#DCFCE7]";
    }
  };

  return (
    <div className="space-y-3 font-sans text-xs text-[#171A1F]">
      <div className="flex items-center justify-between pb-1 border-b border-[#D9DDE3]">
        <span className="font-mono font-bold text-[11px] text-[#5F6670] uppercase tracking-wider">
          EVALUATED CANDIDATE ROUTES ({routes.length})
        </span>
        <span className="text-[10px] font-mono text-[#1E40AF] font-bold">MULTI-FACTOR WEIGHTED</span>
      </div>

      <div className="space-y-2.5">
        {routes.map((route) => {
          const isActive = route.id === activeRouteId;
          const isExpanded = expandedRouteId === route.id;
          const isBlocked = route.is_blocked;

          return (
            <div
              key={route.id}
              onClick={() => onSelectRoute(route.id)}
              className={`p-3 rounded-lg border transition-all cursor-pointer ${
                isActive
                  ? "bg-white border-[#1E40AF] shadow-sm ring-1 ring-[#1E40AF]"
                  : isBlocked
                  ? "bg-[#FEF2F2] border-[#FCA5A5] opacity-80"
                  : "bg-white border-[#D9DDE3] hover:border-[#94A3B8]"
              }`}
            >
              {/* Header: Label Badge & Status */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                    route.classification === "PRIMARY_SAFE" && !isBlocked
                      ? "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]"
                      : route.classification === "ALTERNATE"
                      ? "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]"
                      : "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]"
                  }`}
                >
                  {isBlocked ? "BLOCKED ROUTE" : route.label}
                </span>

                {isActive && (
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#1E40AF] text-white">
                    ACTIVE
                  </span>
                )}
              </div>

              {/* Route Name */}
              <h3 className="text-xs font-bold text-[#171A1F] mt-1.5 leading-snug">
                {route.name}
              </h3>

              {/* Key Metrics Row */}
              <div className="grid grid-cols-4 gap-1.5 mt-2 py-1.5 px-2 rounded bg-[#F5F6F8] font-mono text-center border border-[#E5E7EB]">
                <div>
                  <span className="text-[9px] text-[#5F6670] uppercase block">DISTANCE</span>
                  <span className="font-bold text-[#171A1F] text-[11px]">{route.distance_km} km</span>
                </div>
                <div>
                  <span className="text-[9px] text-[#5F6670] uppercase block">ETA</span>
                  <span className={`font-bold text-[11px] ${isBlocked ? "text-[#DC2626]" : "text-[#171A1F]"}`}>
                    {isBlocked ? "FAIL" : `${route.eta_minutes} min`}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-[#5F6670] uppercase block">RISK</span>
                  <span className={`text-[10px] font-bold px-1 rounded border ${getRiskColor(route.risk_level)}`}>
                    {route.risk_score}/100
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-[#5F6670] uppercase block">CROWD</span>
                  <span className={`text-[9px] font-bold px-1 rounded ${getCrowdColor(route.crowd_exposure)}`}>
                    {route.crowd_exposure}
                  </span>
                </div>
              </div>

              {/* Hazard Exposure Description */}
              <p className="text-[11px] text-[#5F6670] mt-2 leading-relaxed">
                {route.hazard_exposure_summary}
              </p>

              {/* Turn-by-Turn Expand Toggle */}
              <div className="mt-2.5 pt-2 border-t border-[#E5E7EB] flex items-center justify-between">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpandedRouteId(isExpanded ? null : route.id);
                  }}
                  className="text-[10px] font-mono text-[#1E40AF] font-bold hover:underline flex items-center gap-0.5"
                >
                  <span className="material-symbols-outlined text-[13px]">
                    {isExpanded ? "expand_less" : "expand_more"}
                  </span>
                  <span>{isExpanded ? "Hide Turn-by-Turn" : `View Route Steps (${route.turn_by_turn.length})`}</span>
                </button>

                {!isActive && !isBlocked && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectRoute(route.id);
                    }}
                    className="text-[10px] font-mono font-bold text-[#1E40AF] bg-[#EFF6FF] px-2 py-0.5 rounded border border-[#BFDBFE] hover:bg-[#DBEAFE]"
                  >
                    Select As Active
                  </button>
                )}
              </div>

              {/* Expanded Turn-by-Turn Steps */}
              {isExpanded && (
                <div className="mt-2 pl-2 border-l-2 border-[#1E40AF] space-y-1.5 text-[11px] font-sans">
                  {route.turn_by_turn.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-1.5">
                      <span className="font-mono text-[9px] text-[#5F6670] font-bold shrink-0">{idx + 1}.</span>
                      <span className="text-[#171A1F]">{step}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
