"use client";

import React, { useEffect, useState } from "react";
import { Shield, Activity, Clock, MapPin } from "lucide-react";

interface HeaderProps {
  isBackendConnected: boolean;
}

export const Header: React.FC<HeaderProps> = ({ isBackendConnected }) => {
  const [timeStr, setTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }) + " IST"
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="border-b border-surface-border bg-surface/90 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        {/* Left: Project Brand & Designation */}
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2.5 rounded-lg bg-surface-raised border border-surface-border text-green-600 shrink-0">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                SIH26001 — Landslide Risk Monitoring System
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-medium font-semibold bg-emerald-950/80 text-green-600 border border-emerald-800/80 rounded">
                Phase 1 MVP
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5 font-medium">
              AI-powered early warning and environmental intelligence for the North Eastern Region
            </p>
          </div>
        </div>

        {/* Right: Operational Telemetry Status */}
        <div className="flex items-center gap-4 text-xs font-mono text-gray-600">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-surface-raised border border-surface-border rounded-md">
            <MapPin className="w-3.5 h-3.5 text-teal-400" />
            <span>NER (Northeast India)</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-surface-raised border border-surface-border rounded-md">
            <Clock className="w-3.5 h-3.5 text-gray-500" />
            <span>{timeStr || "Loading..."}</span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 bg-surface-raised border border-surface-border rounded-md">
            <div
              className={`w-2 h-2 rounded-full ${
                isBackendConnected
                  ? "bg-emerald-400 animate-pulse-slow"
                  : "bg-amber-400"
              }`}
            />
            <span className="font-semibold text-gray-700">
              {isBackendConnected ? "GATEWAY ONLINE" : "GATEWAY OFFLINE"}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
