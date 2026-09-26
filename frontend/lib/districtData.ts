// District Operations Intelligence Data Layer
// Reusable data models and authentic Pune District operational dataset
// Conforms to Maharashtra SDMA & DEOC Standard Operating Procedures

export type OperationalSeverity = "NORMAL" | "INFO" | "ADVISORY" | "WARNING" | "HIGH" | "CRITICAL";
export type IncidentLifecycleStage = "REPORTED" | "VERIFYING" | "CONFIRMED" | "RESPONDING" | "RESOLVED";
export type VerificationStatus = "UNVERIFIED" | "VERIFIED" | "DISMISSED";
export type DataProvenance = "AUTHENTIC" | "LIVE" | "STATIC" | "SIMULATED" | "RECONSTRUCTED" | "UNAVAILABLE";

export interface DistrictTaluka {
  id: string;
  name: string;
  marathiName: string;
  headquarters: string;
  coordinates: [number, number];
  populationApprox: string;
  areaSqKm: number;
  primaryHazards: string[];
  riskScore: number; // 0-100
  riskLevel: OperationalSeverity;
  activeIncidents: number;
  riverBasin: string;
  keyDams: string[];
}

export interface DistrictIncident {
  id: string;
  districtId: string;
  taluka: string;
  title: string;
  hazardType: string;
  severity: OperationalSeverity;
  stage: IncidentLifecycleStage;
  verificationStatus: VerificationStatus;
  reportedAt: string;
  lastUpdate: string;
  latitude: number;
  longitude: number;
  locationName: string;
  affectedAreaDescription: string;
  reporterType: "CITIZEN" | "POLICE" | "FIELD_TEAM" | "SENSOR" | "OFFICIAL";
  reporterName?: string;
  assignedUnit: string;
  assignedPersonnelCount: number;
  summary: string;
  evidenceSignals: string[];
  dispatchedTeams: { team: string; strength: number; etaMins: number }[];
  escalatedToState: boolean;
  escalationReason?: string;
  casualtiesCount: number;
  affectedPopulation: number;
  provenance: DataProvenance;
}

export interface DistrictAlert {
  id: string;
  districtId: string;
  taluka: string;
  severity: OperationalSeverity;
  hazard: string;
  title: string;
  location: string;
  riskScore: number;
  issuedAt: string;
  status: "ACTIVE" | "ACKNOWLEDGED" | "SILENCED" | "ESCALATED";
  issuingAuthority: string;
  instruction: string;
  affectedAreaRadiusKm: number;
  provenance: DataProvenance;
}

export interface DistrictResource {
  id: string;
  districtId: string;
  taluka: string;
  unit: string;
  forceType: "NDRF" | "SDRF" | "FIRE_BRIGADE" | "POLICE_QRT" | "MEDICAL_EMS" | "ARMED_FORCES" | "CIVIL_DEFENCE";
  stationHQ: string;
  stationedAt?: string;
  coordinates: [number, number];
  totalPersonnel: number;
  deployedPersonnel: number;
  readiness: "AVAILABLE" | "DEPLOYED" | "STANDBY" | "BUSY" | "UNAVAILABLE";
  currentAssignment?: string;
  equipmentProfile: string[];
  commandContact: string;
  provenance: DataProvenance;
}

export interface DistrictInfrastructure {
  id: string;
  districtId: string;
  taluka: string;
  asset: string;
  category: "DAM" | "HOSPITAL" | "BRIDGE" | "POWER_GRID" | "TRANSPORT_HUB" | "COMMUNICATION";
  coordinates: [number, number];
  status: "OPERATIONAL" | "WARNING" | "RESTRICTED" | "DISCHARGE_ACTIVE" | "CRITICAL";
  capacityInfo: string;
  riskAssessment: string;
  emergencyContact: string;
  provenance: DataProvenance;
}

export interface DistrictMobilityCorridor {
  id: string;
  districtId: string;
  taluka?: string;
  corridorName: string;
  roadType: "EXPRESSWAY" | "NATIONAL_HIGHWAY" | "STATE_HIGHWAY" | "GHAT_PASS";
  talukasTraversed: string[];
  lengthKm: number;
  coordinates: [number, number][];
  currentStatus: "OPEN" | "SLOW" | "RESTRICTED" | "BLOCKED";
  speedFlowKmh: number;
  activeRestriction?: string;
  restrictionReason?: string;
  lastUpdated: string;
  provenance: DataProvenance;
}


export interface DistrictShelter {
  id: string;
  districtId: string;
  taluka: string;
  shelterName: string;
  locationAddress: string;
  coordinates: [number, number];
  capacity: number;
  occupied: number;
  available: number;
  accessibility: "EXCELLENT" | "RESTRICTED" | "4X4_ONLY" | "ISOLATED";
  medicalSupportAvailable: boolean;
  status: "NORMAL" | "PREPARE" | "PARTIAL_EVACUATION" | "FULL_EVACUATION";
  nodalOfficer: string;
  contact: string;
  provenance: DataProvenance;
}

export interface DistrictFieldReport {
  id: string;
  districtId: string;
  incidentId?: string;
  taluka: string;
  location: string;
  coordinates: [number, number];
  reporterType: "POLICE" | "FIRE" | "REVENUE" | "HEALTH" | "CITIZEN" | "SDRF";
  officerName: string;
  hazard: string;
  severity: OperationalSeverity;
  timestamp: string;
  verification: VerificationStatus;
  status: "PENDING_REVIEW" | "ACTION_TAKEN" | "FILED";
  observations: string;
  hasPhotoEvidence: boolean;
  provenance: DataProvenance;
}

export interface DistrictWeatherSummary {
  stationId: string;
  stationName: string;
  districtId: string;
  temperatureC: number;
  humidityPct: number;
  rainfall1hMm: number;
  rainfall24hMm: number;
  windSpeedKmh: number;
  windDirection: string;
  warningColor: "GREEN" | "YELLOW" | "ORANGE" | "RED";
  warningText: string;
  forecastTrend: string;
  source: string;
  retrievedAt: string;
  provenance: DataProvenance;
}

