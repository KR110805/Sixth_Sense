"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import {
  RiskAssessmentRecord,
  LatestRiskSummaryResponse,
  RiskExplanationRecord,
  EnvironmentalFeatureRecord,
  LatestFeaturesSummaryResponse,
  fetchLatestRiskSummary,
  fetchLocationRiskExplanation,
  fetchLatestEnvironmentalFeatures,
  AlarmStatusResponse,
  fetchAlarmStatus,
  FusionResponse,
  FusionInput,
  fetchRiskFusion,
  AlertPayload,
  fetchActiveAlerts,
  fetchAllAlerts,
  acknowledgeAlert as apiAcknowledgeAlert,
} from "../../lib/api";
import { TelemetryReadingOut, fetchLatestTelemetry } from "../../lib/telemetry";
import { useWebSocket } from "../../lib/useWebSocket";

export type PilotLocationKey = "guwahati" | "shillong" | "tawang";

export interface PilotLocationConfig {
  key: PilotLocationKey;
  name: string;
  state: string;
  district: string;
  latitude: number;
  longitude: number;
  elevation_m: number;
  slope_deg: number;
  sensor_id: string;
}

export const PILOT_LOCATIONS: Record<PilotLocationKey, PilotLocationConfig> = {
  guwahati: {
    key: "guwahati",
    name: "Guwahati",
    state: "Assam",
    district: "Kamrup Metropolitan",
    latitude: 26.1445,
    longitude: 91.7362,
    elevation_m: 55.4,
    slope_deg: 12.8,
    sensor_id: "NODE-GHY-01",
  },
  shillong: {
    key: "shillong",
    name: "Shillong",
    state: "Meghalaya",
    district: "East Khasi Hills",
    latitude: 25.5788,
    longitude: 91.8933,
    elevation_m: 1525.0,
    slope_deg: 34.2,
    sensor_id: "NODE-SLG-02",
  },
  tawang: {
    key: "tawang",
    name: "Tawang",
    state: "Arunachal Pradesh",
    district: "Tawang District",
    latitude: 27.5861,
    longitude: 91.8694,
    elevation_m: 3048.0,
    slope_deg: 41.6,
    sensor_id: "NODE-TWA-03",
  },
};

export type DrawerTab = "telemetry" | "environment" | "provenance" | "model" | "json";

interface DashboardContextType {
  selectedLocation: PilotLocationKey;
  setSelectedLocation: (loc: PilotLocationKey) => void;
  selectedConfig: PilotLocationConfig;
  
  riskSummary: LatestRiskSummaryResponse | null;
  activeRisk: RiskAssessmentRecord | null;
  activeExplanation: RiskExplanationRecord | null;
  riskLoading: boolean;

  envSummary: LatestFeaturesSummaryResponse | null;
  activeEnv: EnvironmentalFeatureRecord | null;

  telemetryMap: Record<string, TelemetryReadingOut>;
  activeSensorTelemetry: TelemetryReadingOut | null;
  isWsConnected: boolean;
  isTelemetryStale: boolean;
  lastWsMessage: TelemetryReadingOut | null;

  alarmStatus: AlarmStatusResponse | null;

  // Phase 5.1: Risk Fusion
  fusionResult: FusionResponse | null;
  fusionLoading: boolean;

  // Phase 5.2: Alerts Integration
  activeAlerts: AlertPayload[];
  allAlerts: AlertPayload[];
  alertsLoading: boolean;
  acknowledgeAlert: (alertId: string, operator?: string) => Promise<boolean>;
  refreshAlerts: () => Promise<void>;

  // State Command Center Shared State
  selectedDistrict: string | null;
  setSelectedDistrict: (district: string | null) => void;
  selectedIncidentId: string | null;
  setSelectedIncidentId: (id: string | null) => void;
  mapLayers: Record<string, boolean>;
  toggleMapLayer: (layerKey: string) => void;

  // Drawer / Modals
  technicalDrawerOpen: boolean;
  setTechnicalDrawerOpen: (open: boolean) => void;
  technicalDrawerTab: DrawerTab;
  setTechnicalDrawerTab: (tab: DrawerTab) => void;
  openTechnicalDrawerWithTab: (tab: DrawerTab) => void;

  whatIfOpen: boolean;
  setWhatIfOpen: (open: boolean) => void;

