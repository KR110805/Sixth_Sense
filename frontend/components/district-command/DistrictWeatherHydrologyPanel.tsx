"use client";

import React from "react";
import { DistrictWeatherSummary, DistrictHydrologySummary } from "../../lib/districtData";

interface DistrictWeatherHydrologyPanelProps {
  weather: DistrictWeatherSummary;
  hydrology: DistrictHydrologySummary;
}

export const DistrictWeatherHydrologyPanel: React.FC<DistrictWeatherHydrologyPanelProps> = ({
  weather,
  hydrology,
}) => {
  return (
    <div className="space-y-4 font-sans text-xs text-[#171A1F]">
      {/* Top Banner: Meteorological Advisory */}
      <div className="p-3 bg-white rounded border border-[#D9DDE3] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#D9DDE3] pb-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#EA580C]">thunderstorm</span>
            <div>
              <h3 className="font-bold text-sm uppercase font-mono text-[#171A1F]">
                IMD ATMOSPHERIC TELEMETRY & RAINFALL OBSERVATION
              </h3>
              <span className="text-[11px] text-[#5F6670]">{weather.stationName}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
              IMD {weather.warningColor} ALERT
            </span>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#DCFCE7] text-[#16A34A] border border-[#BBF7D0]">
              {weather.provenance}
            </span>
          </div>
        </div>

        {/* Live Gauges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3">
          <div className="p-2.5 rounded bg-[#F8F9FA] border border-[#E5E7EB]">
            <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase block">24H PRECIPITATION</span>
            <div className="text-lg font-bold font-mono text-[#171A1F] mt-0.5">{weather.rainfall24hMm} mm</div>
            <span className="text-[10px] text-[#5F6670]">Ghat catchments: 142.5mm</span>
          </div>

          <div className="p-2.5 rounded bg-[#F8F9FA] border border-[#E5E7EB]">
            <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase block">HOURLY INTENSITY</span>
            <div className="text-lg font-bold font-mono text-[#1E40AF] mt-0.5">{weather.rainfall1hMm} mm/h</div>
            <span className="text-[10px] text-[#5F6670]">Active squall bands</span>
          </div>

          <div className="p-2.5 rounded bg-[#F8F9FA] border border-[#E5E7EB]">
            <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase block">TEMPERATURE & HUMIDITY</span>
            <div className="text-lg font-bold font-mono text-[#171A1F] mt-0.5">{weather.temperatureC}°C • {weather.humidityPct}%</div>
            <span className="text-[10px] text-[#5F6670]">Dew point near saturation</span>
          </div>

          <div className="p-2.5 rounded bg-[#F8F9FA] border border-[#E5E7EB]">
            <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase block">SURFACE WIND</span>
            <div className="text-lg font-bold font-mono text-[#171A1F] mt-0.5">{weather.windSpeedKmh} km/h {weather.windDirection}</div>
            <span className="text-[10px] text-[#5F6670]">Peak gusts to 42 km/h</span>
          </div>
        </div>

        <div className="mt-2.5 p-2 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[11px] text-[#92400E]">
          <strong>IMD BULLETIN: </strong> {weather.warningText}
        </div>
      </div>

      {/* Hydrological Catchment & Reservoirs */}
      <div className="p-3 bg-white rounded border border-[#D9DDE3] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#D9DDE3] pb-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#2563EB]">water_damage</span>
            <div>
              <h3 className="font-bold text-sm uppercase font-mono text-[#171A1F]">
                HYDROLOGY, RESERVOIRS & RIVER GAUGES
              </h3>
              <span className="text-[11px] text-[#5F6670]">{hydrology.basinName}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]">
              AVG STORAGE: {hydrology.avgStoragePct}%
            </span>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]">
              OUTFLOW: {hydrology.activeSpillwayDischargeCusecs.toLocaleString()} CUSECS
            </span>
          </div>
        </div>

        {/* Dams Table */}
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-[#D9DDE3] bg-[#F8F9FA] text-[10px] font-mono text-[#5F6670] uppercase">
                <th className="py-2 px-2.5 font-bold">RESERVOIR DAM</th>
                <th className="py-2 px-2 font-bold">TALUKA</th>
                <th className="py-2 px-2 font-bold">GROSS TMC</th>
                <th className="py-2 px-2 font-bold">STORAGE %</th>
                <th className="py-2 px-2 font-bold">INFLOW (CUSECS)</th>
                <th className="py-2 px-2 font-bold">OUTFLOW (CUSECS)</th>
                <th className="py-2 px-2.5 font-bold text-right">SPILLWAY STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {hydrology.keyReservoirs.map((dam, i) => (
                <tr key={i} className="hover:bg-[#F9FAFB]">
                  <td className="py-2 px-2.5 font-bold text-[#171A1F]">{dam.name}</td>
                  <td className="py-2 px-2 font-mono text-[#5F6670]">{dam.taluka}</td>
                  <td className="py-2 px-2 font-mono">{dam.grossCapacityTmc} TMC</td>
                  <td className="py-2 px-2 font-mono font-bold text-[#1E40AF]">
                    {dam.currentStoragePct}%
                  </td>
                  <td className="py-2 px-2 font-mono">{dam.inflowCusecs.toLocaleString()}</td>
                  <td className="py-2 px-2 font-mono">
                    {dam.outflowCusecs > 0 ? (
                      <strong className="text-[#DC2626]">{dam.outflowCusecs.toLocaleString()}</strong>
                    ) : (
                      "0"
                    )}
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono font-bold">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] border ${
                        dam.status === "DISCHARGING"
                          ? "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]"
                          : dam.status === "FULL"
                          ? "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]"
                          : "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]"
                      }`}
                    >
                      {dam.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* River Stream Gauges */}
        <div className="mt-4 pt-3 border-t border-[#D9DDE3]">
          <span className="text-[10px] font-mono font-bold text-[#5F6670] uppercase tracking-wider block mb-2">
            CRITICAL RIVER STAGE GAUGES (CWC / WRD LIVE MONITORING)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {hydrology.riverGauges.map((rg, idx) => (
              <div key={idx} className="p-2.5 rounded bg-[#F8F9FA] border border-[#E5E7EB] text-[11px]">
                <div className="flex items-center justify-between">
                  <strong className="text-[#171A1F] font-mono">{rg.river}</strong>
                  <span className="text-[9px] font-mono font-bold px-1 rounded bg-[#FEF3C7] text-[#D97706]">
                    {rg.status}
                  </span>
                </div>
                <div className="text-[10px] text-[#5F6670] mt-0.5">{rg.location} ({rg.taluka})</div>
                <div className="mt-2 flex items-baseline justify-between font-mono">
                  <div>
                    <span className="text-[10px] text-[#5F6670] block">CURRENT:</span>
                    <strong className="text-sm text-[#1E40AF]">{rg.currentLevelM}m</strong>
                  </div>
                  <div className="text-right text-[10px] text-[#5F6670]">
                    <div>Warning: {rg.warningLevelM}m</div>
                    <div>Danger: {rg.dangerLevelM}m</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