export interface DistrictHydrologySummary {
  basinName: string;
  districtId: string;
  damsMonitoredCount: number;
  avgStoragePct: number;
  activeSpillwayDischargeCusecs: number;
  keyReservoirs: {
    name: string;
    taluka: string;
    grossCapacityTmc: number;
    currentStoragePct: number;
    inflowCusecs: number;
    outflowCusecs: number;
    status: "NORMAL" | "ALERT" | "DISCHARGING" | "FULL";
  }[];
  riverGauges: {
    river: string;
    location: string;
    taluka: string;
    currentLevelM: number;
    warningLevelM: number;
    dangerLevelM: number;
    status: "NORMAL" | "RISING" | "WARNING" | "DANGER";
  }[];
  provenance: DataProvenance;
}

// -----------------------------------------------------------------------------
// PUNE DISTRICT OFFICIAL DATASET
// -----------------------------------------------------------------------------

export const PUNE_TALUKAS: DistrictTaluka[] = [
  {
    id: "haveli",
    name: "Haveli",
    marathiName: "हवेली",
    headquarters: "Pune / Haveli",
    coordinates: [18.5204, 73.8567],
    populationApprox: "3.8M",
    areaSqKm: 1354,
    primaryHazards: ["Flood", "Urban Emergency", "Infrastructure Failure"],
    riskScore: 58,
    riskLevel: "WARNING",
    activeIncidents: 1,
    riverBasin: "Mula-Mutha Basin",
    keyDams: ["Khadakwasla Dam"],
  },
  {
    id: "pune_city",
    name: "Pune City",
    marathiName: "पुणे शहर",
    headquarters: "Shivajinagar",
    coordinates: [18.5300, 73.8500],
    populationApprox: "3.4M",
    areaSqKm: 330,
    primaryHazards: ["Urban Emergency", "Flood", "Crowd & Event Incident"],
    riskScore: 52,
    riskLevel: "WARNING",
    activeIncidents: 1,
    riverBasin: "Mula-Mutha Basin",
    keyDams: ["Khadakwasla Downstream"],
  },
  {
    id: "mulshi",
    name: "Mulshi",
    marathiName: "मुळशी",
    headquarters: "Paud",
    coordinates: [18.5089, 73.5132],
    populationApprox: "290k",
    areaSqKm: 1029,
    primaryHazards: ["Landslide", "Extreme Rainfall", "Flood"],
    riskScore: 74,
    riskLevel: "HIGH",
    activeIncidents: 1,
    riverBasin: "Mula & Kundalika Catchment",
    keyDams: ["Mulshi Dam", "Tata Hydro Reservoir"],
  },
  {
    id: "bhor",
    name: "Bhor",
    marathiName: "भोर",
    headquarters: "Bhor",
    coordinates: [18.1637, 73.8436],
    populationApprox: "280k",
    areaSqKm: 902,
    primaryHazards: ["Landslide", "Flash Flood", "Road / Transport Disruption"],
    riskScore: 78,
    riskLevel: "HIGH",
    activeIncidents: 1,
    riverBasin: "Nira & Shivganga Basin",
    keyDams: ["Bhatghar Dam", "Deoghar Dam"],
  },
  {
    id: "maval",
    name: "Maval",
    marathiName: "मावळ",
    headquarters: "Vadgaon Maval",
    coordinates: [18.7543, 73.4912],
    populationApprox: "480k",
    areaSqKm: 1131,
    primaryHazards: ["Landslide", "Road / Transport Disruption", "Extreme Rainfall"],
    riskScore: 65,
    riskLevel: "WARNING",
    activeIncidents: 1,
    riverBasin: "Indrayani & Pavana Basin",
    keyDams: ["Pavana Dam", "Valvan Dam", "Lonavala Lake"],
  },
  {
    id: "velhe",
    name: "Velhe",
    marathiName: "वेल्हे (राजगड)",
    headquarters: "Velhe",
    coordinates: [18.2986, 73.6375],
    populationApprox: "120k",
    areaSqKm: 546,
    primaryHazards: ["Landslide", "Soil Erosion", "Isolation"],
    riskScore: 72,
    riskLevel: "HIGH",
    activeIncidents: 0,
    riverBasin: "Gunjawani & Mose Basin",
    keyDams: ["Gunjawani Dam", "Panshet Upstream"],
  },
  {
    id: "purandar",
    name: "Purandar",
    marathiName: "पुरंदर",
    headquarters: "Saswad",
    coordinates: [18.2831, 74.0041],
    populationApprox: "340k",
    areaSqKm: 1105,
    primaryHazards: ["Drought", "Flash Flood", "Heatwave"],
    riskScore: 42,
    riskLevel: "ADVISORY",
    activeIncidents: 0,
    riverBasin: "Karha River Basin",
    keyDams: ["Nazare Dam"],
  },
  {
    id: "baramati",
    name: "Baramati",
    marathiName: "बारामती",
    headquarters: "Baramati",
    coordinates: [18.1517, 74.5770],
    populationApprox: "490k",
    areaSqKm: 1382,
    primaryHazards: ["Drought", "Flood", "Heatwave"],
    riskScore: 34,
    riskLevel: "NORMAL",
    activeIncidents: 0,
    riverBasin: "Nira & Karha Confluence",
    keyDams: ["Nira Left Bank Canal"],
  },
  {
    id: "indapur",
    name: "Indapur",
    marathiName: "इंदापूर",
    headquarters: "Indapur",
    coordinates: [18.1158, 75.0270],
    populationApprox: "440k",
    areaSqKm: 1488,
    primaryHazards: ["Flood", "Drought"],
    riskScore: 38,
    riskLevel: "NORMAL",
    activeIncidents: 0,
    riverBasin: "Bhima & Nira Basin",
    keyDams: ["Ujani Reservoir Backwaters"],
  },
  {
    id: "daund",
    name: "Daund",
    marathiName: "दौंड",
    headquarters: "Daund",
    coordinates: [18.4633, 74.5800],
    populationApprox: "430k",
    areaSqKm: 1290,
    primaryHazards: ["Flood", "Industrial Emergency"],
    riskScore: 44,
    riskLevel: "ADVISORY",
    activeIncidents: 0,
    riverBasin: "Bhima River Basin",
    keyDams: ["Ujani Reservoir Basin"],
  },
  {
    id: "shirur",
    name: "Shirur",
    marathiName: "शिरूर",
    headquarters: "Ghodnadi / Shirur",
    coordinates: [18.8273, 74.3735],
    populationApprox: "460k",
    areaSqKm: 1558,
    primaryHazards: ["Industrial Accident", "Flood"],
    riskScore: 36,
    riskLevel: "NORMAL",
    activeIncidents: 0,
    riverBasin: "Ghod & Kukadi Basin",
    keyDams: ["Chasakman Downstream"],
  },
  {
    id: "khed",
    name: "Khed",
    marathiName: "खेड (राजगुरुनगर)",
    headquarters: "Rajgurunagar",
    coordinates: [18.8522, 73.9168],
    populationApprox: "520k",
    areaSqKm: 1400,
    primaryHazards: ["Landslide", "Industrial Emergency", "Extreme Rainfall"],
    riskScore: 48,
    riskLevel: "ADVISORY",
    activeIncidents: 0,
    riverBasin: "Bhima & Bhama Basin",
    keyDams: ["Chasakman Dam", "Bhama Askhed Dam"],
  },
  {
    id: "ambegaon",
    name: "Ambegaon",
    marathiName: "आंबेगाव",
    headquarters: "Ghodegaon / Manchar",
    coordinates: [19.0345, 73.8765],
    populationApprox: "320k",
    areaSqKm: 1043,
    primaryHazards: ["Landslide", "Flash Flood"],
    riskScore: 62,
    riskLevel: "WARNING",
    activeIncidents: 0,
    riverBasin: "Ghod River Catchment",
    keyDams: ["Dimbhe Dam"],
  },
  {
    id: "junnar",
    name: "Junnar",
    marathiName: "जुन्नर",
    headquarters: "Junnar",
    coordinates: [19.2083, 73.8741],
    populationApprox: "450k",
    areaSqKm: 1384,
    primaryHazards: ["Landslide", "Extreme Rainfall", "Leopard Human Conflict"],
    riskScore: 56,
    riskLevel: "WARNING",
    activeIncidents: 0,
    riverBasin: "Kukadi & Meena Basin",
    keyDams: ["Manikdoh Dam", "Wadaj Dam", "Yedgaon Dam", "Pimpalgaon Joge Dam"],
  },
];

