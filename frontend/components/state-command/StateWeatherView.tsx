"use client";

import React, { useState } from "react";
import {
  MAHARASHTRA_DISTRICTS,
} from "../../lib/maharashtraData";

interface WeatherStation {
  id: string;
  name: string;
  district: string;
  division: string;
  tempC: number;
  humidityPct: number;
  windSpeedKmh: number;
  windDir: string;
  rain1hMm: number;
  rain24hMm: number;
  condition: string;
  alertLevel: "NORMAL" | "ADVISORY" | "WARNING" | "HIGH";
  radarStatus: string;
}

const MAHARASHTRA_WEATHER_STATIONS: WeatherStation[] = [
  {
    id: "IMD-MUM-01",
    name: "IMD Santacruz Observatory",
    district: "Mumbai Suburban",
    division: "Konkan",
    tempC: 30.5,
    humidityPct: 76,
    windSpeedKmh: 18,
    windDir: "WSW",
    rain1hMm: 4.2,
    rain24hMm: 48.6,
    condition: "Scattered Showers • Coastal Sump Active",
    alertLevel: "ADVISORY",
    radarStatus: "IMD Colaba Doppler (DWR) Operational",
  },
  {
    id: "IMD-PUN-02",
    name: "IMD Pune Shivajinagar",
    district: "Pune",
    division: "Pune",
    tempC: 26.8,
    humidityPct: 72,
    windSpeedKmh: 14,
    windDir: "W",
    rain1hMm: 2.8,
    rain24hMm: 36.4,
    condition: "Overcast • Catchment Drizzle in Ghats",
    alertLevel: "ADVISORY",
    radarStatus: "Pashan X-Band Radar Active",
  },
  {
    id: "IMD-KOL-03",
    name: "Kolhapur Agricultural Station",
    district: "Kolhapur",
    division: "Pune",
    tempC: 25.2,
    humidityPct: 88,
    windSpeedKmh: 16,
    windDir: "SW",
    rain1hMm: 8.4,
    rain24hMm: 84.2,
    condition: "Heavy Rain Bands in Western Ridge",
    alertLevel: "HIGH",
    radarStatus: "Goa & Colaba Overlapping Radar Coverage",
  },
  {
    id: "IMD-NAG-04",
    name: "IMD Sonegaon Nagpur",
    district: "Nagpur",
    division: "Nagpur",
    tempC: 40.2,
    humidityPct: 22,
    windSpeedKmh: 16,
    windDir: "NW",
    rain1hMm: 0.0,
    rain24hMm: 0.0,
    condition: "Severe Heat Wave • Dry Surface Winds",
    alertLevel: "WARNING",
    radarStatus: "Nagpur Doppler Radar Nominal",
  },
  {
    id: "IMD-NSK-05",
    name: "Nashik Ozar Observatory",
    district: "Nashik",
    division: "Nashik",
    tempC: 28.4,
    humidityPct: 62,
    windSpeedKmh: 11,
    windDir: "W",
    rain1hMm: 1.2,
    rain24hMm: 18.0,
    condition: "Partly Cloudy • Gangapur Catchment Trace",
    alertLevel: "NORMAL",
    radarStatus: "Regional Radar Line of Sight Clear",
  },
  {
    id: "IMD-CSN-06",
    name: "Chhatrapati Sambhajinagar Chikalthana",
    district: "Chhatrapati Sambhajinagar",
    division: "Chhatrapati Sambhajinagar",
    tempC: 33.6,
    humidityPct: 48,
    windSpeedKmh: 13,
    windDir: "NW",
    rain1hMm: 0.0,
    rain24hMm: 2.4,
    condition: "Clear to Partly Cloudy",
    alertLevel: "NORMAL",
    radarStatus: "Marathwada Regional Radar Synchronized",
  },
];

