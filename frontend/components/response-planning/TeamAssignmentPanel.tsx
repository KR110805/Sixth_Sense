"use client";

import React, { useState } from "react";
import { DispatchedTeam } from "../../lib/responseSimulationData";

interface TeamAssignmentPanelProps {
  teams: DispatchedTeam[];
}

export const TeamAssignmentPanel: React.FC<TeamAssignmentPanelProps> = ({ teams }) => {
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(teams[0]?.team_id || null);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ON_SCENE":
        return "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]";
      case "DISPATCHED":
      case "EN_ROUTE":
        return "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]";
      case "STANDBY":
        return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
      case "BUSY":
      default:
        return "bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]";
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "PRIMARY_RESPONSE":
        return { label: "PRIMARY RESCUE", bg: "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]" };
      case "SECONDARY_STANDBY":
        return { label: "SECONDARY STANDBY", bg: "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]" };
      case "MEDICAL_SUPPORT":
        return { label: "MEDICAL EMS", bg: "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]" };
      case "TRAFFIC_CROWD_CONTROL":
        return { label: "TRAFFIC & CROWD", bg: "bg-[#F3E8FF] text-[#6B21A8] border-[#E9D5FF]" };
      default:
        return { label: role, bg: "bg-gray-100 text-gray-700 border-gray-300" };
    }
  };

  return (
    <div className="space-y-3 font-sans text-xs text-[#171A1F]">
      <div className="flex items-center justify-between pb-1 border-b border-[#D9DDE3]">
        <span className="font-mono font-bold text-[11px] text-[#5F6670] uppercase tracking-wider">
          DISPATCHED EMERGENCY FORCES ({teams.length})
        </span>
        <span className="text-[10px] font-mono text-[#16A34A] font-bold">OPTIMIZED ALLOCATION</span>
      </div>

      <div className="space-y-2.5">
        {teams.map((team) => {
          const roleInfo = getRoleBadge(team.role);
          const isExpanded = expandedTeamId === team.team_id;

          return (
            <div
              key={team.team_id}
              className="p-3 rounded-lg bg-white border border-[#D9DDE3] shadow-xs space-y-2 hover:border-[#B0B7C3] transition-colors"
            >
              {/* Header: Role & Status */}
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${roleInfo.bg}`}>
                  {roleInfo.label}
                </span>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border uppercase ${getStatusColor(team.status)}`}>
                  {team.status}
                </span>
              </div>

              {/* Team Name & Agency */}
              <div>
                <h4 className="text-xs font-bold text-[#171A1F] leading-snug">{team.team_name}</h4>
                <span className="text-[10px] text-[#5F6670] block font-mono mt-0.5">
                  Base: {team.base_name}
                </span>
              </div>

              {/* Key Metrics */}
              <div className="grid grid-cols-3 gap-1.5 py-1 px-2 rounded bg-[#F5F6F8] font-mono text-center text-[10px] border border-[#E5E7EB]">
                <div>
                  <span className="text-[#5F6670] block">STRENGTH</span>
                  <strong className="text-[#171A1F]">{team.personnel_count}</strong> personnel
                </div>
                <div>
                  <span className="text-[#5F6670] block">DISTANCE</span>
                  <strong className="text-[#171A1F]">{team.distance_km}</strong> km
                </div>
                <div>
                  <span className="text-[#5F6670] block">ETA</span>
                  <strong className="text-[#1E40AF]">{team.eta_minutes}</strong> min
                </div>
              </div>

              {/* Equipment Tags */}
              <div className="flex flex-wrap gap-1 pt-1">
                {team.equipment.map((eq, i) => (
                  <span
                    key={i}
                    className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]"
                  >
                    {eq}
                  </span>
                ))}
              </div>

              {/* Why This Team Toggle */}
              <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setExpandedTeamId(isExpanded ? null : team.team_id)}
                  className="text-[10px] font-mono text-[#1E40AF] font-bold hover:underline flex items-center gap-0.5"
                >
                  <span className="material-symbols-outlined text-[13px]">
                    {isExpanded ? "expand_less" : "expand_more"}
                  </span>
                  <span>{isExpanded ? "Hide AI Justification" : "Why This Team?"}</span>
                </button>
                <span className="text-[9px] font-mono text-[#16A34A] font-bold">
                  {team.why_this_team.capability_match.split(" ")[0]} Match
                </span>
              </div>

              {/* Expanded Justification Details */}
              {isExpanded && (
                <div className="mt-1 p-2 rounded bg-[#EFF6FF] border border-[#BFDBFE] space-y-1.5 text-[11px] font-sans">
                  <div>
                    <span className="font-bold text-[#1E40AF] block text-[10px] uppercase font-mono">
                      DECISION RATIONALE:
                    </span>
                    <p className="text-[#1E40AF] leading-relaxed">
                      {team.why_this_team.selection_reason}
                    </p>
                  </div>
                  <div className="text-[10px] text-[#5F6670] space-y-0.5">
                    <div><strong>Distance Advantage:</strong> {team.why_this_team.distance_advantage}</div>
                    <div><strong>Capability Profile:</strong> {team.why_this_team.capability_match}</div>
                    <div><strong>Field Note:</strong> {team.why_this_team.status_note}</div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
