"use client";

import React from "react";
import { TimelineEvent, ResponsePlan } from "../../lib/responseSimulationData";

interface ResponseTimelineProps {
  timeline: TimelineEvent[];
  responsePlan: ResponsePlan;
}

export const ResponseTimeline: React.FC<ResponseTimelineProps> = ({ timeline, responsePlan }) => {
  return (
    <div className="space-y-4 font-sans text-xs text-[#171A1F]">
      {/* 1. OPERATIONAL DISPATCH TIMELINE */}
      <div className="space-y-2">
        <div className="flex items-center justify-between pb-1 border-b border-[#D9DDE3]">
          <span className="font-mono font-bold text-[11px] text-[#5F6670] uppercase tracking-wider">
            OPERATIONAL RESPONSE TIMELINE (T+0 TO T+20)
          </span>
          <span className="text-[10px] font-mono text-[#1E40AF] font-bold">SEQUENCE MODEL</span>
        </div>

        <div className="relative pl-4 space-y-3 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#D9DDE3]">
          {timeline.map((event, idx) => {
            const isCompleted = event.status === "COMPLETED";
            const isActive = event.status === "ACTIVE";

            return (
              <div key={idx} className="relative space-y-0.5">
                {/* Dot marker */}
                <div
                  className={`absolute -left-[14px] top-1 w-2.5 h-2.5 rounded-full border-2 bg-white ${
                    isCompleted
                      ? "border-[#16A34A] bg-[#16A34A]"
                      : isActive
                      ? "border-[#1E40AF] bg-[#1E40AF] animate-ping"
                      : "border-[#94A3B8]"
                  }`}
                />

                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[10px] text-[#1E40AF] bg-[#EFF6FF] px-1.5 py-0.2 rounded border border-[#BFDBFE]">
                    {event.time_offset}
                  </span>
                  <span className="font-bold text-[11px] text-[#171A1F]">{event.title}</span>
                  <span className="text-[9px] font-mono text-[#5F6670] ml-auto">{event.actor}</span>
                </div>

                <p className="text-[11px] text-[#5F6670] leading-relaxed pl-1">
                  {event.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. STRUCTURED RESPONSE PLAN SOP */}
      <div className="p-3 rounded-lg bg-white border border-[#D9DDE3] shadow-xs space-y-2.5">
        <div className="flex items-center justify-between pb-1.5 border-b border-[#D9DDE3]">
          <span className="font-mono font-bold text-[11px] text-[#171A1F] uppercase tracking-wide">
            {responsePlan.scenario_title}
          </span>
          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0] font-bold">
            STANDARD SOP
          </span>
        </div>

        <div className="space-y-2 text-[11px]">
          <div>
            <span className="font-mono font-bold text-[10px] text-[#1E40AF] uppercase block">
              1. PRIMARY ACTION:
            </span>
            <p className="text-[#171A1F]">{responsePlan.primary_action}</p>
          </div>

          <div>
            <span className="font-mono font-bold text-[10px] text-[#5F6670] uppercase block">
              2. SECONDARY / RESERVE:
            </span>
            <p className="text-[#171A1F]">{responsePlan.secondary_standby}</p>
          </div>

          <div>
            <span className="font-mono font-bold text-[10px] text-[#DC2626] uppercase block">
              3. MEDICAL DIRECTIVE:
            </span>
            <p className="text-[#171A1F]">{responsePlan.medical_directive}</p>
          </div>

          <div>
            <span className="font-mono font-bold text-[10px] text-[#D97706] uppercase block">
              4. TRAFFIC CONTROL:
            </span>
            <p className="text-[#171A1F]">{responsePlan.traffic_directive}</p>
          </div>

          <div>
            <span className="font-mono font-bold text-[10px] text-[#059669] uppercase block">
              5. EVACUATION CORRIDOR:
            </span>
            <p className="text-[#171A1F]">{responsePlan.evacuation_corridor}</p>
          </div>

          <div>
            <span className="font-mono font-bold text-[10px] text-[#475569] uppercase block">
              6. TELEMETRIC MONITORING:
            </span>
            <p className="text-[#171A1F]">{responsePlan.monitoring_directive}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