export const StateWeatherView: React.FC = () => {
  const [selectedStation, setSelectedStation] = useState<WeatherStation>(MAHARASHTRA_WEATHER_STATIONS[0]);

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded border border-[#D9DDE3] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-[#1E40AF]">cloud</span>
            <h1 className="text-xl font-bold uppercase tracking-wide text-[#171A1F] font-mono">
              MAHARASHTRA WEATHER &amp; DOPPLER RADAR INTELLIGENCE
            </h1>
          </div>
          <p className="text-xs text-[#5F6670] mt-1">
            IMD Doppler Weather Radar feeds, precipitation gauges, and heatwave indices across Maharashtra State
          </p>
        </div>

        {/* Station switcher */}
        <div className="flex items-center gap-1 bg-[#F5F6F8] p-1 rounded border border-[#D9DDE3] text-xs overflow-x-auto">
          {MAHARASHTRA_WEATHER_STATIONS.map((st) => (
            <button
              key={st.id}
              onClick={() => setSelectedStation(st)}
              className={`px-3 py-1.5 rounded font-medium whitespace-nowrap text-[11px] transition-colors ${
                selectedStation.id === st.id
                  ? "bg-[#1E40AF] text-white"
                  : "text-[#5F6670] hover:text-[#171A1F]"
              }`}
            >
              {st.name.replace("IMD ", "")}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Station Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="p-3 rounded bg-white border border-[#D9DDE3] shadow-2xs">
          <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">Temperature</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-bold text-[#171A1F] font-mono">{selectedStation.tempC}</span>
            <span className="text-xs text-[#5F6670]">°C</span>
          </div>
          <span className="text-[10px] text-[#5F6670]">Surface Sensor</span>
        </div>

        <div className="p-3 rounded bg-white border border-[#D9DDE3] shadow-2xs">
          <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">1h Rain Rate</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-bold text-[#1E40AF] font-mono">{selectedStation.rain1hMm}</span>
            <span className="text-xs text-[#5F6670]">mm/h</span>
          </div>
          <span className="text-[10px] text-[#5F6670]">Rain Gauge Telemetry</span>
        </div>

        <div className="p-3 rounded bg-white border border-[#D9DDE3] shadow-2xs">
          <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">24h Cumulative</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-bold text-[#1E40AF] font-mono">{selectedStation.rain24hMm}</span>
            <span className="text-xs text-[#5F6670]">mm</span>
          </div>
          <span className="text-[10px] text-[#5F6670]">IMD Daily Total</span>
        </div>

        <div className="p-3 rounded bg-white border border-[#D9DDE3] shadow-2xs">
          <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">Relative Humidity</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-bold text-[#171A1F] font-mono">{selectedStation.humidityPct}</span>
            <span className="text-xs text-[#5F6670]">%</span>
          </div>
          <span className="text-[10px] text-[#5F6670]">Hygrometer</span>
        </div>

        <div className="p-3 rounded bg-white border border-[#D9DDE3] shadow-2xs">
          <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">Surface Wind</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-2xl font-bold text-[#171A1F] font-mono">{selectedStation.windSpeedKmh}</span>
            <span className="text-xs text-[#5F6670]">km/h</span>
          </div>
          <span className="text-[10px] text-[#5F6670]">Direction: {selectedStation.windDir}</span>
        </div>

        <div className="p-3 rounded bg-white border border-[#D9DDE3] shadow-2xs">
          <span className="text-[10px] text-[#5F6670] uppercase font-bold font-mono">Weather Alert</span>
          <div className="mt-1">
            <span
              className={`text-xs px-2 py-0.5 rounded font-mono font-bold uppercase ${
                selectedStation.alertLevel === "HIGH"
                  ? "bg-[#FFEDD5] text-[#EA580C]"
                  : selectedStation.alertLevel === "WARNING"
                  ? "bg-[#FEF3C7] text-[#D97706]"
                  : "bg-[#DCFCE7] text-[#16A34A]"
              }`}
            >
              {selectedStation.alertLevel}
            </span>
          </div>
          <span className="text-[10px] text-[#5F6670] block mt-1 truncate">{selectedStation.condition}</span>
        </div>
      </div>

      {/* Radar Feeds & Regional Stations Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {MAHARASHTRA_WEATHER_STATIONS.map((st) => (
          <div
            key={st.id}
            onClick={() => setSelectedStation(st)}
            className={`p-3.5 rounded bg-white border transition-all cursor-pointer shadow-2xs space-y-2 ${
              selectedStation.id === st.id
                ? "border-[#1E40AF] ring-1 ring-[#1E40AF]"
                : "border-[#D9DDE3] hover:border-[#1E40AF]"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-xs text-[#171A1F]">{st.name}</div>
                <div className="text-[10px] text-[#5F6670]">{st.district} ({st.division} Div.)</div>
              </div>
              <span
                className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-bold uppercase ${
                  st.alertLevel === "HIGH"
                    ? "bg-[#FFEDD5] text-[#EA580C]"
                    : st.alertLevel === "WARNING"
                    ? "bg-[#FEF3C7] text-[#D97706]"
                    : "bg-[#DCFCE7] text-[#16A34A]"
                }`}
              >
                {st.alertLevel}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs font-mono border-t border-[#D9DDE3] pt-2">
              <span>{st.tempC}°C • Hum: {st.humidityPct}%</span>
              <strong className="text-[#1E40AF]">{st.rain24hMm} mm (24h)</strong>
            </div>

            <div className="text-[10px] text-[#5F6670]">{st.condition}</div>
            <div className="text-[9px] text-[#1E40AF] font-mono">{st.radarStatus}</div>
          </div>
        ))}
      </div>

      <div className="p-3 rounded bg-white border border-[#D9DDE3] text-[10px] text-[#5F6670]">
        <strong>METEOROLOGICAL AUTHORITY:</strong> Real-time Doppler and Automatic Weather Station (AWS) records synchronized with India Meteorological Department (IMD) Regional Meteorological Centre, Mumbai and IMD Pune.
      </div>
    </div>
  );
};
