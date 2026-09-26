"use client";

import React from "react";
import { SystemArchitectureView } from "@/components/architecture/SystemArchitectureView";

export default function SystemStatusPage() {
  return (
    <div className="p-4 sm:p-6 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      <div className="border-b border-[#D9DDE3] pb-4 mb-5">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[24px] text-[#16A34A]">developer_board</span>
          <h1 className="text-xl font-bold uppercase tracking-wide font-mono text-[#171A1F]">
            MAHARASHTRA SEOC SYSTEM STATUS &amp; SERVICES
          </h1>
        </div>
        <p className="text-[13px] text-[#5F6670] mt-1">
          FastAPI backend services, PostgreSQL/PostGIS database health, MQTT broker connections, and sensor ingestion pipelines.
        </p>
      </div>

      <SystemArchitectureView />
    </div>
  );
}