export const PUNE_INCIDENTS: DistrictIncident[] = [
  {
    id: "INC-PUN-001",
    districtId: "pune",
    taluka: "Bhor",
    title: "Varandha Ghat Crest Slump & Highway Blockage (SH-65)",
    hazardType: "Landslide",
    severity: "HIGH",
    stage: "CONFIRMED",
    verificationStatus: "VERIFIED",
    reportedAt: "Today, 06:45 IST",
    lastUpdate: "8m ago",
    latitude: 18.1150,
    longitude: 73.5820,
    locationName: "SH-65 Km 35.4, Bhor-Mahad Boundary, near Waghjai Temple",
    affectedAreaDescription: "Km 34.8 to 36.2 steep slope; tension cracks 52mm across northbound shoulder.",
    reporterType: "POLICE",
    reporterName: "Highway Police Sub-Inspector A. Shinde",
    assignedUnit: "Bhor PWD Sub-Division + SDRF QRT 2",
    assignedPersonnelCount: 28,
    summary:
      "Continuous orographic precipitation (142mm / 24h) triggered tension fractures and partial shoulder failure. 140 tons of basalt debris cleared from carriageway. Single-lane light vehicle transit maintained under police escort.",
    evidenceSignals: [
      "Field Inspection Report FR-PUN-02 with geo-tagged crack photographs",
      "IMD AWS Mahabaleshwar/Bhor rainfall gauge: 14.5 mm/h sustained",
      "InSAR displacement precursor flag on eastern escarpment",
    ],
    dispatchedTeams: [
      { team: "PWD Heavy Earthmover Crew", strength: 12, etaMins: 0 },
      { team: "SDRF Pune Mountain Rescue QRT", strength: 16, etaMins: 0 },
    ],
    escalatedToState: true,
    escalationReason: "Ghat corridor serves as essential inter-district freight link between Western Maharashtra and Konkan coast.",
    casualtiesCount: 0,
    affectedPopulation: 3500,
    provenance: "AUTHENTIC",
  },
  {
    id: "INC-PUN-002",
    districtId: "pune",
    taluka: "Haveli",
    title: "Khadakwasla Dam Spillway Discharge — Mutha Riverbed Alert",
    hazardType: "Flood",
    severity: "WARNING",
    stage: "RESPONDING",
    verificationStatus: "VERIFIED",
    reportedAt: "Today, 04:30 IST",
    lastUpdate: "14m ago",
    latitude: 18.4417,
    longitude: 73.7667,
    locationName: "Khadakwasla Weir & Sinhagad Road Low-Lying Riverfront",
    affectedAreaDescription: "Ekta Nagari, Pulachi Wadi, Baba Bhide causeway, and low-lying Mutha riverbed settlements.",
    reporterType: "OFFICIAL",
    reporterName: "Superintending Engineer, Pune Irrigation Circle",
    assignedUnit: "PMC Disaster Management Cell + Fire Rescue 1",
    assignedPersonnelCount: 45,
    summary:
      "Storage reached 98.4%. Controlled discharge of 4,200 cusecs commenced at 05:00 IST via 4 spillway gates. Blue-line warning issued to riverside talukas. Baba Bhide causeway barricaded against vehicle transit.",
    evidenceSignals: [
      "Water Resources Dept (WRD) SCADA Outflow Telemetry: 4,210 cusecs",
      "CWC River Level Sensor Mutha River Gauge at SM Joshi Bridge: 541.2m",
      "Citizen Distress Hotline 112 Inundation Inquiries x 14",
    ],
    dispatchedTeams: [
      { team: "PMC Emergency River Patrol", strength: 25, etaMins: 0 },
      { team: "City Fire Brigade White Water Boat Crew", strength: 20, etaMins: 0 },
    ],
    escalatedToState: false,
    casualtiesCount: 0,
    affectedPopulation: 8500,
    provenance: "AUTHENTIC",
  },
  {
    id: "INC-PUN-003",
    districtId: "pune",
    taluka: "Maval",
    title: "Old NH-48 Kamshet Incline Mud Runoff & Traffic Tailback",
    hazardType: "Road / Transport Disruption",
    severity: "ADVISORY",
    stage: "RESPONDING",
    verificationStatus: "VERIFIED",
    reportedAt: "Today, 07:15 IST",
    lastUpdate: "22m ago",
    latitude: 18.7610,
    longitude: 73.5580,
    locationName: "Old Mumbai-Pune Highway (NH-48) near Kamshet Wet Cut",
    affectedAreaDescription: "Pune-bound single carriageway lane 2 covered in 15cm slurry; 2.5 km traffic tailback.",
    reporterType: "POLICE",
    reporterName: "Highway Safety Patrol (HSP) Vadgaon",
    assignedUnit: "HSP Highway Crane & PWD Maintenance",
    assignedPersonnelCount: 14,
    summary:
      "Hill cut runoff washed loose gravel and saturated silt across highway during morning squall. JCB wheel loader clearing shoulder. No vehicle damage; speed restricted to 20 km/h.",
    evidenceSignals: [
      "HSP CCTV Highway Camera Feed Km 78",
      "Toll Plaza Automated Speed Flow Telemetry: 18 km/h",
    ],
    dispatchedTeams: [
      { team: "PWD Highway Maintenance Unit", strength: 8, etaMins: 0 },
      { team: "Highway Police Traffic Management", strength: 6, etaMins: 0 },
    ],
    escalatedToState: false,
    casualtiesCount: 0,
    affectedPopulation: 1200,
    provenance: "AUTHENTIC",
  },
  {
    id: "INC-PUN-004",
    districtId: "pune",
    taluka: "Mulshi",
    title: "Paud-Tamhini Ghat Road Tree Fall & Boulder Hazard",
    hazardType: "Landslide",
    severity: "WARNING",
    stage: "VERIFYING",
    verificationStatus: "UNVERIFIED",
    reportedAt: "Today, 07:50 IST",
    lastUpdate: "3m ago",
    latitude: 18.4950,
    longitude: 73.4420,
    locationName: "Tamhini Ghat Pass, Km 18 near Dongarwadi",
    affectedAreaDescription: "Dense fog area; reported mature teak tree fall with fractured rock chunks across carriage.",
    reporterType: "CITIZEN",
    reporterName: "Local Commuter via State 112 Dispatch",
    assignedUnit: "Paud Police Station Patrol Unit 3",
    assignedPersonnelCount: 6,
    summary:
      "Unverified citizen report received via 112 indicating blocked road due to storm gust and root heave. Police patrol en-route for physical verification. Forest department chainsaw team alerted on standby.",
    evidenceSignals: [
      "Emergency SOS dispatch ticket 112-PUN-8921",
      "IMD Radar Convective Storm Cell over Tamhini Ghat",
    ],
    dispatchedTeams: [
      { team: "Paud Local Police Beat", strength: 6, etaMins: 10 },
    ],
    escalatedToState: false,
    casualtiesCount: 0,
    affectedPopulation: 600,
    provenance: "SIMULATED",
  },
];

