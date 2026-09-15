"use client";

import React, { useState, useEffect } from "react";
import { History, ShieldCheck, AlertTriangle, Clock, Database, ChevronRight, FileText, CheckCircle2 } from "lucide-react";

interface ValidationEventDetail {
  id: string;
  title: string;
  location: string;
  coordinates: { latitude: number; longitude: number };
  incident_datetime: string;
  reported_incident: string;
  data_available: string[];
  data_sources: string[];
  data_quality: string;
  timeline: {
    time_offset: string;
    timestamp: string;
    rainfall_accum_mm: number;
    rainfall_1h_mm: number;
    ground_movement_mm: number;
    risk_score: number;
    risk_level: string;
    trend: string;
    primary_driver: string;
    status_note: string;
  }[];
  earliest_elevated_signal: {
    time_before_incident: string;
    elevated_level: string;
    trigger_mechanism: string;
  };
  key_contributing_signals: string[];
  limitations: string[];
  disclaimer: string;
  scientific_statement: string;
}

export const HistoricalValidationView: React.FC = () => {
  const [events, setEvents] = useState<{ id: string; title: string; location: string }[]>([
    { id: "shillong_2022", title: "East Khasi Hills Extreme Precipitation (June 2022)", location: "Shillong / East Khasi Hills, Meghalaya" },
    { id: "nepal_2024", title: "Central Nepal Cloudburst Debris Flows (Sept 2024)", location: "Kavrepalanchok & Kathmandu Basin Fringe, Nepal" },
    { id: "sikkim_2023", title: "South Lhonak Lake GLOF & Flank Landslides (Oct 2023)", location: "Chungthang & Teesta Basin, North Sikkim" },
  ]);
  const [selectedEventId, setSelectedEventId] = useState<string>("shillong_2022");
  const [eventDetail, setEventDetail] = useState<ValidationEventDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function fetchDetail() {
      setLoading(true);
      try {
        const res = await fetch(`http://localhost:8000/api/v1/validation/events/${selectedEventId}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setEventDetail(data);
        }
      } catch (err) {
        console.warn("Error fetching validation event detail:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchDetail();
    return () => {
      isMounted = false;
    };
  }, [selectedEventId]);

  const getSeverityBadge = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return "bg-red-50 text-red-600 border-red-200";
      case "HIGH":
        return "bg-amber-50 text-amber-600 border-amber-500/40";
      case "MODERATE":
        return "bg-yellow-500/20 text-yellow-600 border-yellow-500/30";
      default:
        return "bg-green-50 text-green-600 border-emerald-500/30";
    }
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-10">
      {/* Header Banner */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-200">
          <div>
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-accent" />
              <span className="font-mono font-bold text-sm tracking-wide text-gray-900 uppercase">
                RETROSPECTIVE VALIDATION
              </span>
            </div>
            <p className="text-xs text-gray-500 font-mono mt-0.5">
              Testing the system against known historical incidents
            </p>
          </div>
          <div className="text-[11px] font-mono text-green-600 bg-green-50 px-2.5 py-1 rounded border border-emerald-500/30 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>3 Documented Incident Archives</span>
          </div>
        </div>

        {/* Event Selector Tabs */}
        <div className="mt-3 flex flex-wrap gap-2">
          {events.map((ev) => (
            <button
              key={ev.id}
              onClick={() => setSelectedEventId(ev.id)}
              className={`px-3 py-1.5 rounded font-mono text-xs transition border text-left flex items-center gap-2 ${
                selectedEventId === ev.id
                  ? "bg-gray-100 border-cyan-500 text-accent font-bold shadow"
                  : "bg-gray-50 border-gray-200 text-gray-500 hover:text-gray-700"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              <span>{ev.title}</span>
            </button>
          ))}
        </div>
      </div>

      {eventDetail && (
        <>
          {/* Incident Overview Card */}
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-xs font-mono">
            <div className="flex flex-wrap items-center justify-between pb-2 border-b border-gray-200 mb-3 gap-2">
              <h3 className="font-bold text-gray-900 text-sm">{eventDetail.title}</h3>
              <span className="text-gray-500">{eventDetail.incident_datetime}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                <div className="text-gray-400 text-[11px] uppercase mb-1">Location & Coordinates</div>
                <div className="text-gray-700 font-semibold">{eventDetail.location}</div>
                <div className="text-[10px] text-gray-500 mt-1">
                  Lat: {eventDetail.coordinates.latitude}° N, Lon: {eventDetail.coordinates.longitude}° E
                </div>
              </div>

              <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                <div className="text-gray-400 text-[11px] uppercase mb-1">Reported Disaster Incident</div>
                <div className="text-gray-600 font-sans leading-tight">{eventDetail.reported_incident}</div>
              </div>

              <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                <div className="text-gray-400 text-[11px] uppercase mb-1">Data Quality Assessment</div>
                <div className="text-green-600 font-semibold">{eventDetail.data_quality}</div>
              </div>
            </div>

            <div className="mt-3 p-3 bg-gray-50 border border-gray-100 rounded">
              <div className="text-gray-500 text-[11px] uppercase font-semibold mb-1.5">Official Datasets Available</div>
              <div className="flex flex-wrap gap-1.5">
                {eventDetail.data_available.map((d, i) => (
                  <span key={i} className="px-2 py-0.5 bg-white border border-gray-300 rounded text-[11px] text-gray-600">
                    {d}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Timeline Replay Section */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-accent" />
                <h3 className="font-mono font-bold text-sm text-gray-900 font-medium">
                  Retrospective Timeline Replay
                </h3>
              </div>
              <span className="font-mono text-xs text-gray-500">
                Calculated strictly from physical observation records
              </span>
            </div>

            {/* Timeline progression */}
            <div className="space-y-3">
              {eventDetail.timeline.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded border font-mono text-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3 ${
                    item.risk_level === "CRITICAL"
                      ? "bg-red-500/10 border-red-500/30 text-red-300"
                      : item.risk_level === "HIGH"
                      ? "bg-amber-500/10 border-amber-200 text-amber-300"
                      : "bg-gray-50/80 border-gray-200 text-gray-600"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-20 font-bold text-gray-900 shrink-0 text-sm">
                      {item.time_offset}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-extrabold text-gray-900">
                          Risk: {item.risk_score} / 100
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded border uppercase font-bold ${getSeverityBadge(item.risk_level)}`}>
                          {item.risk_level}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-500 font-sans mt-0.5">
                        {item.status_note}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-right text-[11px] shrink-0">
                    <div>
                      <span className="text-gray-400 block">Rainfall</span>
                      <span className="font-semibold text-gray-700">{item.rainfall_accum_mm} mm</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block">Movement</span>
                      <span className="font-semibold text-gray-700">+{item.ground_movement_mm} mm</span>
                    </div>
                    <div className="w-36 text-right">
                      <span className="text-gray-400 block">Primary Driver</span>
                      <span className="text-gray-600 truncate block">{item.primary_driver}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Key Findings & Earliest Elevated Signal */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Earliest Warning */}
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 font-mono text-xs text-green-600 font-bold uppercase mb-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>EARLIEST ELEVATED SIGNAL</span>
              </div>
              <div className="p-3 bg-gray-50 border border-gray-200 rounded font-mono">
                <div className="text-2xl font-extrabold text-green-600">
                  {eventDetail.earliest_elevated_signal.time_before_incident}
                </div>
                <div className="text-xs text-gray-600 mt-1 font-semibold">
                  Elevated to: {eventDetail.earliest_elevated_signal.elevated_level}
                </div>
                <p className="text-xs text-gray-500 font-sans mt-2 leading-relaxed">
                  {eventDetail.earliest_elevated_signal.trigger_mechanism}
                </p>
              </div>

              <div className="mt-3">
                <h4 className="font-mono text-gray-500 text-xs uppercase mb-1.5 font-semibold">
                  Key Contributing Physical Signals
                </h4>
                <ul className="space-y-1 text-xs font-mono text-gray-600">
                  {eventDetail.key_contributing_signals.map((sig, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-accent">•</span>
                      <span>{sig}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Limitations & Data Gaps */}
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center gap-2 font-mono text-xs text-amber-600 font-bold uppercase mb-2">
                <AlertTriangle className="w-4 h-4" />
                <span>DATA LIMITATIONS & GAPS</span>
              </div>
              <p className="text-xs text-gray-500 font-sans mb-3">
                Scientific credibility requires acknowledging data gaps rather than interpolating or synthesizing missing channels:
              </p>
              <div className="space-y-2 font-mono text-xs">
                {eventDetail.limitations.map((lim, i) => (
                  <div key={i} className="p-2.5 bg-gray-50 border border-gray-200 rounded text-gray-600">
                    <span className="text-amber-600 font-semibold">[Data Gap] </span>
                    {lim}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Scientific Disclaimer */}
          <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-mono text-gray-500 flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-gray-600 font-semibold">
                {eventDetail.scientific_statement}
              </p>
              <p className="text-gray-400 text-[11px]">
                {eventDetail.disclaimer}
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
