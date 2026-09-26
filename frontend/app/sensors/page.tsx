"use client";

import React from "react";
import Link from "next/link";

const MAHARASHTRA_SENSOR_ARRAYS = [
  {
    stationId: "MH-PUN-01",
    location: "Bhor Ghat / Khandala Grade",
    district: "Pune",
    type: "Geotechnical Borehole Inclinometer",
    status: "ONLINE",
    battery: "98%",
    channels: "Tilt (X/Y/Z), Pore Water Pressure, Soil Moisture",
    lastPing: "Just now",
  },
  {
    stationId: "MH-RGD-02",
    location: "Varandha Ghat (NH-965DD)",
    district: "Raigad",
    type: "Acoustic Emission & Crack Meter Array",
    status: "ONLINE",
    battery: "94%",
    channels: "Rockfall Velocity, Shear Strain, Rain Gauge",
    lastPing: "1 min ago",
  },
  {
    stationId: "MH-NSK-03",
    location: "Kasara Ghat / Thal Ghat Grade",
    district: "Nashik / Thane",
    type: "Multi-Depth TDR Soil Moisture & Tilt",
    status: "ONLINE",
    battery: "96%",
    channels: "Volumetric Water Content (0.5m, 1.5m, 3.0m)",
    lastPing: "2 mins ago",
  },
  {
    stationId: "MH-KLP-04",
    location: "Radhanagari Dam Spillway Array",
    district: "Kolhapur",
    type: "Hydraulic Ultrasonic Level Gauge",
    status: "ONLINE",
    battery: "100%",
    channels: "Water Level, Outflow Velocity, Reservoir Crest Sensor",
    lastPing: "Just now",
  },
  {
    stationId: "MH-STR-05",
    location: "Koyna Dam Seismological Array",
    district: "Satara",
    type: "Broadband Seismometer & Accelerograph",
    status: "ONLINE",
    battery: "99%",
    channels: "3-Axis Seismic Acceleration, Micro-Tremor FFT",
    lastPing: "Just now",
  },
];

export default function SensorsPage() {
  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto select-none font-sans text-xs text-[#171A1F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D9DDE3] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[24px] text-[#1E40AF]">sensors</span>
            <h1 className="text-xl font-bold uppercase tracking-wide font-mono text-[#171A1F]">
              MAHARASHTRA GEOTECHNICAL &amp; HYDROLOGICAL SENSOR ARRAYS
            </h1>
          </div>
          <p className="text-[13px] text-[#5F6670] mt-1">
            Real-time telemetry from Sahyadri Ghat inclinometers, dam seismographs, and automated river basin gauge arrays.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/system/data-health"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D9DDE3] text-[#171A1F] text-xs font-mono font-bold shadow-sm hover:bg-[#F5F6F8] transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] text-[#1E40AF]">health_and_safety</span>
            <span>Data Health</span>
          </Link>
        </div>
      </div>

      {/* Sensor Station Table */}
      <div className="bg-white border border-[#D9DDE3] rounded-lg shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#D9DDE3] flex items-center justify-between">
          <span className="font-mono font-bold text-xs uppercase text-[#171A1F]">
            ACTIVE STATE IN-SITU MONITORING NODES
          </span>
          <span className="text-[11px] font-mono text-[#16A34A] font-bold">5 Telemetry Nodes Online</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans text-xs">
            <thead className="bg-[#F5F6F8] border-b border-[#D9DDE3] text-[#5F6670] font-mono text-[10px] uppercase">
              <tr>
                <th className="px-4 py-2.5">Node ID</th>
                <th className="px-4 py-2.5">Station Location &amp; Sector</th>
                <th className="px-4 py-2.5">District</th>
                <th className="px-4 py-2.5">Instrument Array</th>
                <th className="px-4 py-2.5">Telemetry Channels</th>
                <th className="px-4 py-2.5">Battery</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9DDE3]">
              {MAHARASHTRA_SENSOR_ARRAYS.map((s) => (
                <tr key={s.stationId} className="hover:bg-[#F5F6F8] transition-colors">
                  <td className="px-4 py-3 font-mono font-bold text-[#1E40AF]">
                    {s.stationId}
                  </td>
                  <td className="px-4 py-3 font-bold text-[#171A1F]">
                    {s.location}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#5F6670]">
                    {s.district}
                  </td>
                  <td className="px-4 py-3 text-[#171A1F]">
                    {s.type}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#5F6670]">
                    {s.channels}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#16A34A] font-bold">
                    {s.battery}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]">
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
