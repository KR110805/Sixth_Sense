"use client";

import React from "react";
import { fetchHealth, fetchSystemStatus } from "../../lib/api";

export const SystemHealthStrip: React.FC = () => {
  const [health, setHealth] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    const check = async () => {
      const [h, sys] = await Promise.all([fetchHealth(), fetchSystemStatus()]);
      const map: Record<string, string> = {};
      
      map["API"] = h?.status === "ok" ? "ok" : "offline";
      map["Database"] = sys?.database?.status === "ok" ? "ok" : (sys?.database?.status ?? "offline");
      map["MQTT"] = sys?.sensor_pipeline?.status === "ok" ? "ok" : (sys?.sensor_pipeline?.status ?? "offline");
      map["Risk Engine"] = sys?.risk_engine?.status === "ok" ? "ok" : (sys?.risk_engine?.status ?? "offline");
      
      setHealth(map);
    };
    check();
    const t = setInterval(check, 30000);
    return () => clearInterval(t);
  }, []);

  const dotColor = (status: string) => {
    if (status === "ok") return "bg-green-500";
    if (status === "degraded") return "bg-amber-400";
    return "bg-gray-400";
  };

  return (
    <div className="flex flex-wrap items-center gap-4 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-500">
      <span className="font-medium text-gray-600">System</span>
      {Object.entries(health).map(([name, status]) => (
        <div key={name} className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${dotColor(status)}`} />
          <span>{name}</span>
        </div>
      ))}
      {Object.keys(health).length === 0 && (
        <span className="text-gray-400">Checking…</span>
      )}
    </div>
  );
};