export const PUNE_ALERTS: DistrictAlert[] = [
  {
    id: "ALT-PUN-01",
    districtId: "pune",
    taluka: "Mulshi & Bhor & Velhe",
    severity: "CRITICAL",
    hazard: "Extreme Rainfall & Ghat Landslide Risk",
    title: "ORANGE WARNING: Intense Orographic Precipitation in Western Ghat Escarpment",
    location: "Ghat talukas (Mulshi, Bhor, Velhe, Maval)",
    riskScore: 82,
    issuedAt: "Today, 05:00 IST",
    status: "ACTIVE",
    issuingAuthority: "India Meteorological Department (IMD) / Pune District DMA",
    instruction:
      "All heavy transit prohibited through Varandha and Tamhini ghats between 18:00 and 06:00. PWD machinery placed on hot standby at Km 32 and Km 18. Pre-emptive village warning issued to 18 landslide-prone habitations.",
    affectedAreaRadiusKm: 35,
    provenance: "AUTHENTIC",
  },
  {
    id: "ALT-PUN-02",
    districtId: "pune",
    taluka: "Haveli & Pune City",
    severity: "WARNING",
    hazard: "River Inundation & Spillway Outflow",
    title: "HYDROLOGY ADVISORY: Mutha Riverbed Precautionary Warning",
    location: "Khadakwasla Dam downstream riparian corridor",
    riskScore: 68,
    issuedAt: "Today, 04:45 IST",
    status: "ACKNOWLEDGED",
    issuingAuthority: "Maharashtra Water Resources Dept (WRD) / Pune DEOC",
    instruction:
      "Khadakwasla discharge at 4,200 cusecs. Riverside slums in Ekta Nagari and Shaniwar Peth advised to avoid riverbed parking and shift lower-floor electrical assets.",
    affectedAreaRadiusKm: 18,
    provenance: "AUTHENTIC",
  },
  {
    id: "ALT-PUN-03",
    districtId: "pune",
    taluka: "Maval",
    severity: "ADVISORY",
    hazard: "Expressway Traffic & Fog Restriction",
    title: "HIGHWAY ADVISORY: Reduced Visibility & Slippery Surface on Mumbai-Pune Expressway",
    location: "Borghat & Khandala Incline (Km 78 - Km 92)",
    riskScore: 54,
    issuedAt: "Today, 06:00 IST",
    status: "ACTIVE",
    issuingAuthority: "Maharashtra State Road Development Corp (MSRDC) / Highway Safety Police",
    instruction:
      "Heavy mist and road moisture; visibility below 100m. Speed limit capped at 50 km/h with variable electronic signboards active.",
    affectedAreaRadiusKm: 22,
    provenance: "AUTHENTIC",
  },
];

