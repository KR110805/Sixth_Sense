"use client";

import React, { useState } from "react";
import { useDashboard } from "../dashboard/DashboardContext";
import { MAHARASHTRA_DISTRICTS } from "../../lib/maharashtraData";

interface StateMapControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onSelectDistrictName?: (name: string) => void;
  onToggleBasemap?: () => void;
  currentBasemap?: "light" | "osm";
}

export const StateMapControls: React.FC<StateMapControlsProps> = ({
  onZoomIn,
  onZoomOut,
  onResetView,
  onSelectDistrictName,
  onToggleBasemap,
  currentBasemap = "light",
}) => {
  const { mapLayers, toggleMapLayer } = useDashboard();
  const [layersMenuOpen, setLayersMenuOpen] = useState(false);
  const [districtSelectOpen, setDistrictSelectOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const layerItems = [
    { key: "districts", label: "36 Districts (Maharashtra)", icon: "domain", activeColor: "text-blue-600" },
    { key: "incidents", label: "Active State Incidents", icon: "crisis_alert", activeColor: "text-red-600" },
    { key: "roads", label: "Highways & Expressways", icon: "alt_route", activeColor: "text-slate-800" },
    { key: "infrastructure", label: "Dams, Hospitals & Bridges", icon: "apartment", activeColor: "text-purple-600" },
    { key: "resources", label: "NDRF / SDRF Response Units", icon: "local_shipping", activeColor: "text-emerald-600" },
    { key: "shelters", label: "Designated Relief Shelters", icon: "meeting_room", activeColor: "text-teal-600" },
    { key: "fieldReports", label: "Field Observer Reports", icon: "fact_check", activeColor: "text-orange-600" },
    { key: "weather", label: "IMD Doppler & Rainfall", icon: "cloud", activeColor: "text-indigo-600" },
    { key: "satellite", label: "InSAR Ground Deformation", icon: "satellite_alt", activeColor: "text-cyan-600" },
    { key: "traffic", label: "Ghat Transit Status", icon: "traffic", activeColor: "text-yellow-600" },
    { key: "crowd", label: "Crowd Spatial Density (Simulated)", icon: "groups", activeColor: "text-amber-600" },
    { key: "risk", label: "Multi-Hazard Risk Severity", icon: "warning", activeColor: "text-amber-600" },
  ];

  const activeCount = Object.values(mapLayers).filter(Boolean).length;

  const filteredDistricts = MAHARASHTRA_DISTRICTS.filter((d) =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.marathiName.includes(searchQuery)
  );

  return (
    <>
      {/* TOP LEFT: Minimal Zoom, Extent, Layer Control */}
      <div className="absolute top-3 left-3 z-[500] flex items-center gap-2 select-none font-sans text-xs">
        {/* Zoom / Reset Buttons */}
        <div className="flex items-center bg-white/95 backdrop-blur-md border border-[#D9DDE3] rounded-md shadow-sm p-0.5 gap-0.5">
          <button
            onClick={onZoomIn}
            aria-label="Zoom in"
            className="w-7 h-7 flex items-center justify-center text-[#5F6670] hover:text-[#171A1F] hover:bg-[#F5F6F8] rounded transition-colors"
            title="Zoom In"
          >
            <span className="material-symbols-outlined text-[17px]">add</span>
          </button>
          <button
            onClick={onZoomOut}
            aria-label="Zoom out"
            className="w-7 h-7 flex items-center justify-center text-[#5F6670] hover:text-[#171A1F] hover:bg-[#F5F6F8] rounded transition-colors"
            title="Zoom Out"
          >
            <span className="material-symbols-outlined text-[17px]">remove</span>
          </button>
          <div className="w-[1px] h-4 bg-[#D9DDE3]" />
          <button
            onClick={onResetView}
            aria-label="Reset to Maharashtra Extent"
            className="px-2 h-7 flex items-center gap-1 text-[#5F6670] hover:text-[#171A1F] hover:bg-[#F5F6F8] rounded font-mono text-[11px] transition-colors"
            title="Reset to Maharashtra State Extent"
          >
            <span className="material-symbols-outlined text-[15px]">crop_free</span>
            <span className="hidden 2xl:inline">MAHARASHTRA</span>
          </button>
        </div>

        {/* Layer Toggle Button */}
        <div className="relative">
          <button
            onClick={() => {
              setLayersMenuOpen(!layersMenuOpen);
              setDistrictSelectOpen(false);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md shadow-sm border font-medium text-xs transition-colors ${
              layersMenuOpen
                ? "bg-[#1E40AF] text-white border-[#1E40AF]"
                : "bg-white/95 backdrop-blur-md text-[#171A1F] border-[#D9DDE3] hover:bg-[#F5F6F8]"
            }`}
            aria-label="Toggle GIS map layers"
          >
            <span className="material-symbols-outlined text-[16px]">layers</span>
            <span className="hidden sm:inline">Layers</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded font-mono font-bold bg-[#F5F6F8] text-[#1E40AF] border border-[#D9DDE3]">
              {activeCount}
            </span>
          </button>

          {/* Layer Selection Dropdown Menu */}
          {layersMenuOpen && (
            <div className="absolute top-9 left-0 w-64 bg-white border border-[#D9DDE3] rounded-md shadow-xl p-2 space-y-1 z-50">
              <div className="px-2 py-1 text-[10px] font-bold text-[#5F6670] uppercase font-mono border-b border-[#D9DDE3] flex items-center justify-between">
                <span>MAHARASHTRA GIS LAYERS</span>
                <span>{activeCount}/11</span>
              </div>

              <div className="max-h-72 overflow-y-auto space-y-0.5 pt-1">
                {layerItems.map((layer) => {
                  const isActive = (mapLayers as any)[layer.key];
                  return (
                    <button
                      key={layer.key}
                      onClick={() => toggleMapLayer(layer.key as any)}
                      className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-left transition-colors text-xs ${
                        isActive
                          ? "bg-[#EFF6FF] text-[#1E40AF] font-medium"
                          : "text-[#5F6670] hover:bg-[#F5F6F8] hover:text-[#171A1F]"
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className={`material-symbols-outlined text-[16px] ${isActive ? layer.activeColor : "text-[#9096A2]"}`}>
                          {layer.icon}
                        </span>
                        <span className="truncate">{layer.label}</span>
                      </div>
                      <span className="material-symbols-outlined text-[16px]">
                        {isActive ? "check_box" : "check_box_outline_blank"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TOP RIGHT: District Quick-Jump & Basemap Toggle */}
      <div className="absolute top-3 right-3 z-[500] flex items-center gap-2 select-none font-sans text-xs">
        {/* Basemap Switcher */}
        {onToggleBasemap && (
          <button
            onClick={onToggleBasemap}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md shadow-sm border border-[#D9DDE3] bg-white/95 backdrop-blur-md text-[#171A1F] hover:bg-[#F5F6F8] transition-colors"
            title="Toggle between Light GIS Canvas and OpenStreetMap"
          >
            <span className="material-symbols-outlined text-[16px] text-[#1E40AF]">map</span>
            <span className="hidden 2xl:inline font-mono text-[11px]">
              {currentBasemap === "light" ? "GIS Canvas" : "OSM Streets"}
            </span>
          </button>
        )}

        {/* District Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setDistrictSelectOpen(!districtSelectOpen);
              setLayersMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md shadow-sm border border-[#D9DDE3] bg-white/95 backdrop-blur-md text-[#171A1F] hover:bg-[#F5F6F8] transition-colors font-medium"
          >
            <span className="material-symbols-outlined text-[16px] text-[#1E40AF]">search</span>
            <span className="hidden xl:inline">Jump to District</span>
            <span className="xl:hidden">District</span>
            <span className="material-symbols-outlined text-[14px]">
              {districtSelectOpen ? "expand_less" : "expand_more"}
            </span>
          </button>

          {districtSelectOpen && (
            <div className="absolute top-9 right-0 w-64 bg-white border border-[#D9DDE3] rounded-md shadow-xl p-2 space-y-1.5 z-50">
              <input
                type="text"
                placeholder="Search 36 districts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#F5F6F8] border border-[#D9DDE3] rounded focus:outline-none focus:border-[#1E40AF]"
                autoFocus
              />

              <div className="max-h-60 overflow-y-auto divide-y divide-[#F0F2F5] pt-1">
                {filteredDistricts.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => {
                      onSelectDistrictName?.(d.name);
                      setDistrictSelectOpen(false);
                      setSearchQuery("");
                    }}
                    className="w-full px-2 py-1.5 text-left hover:bg-[#EFF6FF] text-[#171A1F] hover:text-[#1E40AF] transition-colors flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold block">{d.name}</span>
                      <span className="text-[10px] text-[#5F6670]">{d.marathiName} • {d.division}</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-[#EA580C]">
                      {d.riskScore}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
