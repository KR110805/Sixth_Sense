export interface StateNavItem {
  name: string;
  href: string;
  icon: string;
  badge?: string;
  badgeVariant?: "default" | "warning" | "danger" | "success";
  description?: string;
}

export interface StateNavSection {
  title: string;
  items: StateNavItem[];
}

export const STATE_COMMAND_NAVIGATION: StateNavSection[] = [
  {
    title: "COMMAND",
    items: [
      { name: "Command Center", href: "/", icon: "shield_with_house", description: "State Operations Center Console" },
      { name: "State Situation", href: "/state", icon: "travel_explore", description: "Maharashtra Macro Posture" },
      { name: "Live Operations", href: "/live-operations", icon: "radar", description: "Multi-Agency Coordination Watch" },
    ],
  },
  {
    title: "INTELLIGENCE",
    items: [
      { name: "State Risk", href: "/state-risk", icon: "analytics", description: "District Multi-Hazard Vulnerability" },
      { name: "Multi-Hazard Intelligence", href: "/hazard-intelligence", icon: "warning", description: "Floods, Ghat Slips, Coastal & Seismic" },
      { name: "Weather Intelligence", href: "/weather", icon: "cloud", description: "State Doppler & Rainfall Telemetry" },
      { name: "Satellite & Remote Sensing", href: "/satellite", icon: "satellite_alt", description: "Earth Observation & InSAR Deformations" },
      { name: "Mobility & Traffic", href: "/mobility", icon: "alt_route", description: "Highways, Ghat Passes & Access" },
      { name: "Crowd & Mass Events", href: "/crowd", icon: "groups", description: "Pilgrimage Corridors & Public Gatherings" },
      { name: "Situation Intelligence", href: "/ai-intelligence", icon: "psychology", description: "Cross-Signal Synthesis & Briefing" },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      { name: "Districts (36)", href: "/districts", icon: "domain", description: "Administrative Boundary Readiness" },
      { name: "Pune DEOC", href: "/district/pune", icon: "local_police", badge: "DEMO", badgeVariant: "warning", description: "District Emergency Operations Center" },
      { name: "Incident Command", href: "/incidents", icon: "crisis_alert", description: "Active Hazard Events & Dispatch" },
      { name: "Emergency Resources", href: "/resources", icon: "local_shipping", description: "NDRF, SDRF, Fire, Coast Guard & QRT" },
      { name: "Critical Infrastructure", href: "/infrastructure", icon: "apartment", description: "Dams, Hospitals, Reservoirs & Bridges" },
      { name: "Evacuation & Shelters", href: "/evacuation", icon: "meeting_room", description: "Designated Safe Havens & Corridors" },
      { name: "Field Intelligence", href: "/field-reports", icon: "fact_check", description: "Ground Recon & Verification Queue" },
    ],
  },
  {
    title: "PLANNING",
    items: [
      { name: "Demo Protocol", href: "/demo-protocol", icon: "settings_remote", badge: "SIM", badgeVariant: "warning", description: "Disaster Scenario Simulation & Multi-Role Protocol Controller" },
      { name: "Safe Route Simulation", href: "/scenario-lab/response-simulation", icon: "alt_route", badge: "AI", badgeVariant: "success", description: "Multi-Agency Evacuation & Dispatch Routing" },
      { name: "Risk Forecast", href: "/risk-forecast", icon: "timeline", description: "Medium-Range Multi-Hazard Outlook" },
      { name: "Risk Trends", href: "/risk-trends", icon: "trending_up", description: "Seasonal Shift & Vulnerability Drift" },
      { name: "Scenario Lab", href: "/scenario-lab", icon: "tune", description: "Dam Breach & Cyclone Impact Models" },
      { name: "Historical Disasters", href: "/historical-events", icon: "history", description: "Killari 1993, Malin 2014, Chiplun 2021" },
      { name: "Preparedness Index", href: "/preparedness", icon: "checklist", description: "Inter-Agency Action Readiness Matrix" },
    ],
  },
  {
    title: "SPECIALIZED RISK PREDICTION",
    items: [
      { name: "Pilot Research Overview", href: "/specialized-risk", icon: "biotech", description: "Model Demonstration & Baseline" },
      { name: "Pilot GIS Map", href: "/specialized-risk/map", icon: "map", description: "Slope Sensor Baseline GIS" },
      { name: "Historical Replay", href: "/specialized-risk/replay", icon: "replay", description: "Calibrated Benchmark Reconstructions" },
      { name: "Response Protocol", href: "/specialized-risk/protocol", icon: "account_tree", description: "Deterministic Escalation Decision Graph" },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      { name: "Data Source Health", href: "/system/data-health", icon: "health_and_safety", description: "Agency Feed Latency & Status" },
      { name: "Sensor Network", href: "/sensors", icon: "sensors", description: "Geotechnical Stations & Telemetry" },
      { name: "State Alerts", href: "/alerts", icon: "notifications_active", description: "Disaster Warning Dissemination" },
      { name: "Data Lineage & Provenance", href: "/system/provenance", icon: "verified", description: "Source Authority & Audit Verification" },
      { name: "System Status", href: "/system/status", icon: "developer_board", description: "Gateway Node & Microservice Health" },
    ],
  },
];