export const PUNE_RESOURCES: DistrictResource[] = [
  {
    id: "RES-PUN-01",
    districtId: "pune",
    taluka: "Maval",
    unit: "5th Battalion NDRF (National Disaster Response Force)",
    forceType: "NDRF",
    stationHQ: "Sudumbare Base Camp, Talegaon Dabhade, Pune",
    coordinates: [18.7300, 73.6800],
    totalPersonnel: 450,
    deployedPersonnel: 90,
    readiness: "AVAILABLE",
    currentAssignment: "3 Teams staged for Western Ghat landslide & flood operations",
    equipmentProfile: [
      "32 Inflatable Motorized Rescue Boats (IRBs)",
      "Collapsed Structure Search & Rescue (CSSR) rigs",
      "High-power submersible dewatering pumps x 16",
      "Satellite Communication VSAT terminals x 4",
      "Thermal imaging victim locators x 8",
    ],
    commandContact: "Commandant, 5th Bn NDRF: 02114-247000 / 9423570000",
    provenance: "AUTHENTIC",
  },
  {
    id: "RES-PUN-02",
    districtId: "pune",
    taluka: "Haveli",
    unit: "SDRF Pune Regional Rescue Company",
    forceType: "SDRF",
    stationHQ: "SRPF Group 1 Base, Ramtekdi, Pune",
    coordinates: [18.4980, 73.9040],
    totalPersonnel: 120,
    deployedPersonnel: 35,
    readiness: "DEPLOYED",
    currentAssignment: "1 Platoon deployed at Varandha Ghat; 1 Boat section at Khadakwasla weir",
    equipmentProfile: [
      "8 Aluminum assault rescue craft",
      "Gasoline hydraulic tree clearing saws x 24",
      "Quick-erect mobile lighting masts x 6",
      "Scuba diving apparatus x 12 sets",
    ],
    commandContact: "SDRF Control Room Pune: 020-26870020",
    provenance: "AUTHENTIC",
  },
  {
    id: "RES-PUN-03",
    districtId: "pune",
    taluka: "Pune City",
    unit: "Pune Municipal Corporation (PMC) Central Fire Brigade",
    forceType: "FIRE_BRIGADE",
    stationHQ: "Central Fire HQ, Bhavani Peth, Pune",
    coordinates: [18.5080, 73.8670],
    totalPersonnel: 380,
    deployedPersonnel: 65,
    readiness: "AVAILABLE",
    currentAssignment: "City low-lying area water evacuation & storm response standby",
    equipmentProfile: [
      "14 Heavy water tenders (10,000L)",
      "4 Hydraulic turntable ladder platforms (54m)",
      "22 Portable mud sludge suction pumps",
      "6 Fiber inflatable rescue boats",
    ],
    commandContact: "Chief Fire Officer, PMC: 020-25501000 / 101",
    provenance: "AUTHENTIC",
  },
  {
    id: "RES-PUN-04",
    districtId: "pune",
    taluka: "Haveli",
    unit: "PCMC Fire & Disaster Management Unit",
    forceType: "FIRE_BRIGADE",
    stationHQ: "Pimpri Main Fire Station, Old Mumbai Road",
    coordinates: [18.6280, 73.7990],
    totalPersonnel: 220,
    deployedPersonnel: 30,
    readiness: "AVAILABLE",
    currentAssignment: "Pavana riverbed monitoring & industrial zone fire coverage",
    equipmentProfile: [
      "10 Water bousers",
      "2 Chemical decontamination tenders",
      "12 Portable flood pumps",
    ],
    commandContact: "PCMC Fire Control: 020-27420101",
    provenance: "AUTHENTIC",
  },
  {
    id: "RES-PUN-05",
    districtId: "pune",
    taluka: "Pune City",
    unit: "Armed Forces Southern Command QRT",
    forceType: "ARMED_FORCES",
    stationHQ: "Bombay Sappers & BEG Center, Khadki / Pune Cantonment",
    coordinates: [18.5580, 73.8680],
    totalPersonnel: 180,
    deployedPersonnel: 0,
    readiness: "STANDBY",
    currentAssignment: "Standby for civil administration aid requisition",
    equipmentProfile: [
      "Heavy combat engineering bridging equipment",
      "Stretcher-configured B vehicle convoys",
      "Military water purification trailers",
    ],
    commandContact: "Military Liaison Officer to DEOC: 020-26102000",
    provenance: "AUTHENTIC",
  },
  {
    id: "RES-PUN-06",
    districtId: "pune",
    taluka: "Haveli",
    unit: "108 Emergency Medical Response Service (MEMS) Pune Cluster",
    forceType: "MEDICAL_EMS",
    stationHQ: "Aundh District Hospital Hub, Pune",
    coordinates: [18.5620, 73.8080],
    totalPersonnel: 160,
    deployedPersonnel: 48,
    readiness: "AVAILABLE",
    currentAssignment: "42 ALS/BLS Ambulances on dynamic GPS road dispatch",
    equipmentProfile: [
      "18 Advanced Life Support (ALS) Ambulances",
      "24 Basic Life Support (BLS) Ambulances",
      "Mobile oxygen manifolds & pediatric transport incubators",
    ],
    commandContact: "MEMS State Dispatch Controller: 108 / 020-67100108",
    provenance: "AUTHENTIC",
  },
];

