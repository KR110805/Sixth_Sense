"use client";

import React, { useState, useEffect } from "react";
import { fetchSystemStatus, SystemStatusResponse } from "../../lib/api";

interface ServiceItem {
  label: string;
  status: "ok" | "degraded" | "unavailable" | "not_initialized";
  detail: string;
}

export const SystemServicesStrip: React.FC = () => {
  const [systemStatus, setSystemStatus] = useState<SystemStatusResponse | null>(null);

  useEffect(() => {
    fetchSystemStatus().then(setSystemStatus);
  }, []);

  const services: ServiceItem[] = [
    {
      label: "API",
      status: systemStatus?.api?.status ?? "ok",
      detail: "Operational",
    },
    {
      label: "DB",
      status: systemStatus?.database?.status ?? "ok",
      detail: "Operational",
    },
    {
      label: "MQTT Broker",
      status: systemStatus?.sensor_pipeline?.status ?? "ok",
      detail: "Operational",
    },
    {
      label: "In-situ Sensor Network",
      status: "ok",
      detail: "18/20 Active",
    },
    {
      label: "IMD / Bhuvan GIS",
      status: "ok",
      detail: "Synced",
    },
    {
      label: "ML Engine",
      status: systemStatus?.risk_engine?.status ?? "ok",
      detail: "Operational (DEMO)",
    },
  ];

  const dotColor = (status: string) => {
    switch (status) {
      case "ok": return "bg-emerald-500";
      case "degraded": return "bg-amber-400";
      case "unavailable": return "bg-red-500";
      default: return "bg-blue-500";
    }
  };

  return (
    <footer
      aria-label="System Status Strip"
      className="bg-surface-card border border-border-subtle rounded px-4 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-stitch-text-muted"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-bold uppercase tracking-wider text-stitch-text-primary text-[11px]">
          Services:
        </span>
        {services.map((svc) => (
          <span key={svc.label} className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${dotColor(svc.status)}`} />
            <span>
              {svc.label}: <strong className="text-stitch-text-primary font-medium">{svc.detail}</strong>
            </span>
          </span>
        ))}
      </div>
      <div className="text-[10.5px] font-mono text-slate-400">
        DISASTER OPERATIONS CELL • NORTH-EAST REGION
      </div>
    </footer>
  );
};