  historicalReplayOpen: boolean;
  setHistoricalReplayOpen: (open: boolean) => void;

  refreshAll: () => Promise<void>;
}

const DEFAULT_MAP_LAYERS: Record<string, boolean> = {
  districts: true,
  incidents: true,
  roads: true,
  risk: false,
  infrastructure: false,
  resources: false,
  shelters: false,
  fieldReports: false,
  weather: false,
  satellite: false,
  traffic: false,
  events: false,
  crowd: false,
};

const DashboardContext = createContext<DashboardContextType | null>(null);

export const DashboardProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [selectedLocation, setSelectedLocation] = useState<PilotLocationKey>("shillong");
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [mapLayers, setMapLayers] = useState<Record<string, boolean>>(DEFAULT_MAP_LAYERS);

  const toggleMapLayer = useCallback((layerKey: string) => {
    setMapLayers((prev) => ({
      ...prev,
      [layerKey]: !prev[layerKey],
    }));
  }, []);
  
  const [riskSummary, setRiskSummary] = useState<LatestRiskSummaryResponse | null>(null);
  const [activeExplanation, setActiveExplanation] = useState<RiskExplanationRecord | null>(null);
  const [riskLoading, setRiskLoading] = useState<boolean>(true);

  const [envSummary, setEnvSummary] = useState<LatestFeaturesSummaryResponse | null>(null);
  const [telemetryMap, setTelemetryMap] = useState<Record<string, TelemetryReadingOut>>({});
  const [alarmStatus, setAlarmStatus] = useState<AlarmStatusResponse | null>(null);

  // Phase 5.1: Risk Fusion state
  const [fusionResult, setFusionResult] = useState<FusionResponse | null>(null);
  const [fusionLoading, setFusionLoading] = useState<boolean>(false);

  // Phase 5.2: Alerts state
  const [activeAlerts, setActiveAlerts] = useState<AlertPayload[]>([]);
  const [allAlerts, setAllAlerts] = useState<AlertPayload[]>([]);
  const [alertsLoading, setAlertsLoading] = useState<boolean>(false);

  // Modals & Drawers
  const [technicalDrawerOpen, setTechnicalDrawerOpen] = useState<boolean>(false);
  const [technicalDrawerTab, setTechnicalDrawerTab] = useState<DrawerTab>("telemetry");
  const [whatIfOpen, setWhatIfOpen] = useState<boolean>(false);
  const [historicalReplayOpen, setHistoricalReplayOpen] = useState<boolean>(false);

  // WebSocket Live Stream
  const { isConnected: isWsConnected, lastMessage: lastWsMessage, isStale: isTelemetryStale } = useWebSocket();

  // Update telemetryMap when WebSocket receives message
  useEffect(() => {
    if (lastWsMessage && lastWsMessage.sensor_id) {
      setTelemetryMap((prev) => ({
        ...prev,
        [lastWsMessage.sensor_id]: lastWsMessage,
      }));
    }
  }, [lastWsMessage]);

  // Initial and polling data fetch
  const fetchTelemetryBaseline = useCallback(async () => {
    const latestList = await fetchLatestTelemetry();
    if (latestList && latestList.length > 0) {
      const map: Record<string, TelemetryReadingOut> = {};
      latestList.forEach((t) => {
        map[t.sensor_id] = t;
      });
      setTelemetryMap((prev) => ({ ...map, ...prev }));
    }
  }, []);

  // Build fusion input from current telemetry/env data for the selected location
  const buildFusionInput = useCallback((): FusionInput => {
    const cfg = PILOT_LOCATIONS[selectedLocation];
    const telemetry = telemetryMap[cfg.sensor_id];

    const input: FusionInput = { location: selectedLocation };

    // Environmental evidence from live telemetry
    if (telemetry) {
      input.environmental = {
        rainfall_1h_mm: telemetry.rainfall_mm_hr ?? null,
        soil_moisture_pct: telemetry.soil_moisture_pct ?? null,
        pore_pressure_kpa: telemetry.pore_pressure_kpa ?? null,
        ground_movement_mm: telemetry.ground_movement_mm ?? null,
        tilt_deg: telemetry.tilt_deg ?? null,
        vibration_g: telemetry.vibration_g ?? null,
      };
    }

    return input;
  }, [selectedLocation, telemetryMap]);

  const refreshFusion = useCallback(async () => {
    setFusionLoading(true);
    try {
      const input = buildFusionInput();
      const result = await fetchRiskFusion(input);
      if (result) setFusionResult(result);
    } catch (e) {
      console.error("Fusion refresh error:", e);
    } finally {
      setFusionLoading(false);
    }
  }, [buildFusionInput]);

  const refreshAlerts = useCallback(async () => {
    setAlertsLoading(true);
    try {
      const [active, all, alarm] = await Promise.all([
        fetchActiveAlerts(),
        fetchAllAlerts(),
        fetchAlarmStatus(),
      ]);
      setActiveAlerts(active || []);
      setAllAlerts(all || []);
      if (alarm) setAlarmStatus(alarm);
    } catch (e) {
      console.warn("Alerts refresh error:", e);
    } finally {
      setAlertsLoading(false);
    }
  }, []);

  const acknowledgeAlertAction = useCallback(
    async (alertId: string, operator = "panel_operator") => {
      const ok = await apiAcknowledgeAlert(alertId, operator);
      if (ok) {
        await refreshAlerts();
      }
      return ok;
    },
    [refreshAlerts]
  );

  const refreshAll = useCallback(async () => {
    setRiskLoading(true);
    try {
      const [riskRes, envRes, expRes, alarmRes] = await Promise.all([
        fetchLatestRiskSummary(),
        fetchLatestEnvironmentalFeatures(),
        fetchLocationRiskExplanation(selectedLocation),
        fetchAlarmStatus(),
      ]);

      if (riskRes) setRiskSummary(riskRes);
      if (envRes) setEnvSummary(envRes);
      if (expRes) setActiveExplanation(expRes);
      if (alarmRes) setAlarmStatus(alarmRes);

      await fetchTelemetryBaseline();
      await refreshFusion();
      await refreshAlerts();
    } catch (e) {
      console.error("Dashboard refresh error:", e);
    } finally {
      setRiskLoading(false);
    }
  }, [selectedLocation, fetchTelemetryBaseline, refreshFusion, refreshAlerts]);

  useEffect(() => {
    refreshAll();
    const interval = setInterval(refreshAll, 15000);
    return () => clearInterval(interval);
  }, [refreshAll]);

  // When selectedLocation changes, fetch its explanation, fusion, and alerts
  useEffect(() => {
    fetchLocationRiskExplanation(selectedLocation).then((exp) => {
      if (exp) setActiveExplanation(exp);
    });
    refreshFusion().then(() => refreshAlerts());
  }, [selectedLocation, refreshFusion, refreshAlerts]);

  const selectedConfig = PILOT_LOCATIONS[selectedLocation];

  const activeRisk =
    riskSummary?.locations.find((l) => l.location.toLowerCase() === selectedLocation.toLowerCase()) || null;

  const activeEnv =
    envSummary?.locations.find((l) => l.location_name.toLowerCase() === selectedLocation.toLowerCase()) || null;

  const activeSensorTelemetry = telemetryMap[selectedConfig.sensor_id] || null;

  const openTechnicalDrawerWithTab = (tab: DrawerTab) => {
    setTechnicalDrawerTab(tab);
    setTechnicalDrawerOpen(true);
  };

  return (
    <DashboardContext.Provider
      value={{
        selectedLocation,
        setSelectedLocation,
        selectedConfig,
        riskSummary,
        activeRisk,
        activeExplanation,
        riskLoading,
        envSummary,
        activeEnv,
        telemetryMap,
        activeSensorTelemetry,
        isWsConnected,
        isTelemetryStale,
        lastWsMessage,
        alarmStatus,
        fusionResult,
        fusionLoading,
        activeAlerts,
        allAlerts,
        alertsLoading,
        acknowledgeAlert: acknowledgeAlertAction,
        refreshAlerts,
        technicalDrawerOpen,
        setTechnicalDrawerOpen,
        technicalDrawerTab,
        setTechnicalDrawerTab,
        openTechnicalDrawerWithTab,
        selectedDistrict,
        setSelectedDistrict,
        selectedIncidentId,
        setSelectedIncidentId,
        mapLayers,
        toggleMapLayer,
        whatIfOpen,
        setWhatIfOpen,
        historicalReplayOpen,
        setHistoricalReplayOpen,
        refreshAll,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
};

export function useDashboard(): DashboardContextType {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return ctx;
}