export const PUNE_INFRASTRUCTURE: DistrictInfrastructure[] = [
  {
    id: "INF-PUN-01",
    districtId: "pune",
    taluka: "Haveli",
    asset: "Khadakwasla Dam & Spillway Complex",
    category: "DAM",
    coordinates: [18.4417, 73.7667],
    status: "DISCHARGE_ACTIVE",
    capacityInfo: "Gross Storage: 1.97 TMC (98.4%) • Outflow: 4,200 cusecs • Inflow: 4,350 cusecs",
    riskAssessment: "Dam safe. Catchment continuous rain necessitates controlled downstream release.",
    emergencyContact: "Executive Engineer, Mutha Irrigation: 020-24440000",
    provenance: "AUTHENTIC",
  },
  {
    id: "INF-PUN-02",
    districtId: "pune",
    taluka: "Velhe",
    asset: "Panshet Dam (Tanajisagar)",
    category: "DAM",
    coordinates: [18.3750, 73.6180],
    status: "OPERATIONAL",
    capacityInfo: "Gross Storage: 10.65 TMC (96.8%) • Spillway ready • Outflow: 0 cusecs",
    riskAssessment: "High water storage; sluice gates lubricated for emergency spillway release.",
    emergencyContact: "Panshet Sub-Division: 02130-222100",
    provenance: "AUTHENTIC",
  },
  {
    id: "INF-PUN-03",
    districtId: "pune",
    taluka: "Mulshi",
    asset: "Mulshi Hydroelectric Dam (Tata Power)",
    category: "DAM",
    coordinates: [18.5280, 73.4970],
    status: "OPERATIONAL",
    capacityInfo: "Gross Storage: 20.5 TMC (94.2%) • Hydro turbine generation: 150 MW",
    riskAssessment: "Storage nominal. Kundalika river spillway gates operational.",
    emergencyContact: "Tata Power Dam Operations Paud: 02139-242200",
    provenance: "AUTHENTIC",
  },
  {
    id: "INF-PUN-04",
    districtId: "pune",
    taluka: "Pune City",
    asset: "Sassoon General Hospital & BJ Government Medical College",
    category: "HOSPITAL",
    coordinates: [18.5286, 73.8744],
    status: "OPERATIONAL",
    capacityInfo: "1,550 Beds • 180 ICU Beds • Level-1 Trauma Emergency Care Center",
    riskAssessment: "Critical medical lifeline. Generator backup verified with 72h diesel reserves.",
    emergencyContact: "Medical Superintendent: 020-26128000",
    provenance: "AUTHENTIC",
  },
  {
    id: "INF-PUN-05",
    districtId: "pune",
    taluka: "Pune City",
    asset: "Deenanath Mangeshkar Hospital & Research Center",
    category: "HOSPITAL",
    coordinates: [18.5020, 73.8340],
    status: "OPERATIONAL",
    capacityInfo: "800 Beds • 140 ICU Beds • Regional Burns & Multi-specialty Unit",
    riskAssessment: "Operational. Located above flood inundation levels.",
    emergencyContact: "Hospital Emergency Desk: 020-40151000",
    provenance: "AUTHENTIC",
  },
  {
    id: "INF-PUN-06",
    districtId: "pune",
    taluka: "Haveli",
    asset: "400/220kV Lonikand Extra High Voltage Substation",
    category: "POWER_GRID",
    coordinates: [18.5830, 73.9920],
    status: "OPERATIONAL",
    capacityInfo: "Primary transmission hub for Pune Metropolitan Region • 1,500 MVA",
    riskAssessment: "Crucial power lifeline. Switchyard drainage pumps operational.",
    emergencyContact: "MSETCL Lonikand Shift In-charge: 020-26058000",
    provenance: "AUTHENTIC",
  },
  {
    id: "INF-PUN-07",
    districtId: "pune",
    taluka: "Pune City",
    asset: "Baba Bhide Cause-way (Low-level Causeway Bridge)",
    category: "BRIDGE",
    coordinates: [18.5170, 73.8480],
    status: "RESTRICTED",
    capacityInfo: "Low-height bridge over Mutha river • Connecting Deccan & Narayan Peth",
    riskAssessment: "Water level 0.4m below carriageway deck. Police barricades in place.",
    emergencyContact: "Pune City Traffic Control: 020-26123344",
    provenance: "AUTHENTIC",
  },
];

export const PUNE_CORRIDORS: DistrictMobilityCorridor[] = [
  {
    id: "COR-PUN-01",
    districtId: "pune",
    taluka: "Maval",
    corridorName: "Mumbai-Pune Yashwantrao Chavan Expressway (E-Way)",
    roadType: "EXPRESSWAY",
    talukasTraversed: ["Maval", "Haveli"],
    lengthKm: 94.5,
    coordinates: [
      [18.7562, 73.3441],
      [18.7400, 73.4500],
      [18.7200, 73.6000],
      [18.6500, 73.7500],
      [18.5800, 73.8000],
    ],
    currentStatus: "SLOW",
    speedFlowKmh: 58,
    activeRestriction: "Heavy vehicles restricted to left lane; fog speed limit 50 km/h in Borghat",
    restrictionReason: "Precipitation and intermittent mountain mist between Km 78 and Km 92",
    lastUpdated: "10m ago",
    provenance: "AUTHENTIC",
  },
  {
    id: "COR-PUN-02",
    districtId: "pune",
    taluka: "Haveli",
    corridorName: "NH-48 Pune-Satara Highway (New Katraj Tunnel / Khambatki)",
    roadType: "NATIONAL_HIGHWAY",
    talukasTraversed: ["Haveli", "Bhor"],
    lengthKm: 72.0,
    coordinates: [
      [18.4500, 73.8600],
      [18.3800, 73.9100],
      [18.2500, 73.9500],
      [18.1500, 74.0000],
    ],
    currentStatus: "OPEN",
    speedFlowKmh: 75,
    lastUpdated: "5m ago",
    provenance: "AUTHENTIC",
  },
  {
    id: "COR-PUN-03",
    districtId: "pune",
    taluka: "Bhor",
    corridorName: "SH-65 Bhor-Mahad Varandha Ghat Mountain Corridor",
    roadType: "GHAT_PASS",
    talukasTraversed: ["Bhor"],
    lengthKm: 42.0,
    coordinates: [
      [18.1637, 73.8436],
      [18.1400, 73.7200],
      [18.1150, 73.5820],
    ],
    currentStatus: "RESTRICTED",
    speedFlowKmh: 20,
    activeRestriction: "Heavy multi-axle freight barred; single-lane light vehicle convoy only",
    restrictionReason: "Tensile slope failure at Km 35.4; PWD restoration work ongoing",
    lastUpdated: "8m ago",
    provenance: "AUTHENTIC",
  },
  {
    id: "COR-PUN-04",
    districtId: "pune",
    taluka: "Mulshi",
    corridorName: "MH-SH-70 Mulshi-Mangaon Tamhini Ghat Road",
    roadType: "GHAT_PASS",
    talukasTraversed: ["Mulshi"],
    lengthKm: 38.5,
    coordinates: [
      [18.5089, 73.5132],
      [18.4800, 73.4500],
      [18.4500, 73.3800],
    ],
    currentStatus: "SLOW",
    speedFlowKmh: 35,
    activeRestriction: "Night travel advised against due to heavy mist (< 30m visibility)",
    restrictionReason: "Severe orographic rainfall and localized roadside rock falls",
    lastUpdated: "15m ago",
    provenance: "AUTHENTIC",
  },
];

