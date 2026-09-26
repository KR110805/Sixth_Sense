// Official Source Registry & Provenance Engine
// Government of Maharashtra - State Emergency Operations Center (SEOC)
// Authoritative lineage tracking for all operational data streams

export type ProvenanceType = "AUTHENTIC" | "SIMULATED" | "RECONSTRUCTED" | "UNAVAILABLE";

export interface DataSourceDefinition {
  id: string;
  name: string;
  shortName: string;
  authority: string;
  category: "WEATHER" | "EARTH_OBSERVATION" | "HYDROLOGY" | "ALERTS" | "GIS" | "FIELD" | "TELEMETRY" | "MODEL";
  provenance: ProvenanceType;
  updateFrequency: string;
  geographicScope: string;
  description: string;
  citation: string;
  isSimulated: boolean;
  status: "LIVE" | "AVAILABLE" | "DEGRADED" | "STANDBY" | "SIMULATED";
}

export const OFFICIAL_SOURCE_REGISTRY: Record<string, DataSourceDefinition> = {
  imd: {
    id: "imd",
    name: "India Meteorological Department",
    shortName: "IMD",
    authority: "Ministry of Earth Sciences, Govt. of India",
    category: "WEATHER",
    provenance: "AUTHENTIC",
    updateFrequency: "10-minute radar / Hourly synoptic",
    geographicScope: "Maharashtra (Mumbai, Pune, Nagpur, Goa Radars)",
    description: "Doppler weather radar reflectivity, AWS precipitation gauges, and heavy rainfall advisories.",
    citation: "IMD Pune & Regional Meteorological Centre Mumbai",
    isSimulated: false,
    status: "STANDBY",
  },
  sachet: {
    id: "sachet",
    name: "NDMA SACHET Disaster Alert Platform",
    shortName: "SACHET",
    authority: "National Disaster Management Authority (NDMA)",
    category: "ALERTS",
    provenance: "AUTHENTIC",
    updateFrequency: "Real-time CAP feeds",
    geographicScope: "Pan-Maharashtra State & District jurisdictions",
    description: "Common Alerting Protocol (CAP) standardized emergency broadcast disseminations.",
    citation: "National Disaster Alert Portal (NDMA/DoT)",
    isSimulated: false,
    status: "STANDBY",
  },
  sdma_maharashtra: {
    id: "sdma_maharashtra",
    name: "Maharashtra State Disaster Management Authority",
    shortName: "SDMA",
    authority: "Relief & Rehabilitation Dept, Govt. of Maharashtra",
    category: "ALERTS",
    provenance: "AUTHENTIC",
    updateFrequency: "Continuous operational dispatch",
    geographicScope: "36 Administrative Districts of Maharashtra",
    description: "State Emergency Operations Center (SEOC) Mantralaya directives and DDMP coordination.",
    citation: "Maharashtra SDMA Official Guidelines & DDMP Archives",
    isSimulated: false,
    status: "AVAILABLE",
  },
  cwc_wris: {
    id: "cwc_wris",
    name: "Central Water Commission & India-WRIS",
    shortName: "CWC / WRIS",
    authority: "Ministry of Jal Shakti / Central Water Commission",
    category: "HYDROLOGY",
    provenance: "AUTHENTIC",
    updateFrequency: "Hourly gauge telemetry",
    geographicScope: "Krishna, Godavari, Bhima, Tapi & Konkan Basins",
    description: "River gauge heights, warning/danger levels, and reservoir capacity monitoring.",
    citation: "India Water Resources Information System (India-WRIS)",
    isSimulated: false,
    status: "AVAILABLE",
  },
  wrd_maharashtra: {
    id: "wrd_maharashtra",
    name: "Maharashtra Water Resources Department",
    shortName: "WRD GoM",
    authority: "Water Resources Department, Govt. of Maharashtra",
    category: "HYDROLOGY",
    provenance: "AUTHENTIC",
    updateFrequency: "Hourly dam level & spillway discharge",
    geographicScope: "Major Reservoirs (Koyna, Jayakwadi, Khadakwasla, Ujjani, Radhanagari)",
    description: "Live reservoir storage percentages, inflow rates, and downstream discharge warnings.",
    citation: "WRD Maharashtra Hydrology Project",
    isSimulated: false,
    status: "AVAILABLE",
  },
  bhuvan_nrsc: {
    id: "bhuvan_nrsc",
    name: "ISRO / NRSC Bhuvan Geospatial Portal",
    shortName: "Bhuvan",
    authority: "National Remote Sensing Centre (NRSC), ISRO",
    category: "EARTH_OBSERVATION",
    provenance: "AUTHENTIC",
    updateFrequency: "Static 30m morphometry / Periodic orthophotos",
    geographicScope: "Western Ghats Sahyadri & Maharashtra Topography",
    description: "CartoDEM 30m stereo elevation, slope gradient rasters, and geological fault lines.",
    citation: "Bhuvan Cartosat-1 Stereo DEM V3R1",
    isSimulated: false,
    status: "AVAILABLE",
  },
  osm_gis: {
    id: "osm_gis",
    name: "OpenStreetMap & Esri GIS Infrastructure",
    shortName: "OSM / Esri",
    authority: "OpenStreetMap Foundation (ODbL) & Esri World Canvas",
    category: "GIS",
    provenance: "AUTHENTIC",
    updateFrequency: "Continuous GIS vector edits",
    geographicScope: "Maharashtra State Highways, Expressways & District Boundaries",
    description: "Mumbai-Pune Expressway, Samruddhi Mahamarg, NH-48, NH-66 and Ghat passes.",
    citation: "© OpenStreetMap contributors • Esri Light Gray Canvas",
    isSimulated: false,
    status: "AVAILABLE",
  },
  hsp_police: {
    id: "hsp_police",
    name: "Highway Safety Patrol (HSP) & Traffic Police",
    shortName: "HSP Police",
    authority: "Maharashtra State Police & MSRDC",
    category: "FIELD",
    provenance: "AUTHENTIC",
    updateFrequency: "Incident-driven dispatch",
    geographicScope: "Expressways, National Highways & Ghat passes",
    description: "Ghat corridor closures, rockfall inspections, and heavy vehicle transit restrictions.",
    citation: "Maharashtra Highway Police Control Room",
    isSimulated: false,
    status: "STANDBY",
  },
  fsi_fire: {
    id: "fsi_fire",
    name: "Forest Survey of India (FSI)",
    shortName: "FSI",
    authority: "Ministry of Environment, Forest & Climate Change",
    category: "EARTH_OBSERVATION",
    provenance: "AUTHENTIC",
    updateFrequency: "SNPP-VIIRS / MODIS satellite passes",
    geographicScope: "Melghat, Tadoba, Sahyadri & Sanjay Gandhi National Park",
    description: "Satellite thermal anomaly detections (satellite fire signals, not confirmed ground fires).",
    citation: "FSI Van Agni Forest Fire Geo-portal",
    isSimulated: false,
    status: "AVAILABLE",
  },
  incois_ocean: {
    id: "incois_ocean",
    name: "INCOIS Coastal Hazard Warning Center",
    shortName: "INCOIS",
    authority: "Indian National Centre for Ocean Information Services",
    category: "EARTH_OBSERVATION",
    provenance: "AUTHENTIC",
    updateFrequency: "6-hour coastal ocean models",
    geographicScope: "Konkan 720 km Coastline (Palghar, Thane, Mumbai, Raigad, Ratnagiri, Sindhudurg)",
    description: "High wave alerts, coastal swell surges, tidal bulletins, and sea condition advisories.",
    citation: "INCOIS Coastal Information & Early Warning System",
    isSimulated: false,
    status: "AVAILABLE",
  },
  sensor_simulator: {
    id: "sensor_simulator",
    name: "In-Situ Geotechnical Sensor Simulator",
    shortName: "IoT Simulator",
    authority: "Sixth Sense Geotechnical Testing Harness",
    category: "TELEMETRY",
    provenance: "SIMULATED",
    updateFrequency: "1-second simulated telemetry",
    geographicScope: "Demonstration Borehole Nodes",
    description: "Simulated borehole inclinometer, piezometer, and pore water pressure stream for sandbox evaluation.",
    citation: "Internal Deterministic Simulation Harness",
    isSimulated: true,
    status: "SIMULATED",
  },
  specialized_pilot_model: {
    id: "specialized_pilot_model",
    name: "Specialized Physical Risk Fusion Model",
    shortName: "Specialized ML",
    authority: "Sixth Sense Research Division",
    category: "MODEL",
    provenance: "RECONSTRUCTED",
    updateFrequency: "Static pilot benchmark replay",
    geographicScope: "Pilot Research Sites (Guwahati, Shillong, Tawang benchmark)",
    description: "Geotechnical susceptibility and rainfall threshold model demonstration (isolated research suite).",
    citation: "Phase 1 Scientific Model Evaluation Archive",
    isSimulated: false,
    status: "AVAILABLE",
  },
};

export const getProvenanceBadge = (provenance: ProvenanceType) => {
  switch (provenance) {
    case "AUTHENTIC":
      return {
        label: "AUTHENTIC",
        classes: "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]",
        dotColor: "bg-[#16A34A]",
      };
    case "SIMULATED":
      return {
        label: "SIMULATED",
        classes: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
        dotColor: "bg-[#D97706]",
      };
    case "RECONSTRUCTED":
      return {
        label: "RECONSTRUCTED",
        classes: "bg-[#F3E8FF] text-[#6B21A8] border-[#E9D5FF]",
        dotColor: "bg-[#9333EA]",
      };
    case "UNAVAILABLE":
    default:
      return {
        label: "UNAVAILABLE",
        classes: "bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]",
        dotColor: "bg-[#9CA3AF]",
      };
  }
};