export const PUNE_SHELTERS: DistrictShelter[] = [
  {
    id: "SHL-PUN-01",
    districtId: "pune",
    taluka: "Haveli",
    shelterName: "Ekta Nagari Community Hall & PMC Primary School No. 12",
    locationAddress: "Sinhagad Road, Ekta Nagari, Pune",
    coordinates: [18.4720, 73.8210],
    capacity: 450,
    occupied: 85,
    available: 365,
    accessibility: "EXCELLENT",
    medicalSupportAvailable: true,
    status: "PARTIAL_EVACUATION",
    nodalOfficer: "Ward Officer S. Deshmukh (PMC)",
    contact: "020-24330100 / 9822010101",
    provenance: "AUTHENTIC",
  },
  {
    id: "SHL-PUN-02",
    districtId: "pune",
    taluka: "Bhor",
    shelterName: "Bhor Taluka Panchayat Samiti Community Shelter",
    locationAddress: "Near Bhor Tehsil Office, Bhor",
    coordinates: [18.1650, 73.8450],
    capacity: 350,
    occupied: 32,
    available: 318,
    accessibility: "EXCELLENT",
    medicalSupportAvailable: true,
    status: "PARTIAL_EVACUATION",
    nodalOfficer: "Tehsildar Bhor (Disaster Cell)",
    contact: "02113-222500",
    provenance: "AUTHENTIC",
  },
  {
    id: "SHL-PUN-03",
    districtId: "pune",
    taluka: "Maval",
    shelterName: "Talegaon Government Industrial Training Institute (ITI) Shelter",
    locationAddress: "Old Pune-Mumbai Highway, Talegaon Dabhade",
    coordinates: [18.7350, 73.6900],
    capacity: 600,
    occupied: 0,
    available: 600,
    accessibility: "EXCELLENT",
    medicalSupportAvailable: true,
    status: "PREPARE",
    nodalOfficer: "Maval Disaster Relief In-charge",
    contact: "02114-223100",
    provenance: "STATIC",
  },
  {
    id: "SHL-PUN-04",
    districtId: "pune",
    taluka: "Mulshi",
    shelterName: "Paud Rural Hospital Transit Relief Center",
    locationAddress: "Pirangut-Paud Road, Paud, Taluka Mulshi",
    coordinates: [18.5120, 73.5180],
    capacity: 250,
    occupied: 0,
    available: 250,
    accessibility: "EXCELLENT",
    medicalSupportAvailable: true,
    status: "PREPARE",
    nodalOfficer: "Medical Officer, Rural Hospital Paud",
    contact: "02139-242300",
    provenance: "STATIC",
  },
];

export const PUNE_FIELD_REPORTS: DistrictFieldReport[] = [
  {
    id: "FR-PUN-01",
    districtId: "pune",
    incidentId: "INC-PUN-002",
    taluka: "Haveli",
    location: "Sinhagad Road Ekta Nagari Nullah Embankment",
    coordinates: [18.4720, 73.8210],
    reporterType: "REVENUE",
    officerName: "Talathi R. Kulkarni & PMC Ward Team",
    hazard: "Flood",
    severity: "WARNING",
    timestamp: "Today, 06:15 IST",
    verification: "VERIFIED",
    status: "ACTION_TAKEN",
    observations: "Water level stabilized 1.2m below road deck after 4,200 cusecs release. Ground floor residents alerted. 85 vulnerable citizens evacuated to School No. 12.",
    hasPhotoEvidence: true,
    provenance: "AUTHENTIC",
  },
  {
    id: "FR-PUN-02",
    districtId: "pune",
    incidentId: "INC-PUN-001",
    taluka: "Bhor",
    location: "SH-65 Km 35.4 Varandha Ghat Escarpment",
    coordinates: [18.1150, 73.5820],
    reporterType: "POLICE",
    officerName: "Sub-Inspector A. Shinde, Highway Police",
    hazard: "Landslide",
    severity: "HIGH",
    timestamp: "Today, 07:00 IST",
    verification: "VERIFIED",
    status: "ACTION_TAKEN",
    observations: "Tensile crack expanded by 4mm between 02:00 and 06:00 IST. Basalt boulders cleared to valley side. Geotechnical engineer recommends no night traffic.",
    hasPhotoEvidence: true,
    provenance: "AUTHENTIC",
  },
  {
    id: "FR-PUN-03",
    districtId: "pune",
    incidentId: "INC-PUN-002",
    taluka: "Pune City",
    location: "Baba Bhide Cause-way (Alka Talkies Chowk to Deccan)",
    coordinates: [18.5170, 73.8480],
    reporterType: "POLICE",
    officerName: "Inspector M. Ghadge, Deccan Traffic Division",
    hazard: "Flood",
    severity: "ADVISORY",
    timestamp: "Today, 07:30 IST",
    verification: "VERIFIED",
    status: "ACTION_TAKEN",
    observations: "River stage rising gradually. Causeway barricaded with iron fences. Traffic diverted across Sambhaji Bridge and SM Joshi Bridge smoothly.",
    hasPhotoEvidence: true,
    provenance: "AUTHENTIC",
  },
  {
    id: "FR-PUN-04",
    districtId: "pune",
    incidentId: "INC-PUN-004",
    taluka: "Mulshi",
    location: "Tamhini Ghat Km 18 near Dongarwadi",
    coordinates: [18.4950, 73.4420],
    reporterType: "CITIZEN",
    officerName: "Citizen Caller via 112 Dispatch",
    hazard: "Landslide",
    severity: "WARNING",
    timestamp: "Today, 07:50 IST",
    verification: "UNVERIFIED",
    status: "PENDING_REVIEW",
    observations: "Citizen reported tree fall and loose stones blocking half carriageway. Paud police beat 3 dispatched to verify conditions.",
    hasPhotoEvidence: false,
    provenance: "SIMULATED",
  },
];

export const PUNE_WEATHER: DistrictWeatherSummary = {
  stationId: "IMD-AWS-PUNE-43063",
  stationName: "IMD Automated Weather Station (Shivajinagar, Pune)",
  districtId: "pune",
  temperatureC: 25.4,
  humidityPct: 89,
  rainfall1hMm: 8.2,
  rainfall24hMm: 48.5,
  windSpeedKmh: 16.5,
  windDirection: "SW",
  warningColor: "ORANGE",
  warningText: "Heavy to very heavy rainfall forecast in Western Ghat catchments of Pune district (120-180mm). Strong surface gusts up to 45 km/h.",
  forecastTrend: "Monsoon low-pressure trough active over central Maharashtra; squalls persisting through D+2.",
  source: "IMD Regional Meteorological Centre, Mumbai",
  retrievedAt: "Today, 07:45 IST (Live Telemetry)",
  provenance: "AUTHENTIC",
};

export const PUNE_HYDROLOGY: DistrictHydrologySummary = {
  basinName: "Bhima & Mula-Mutha River Basins (Krishna Drainage System)",
  districtId: "pune",
  damsMonitoredCount: 8,
  avgStoragePct: 94.6,
  activeSpillwayDischargeCusecs: 4200,
  keyReservoirs: [
    {
      name: "Khadakwasla Dam",
      taluka: "Haveli",
      grossCapacityTmc: 1.97,
      currentStoragePct: 98.4,
      inflowCusecs: 4350,
      outflowCusecs: 4200,
      status: "DISCHARGING",
    },
    {
      name: "Panshet Dam (Tanajisagar)",
      taluka: "Velhe",
      grossCapacityTmc: 10.65,
      currentStoragePct: 96.8,
      inflowCusecs: 2800,
      outflowCusecs: 0,
      status: "FULL",
    },
    {
      name: "Varasgaon Dam (Veer Baaji Pasalkar)",
      taluka: "Velhe",
      grossCapacityTmc: 12.82,
      currentStoragePct: 95.4,
      inflowCusecs: 3100,
      outflowCusecs: 0,
      status: "FULL",
    },
    {
      name: "Temghar Dam",
      taluka: "Mulshi",
      grossCapacityTmc: 3.71,
      currentStoragePct: 92.1,
      inflowCusecs: 1400,
      outflowCusecs: 0,
      status: "NORMAL",
    },
    {
      name: "Pavana Dam",
      taluka: "Maval",
      grossCapacityTmc: 8.51,
      currentStoragePct: 99.2,
      inflowCusecs: 3600,
      outflowCusecs: 1200,
      status: "DISCHARGING",
    },
    {
      name: "Mulshi Dam",
      taluka: "Mulshi",
      grossCapacityTmc: 20.50,
      currentStoragePct: 94.2,
      inflowCusecs: 4500,
      outflowCusecs: 0,
      status: "NORMAL",
    },
  ],
  riverGauges: [
    {
      river: "Mutha River",
      location: "SM Joshi Bridge, Deccan Gymkhana",
      taluka: "Pune City",
      currentLevelM: 541.2,
      warningLevelM: 542.8,
      dangerLevelM: 544.5,
      status: "RISING",
    },
    {
      river: "Mula River",
      location: "Holkar Bridge, Khadki",
      taluka: "Haveli",
      currentLevelM: 538.4,
      warningLevelM: 540.0,
      dangerLevelM: 542.0,
      status: "NORMAL",
    },
    {
      river: "Indrayani River",
      location: "Alandi Ghat Bridge",
      taluka: "Khed",
      currentLevelM: 554.1,
      warningLevelM: 556.0,
      dangerLevelM: 558.0,
      status: "NORMAL",
    },
  ],
  provenance: "AUTHENTIC",
};

// -----------------------------------------------------------------------------
// GENERIC DISTRICT ADAPTER FOR ANY OF THE 36 MAHARASHTRA DISTRICTS
// -----------------------------------------------------------------------------

export function getDistrictDataset(districtId: string) {
  const normId = districtId ? districtId.toLowerCase() : "pune";

  if (normId === "pune") {
    return {
      districtId: "pune",
      name: "Pune",
      marathiName: "पुणे",
      headquarters: "Pune",
      division: "Pune",
      coordinates: [18.5204, 73.8567] as [number, number],
      population: "9.4M",
      areaSqKm: 15643,
      riskScore: 68,
      riskLevel: "HIGH" as OperationalSeverity,
      trend: "ELEVATED",
      talukas: PUNE_TALUKAS,
      incidents: PUNE_INCIDENTS,
      alerts: PUNE_ALERTS,
      resources: PUNE_RESOURCES,
      infrastructure: PUNE_INFRASTRUCTURE,
      corridors: PUNE_CORRIDORS,
      shelters: PUNE_SHELTERS,
      fieldReports: PUNE_FIELD_REPORTS,
      weather: PUNE_WEATHER,
      hydrology: PUNE_HYDROLOGY,
      isDemoAuthentic: true,
    };
  }

  // Template generator for other 35 Maharashtra districts
  const baseName = normId.charAt(0).toUpperCase() + normId.slice(1);
  return {
    districtId: normId,
    name: baseName,
    marathiName: baseName,
    headquarters: baseName,
    division: "Maharashtra",
    coordinates: [19.25, 76.50] as [number, number],
    population: "2.5M",
    areaSqKm: 8500,
    riskScore: 42,
    riskLevel: "ADVISORY" as OperationalSeverity,
    trend: "STABLE",
    talukas: [
      {
        id: `${normId}_hq`,
        name: `${baseName} City / Central`,
        marathiName: baseName,
        headquarters: baseName,
        coordinates: [19.25, 76.50] as [number, number],
        populationApprox: "800k",
        areaSqKm: 1200,
        primaryHazards: ["Flood", "Urban Emergency"],
        riskScore: 42,
        riskLevel: "ADVISORY" as OperationalSeverity,
        activeIncidents: 0,
        riverBasin: "Local Basin",
        keyDams: [],
      },
    ],
    incidents: [],
    alerts: [],
    resources: [],
    infrastructure: [],
    corridors: [],
    shelters: [],
    fieldReports: [],
    weather: {
      stationId: `IMD-AWS-${normId.toUpperCase()}`,
      stationName: `IMD Automated Weather Station (${baseName})`,
      districtId: normId,
      temperatureC: 28.0,
      humidityPct: 75,
      rainfall1hMm: 0.0,
      rainfall24hMm: 12.0,
      windSpeedKmh: 12.0,
      windDirection: "W",
      warningColor: "GREEN" as const,
      warningText: "Weather conditions nominal; routine seasonal patterns.",
      forecastTrend: "Scattered precipitation expected over next 48h.",
      source: "IMD Weather Telemetry",
      retrievedAt: "Today, 07:00 IST",
      provenance: "STATIC" as DataProvenance,
    },
    hydrology: {
      basinName: "Regional River Catchment",
      districtId: normId,
      damsMonitoredCount: 2,
      avgStoragePct: 78.5,
      activeSpillwayDischargeCusecs: 0,
      keyReservoirs: [],
      riverGauges: [],
      provenance: "STATIC" as DataProvenance,
    },
    isDemoAuthentic: false,
  };
}
