"""
SIH26001 - Maharashtra Disaster Operations & Emergency Logistics Service
Serves:
- Response Forces (NDRF, SDRF, Fire Directorate, Indian Coast Guard, QRT)
- Critical Infrastructure (Dams, Power Grids, Level-1 Trauma Hospitals, Major Bridges)
- Transport & Ghat Corridors (Expressways, Konkan Railway, Bhor & Kasara Ghats)
- Crowd & Pilgrimage Corridor Intelligence (Pandharpur, Shirdi, Trimbakeshwar)
- State Executive Situation Briefing
"""

from typing import List, Dict, Any
from datetime import datetime, timezone


RESPONSE_FORCES_DATA = [
    {
        "id": "ndrf-5-bn",
        "name": "5th Battalion NDRF (Western India HQ)",
        "agency": "NDRF",
        "station": "Sudumbare, Talegaon (Pune)",
        "coordinates": [18.7350, 73.6820],
        "totalPersonnel": 1150,
        "activeDeployments": 4,
        "readinessState": "DEPLOYED",
        "specialization": ["Collapsed Structure Search & Rescue (CSSR)", "Flood & Swiftwater Rescue", "CBRN Defense"],
        "assignedDistricts": ["Pune", "Raigad", "Satara", "Kolhapur", "Mumbai Suburban"],
        "equipmentHighlights": "42 Inflatable Boats, 8 Victim Locating Cameras, 12 Hydraulic Spreader Cutters",
        "contactOfficer": "Commandant S. B. Singh",
        "contactPhone": "+91-2114-247000",
    },
    {
        "id": "sdrf-bn-1",
        "name": "Maharashtra State Disaster Response Force (SDRF) Bn 1",
        "agency": "SDRF",
        "station": "SRPF Group V Campus, Daund (Pune)",
        "coordinates": [18.4682, 74.5821],
        "totalPersonnel": 428,
        "activeDeployments": 3,
        "readinessState": "DEPLOYED",
        "specialization": ["Riverine Flood Evacuation", "Ghat Landslide Clearing", "Deep Trench Extraction"],
        "assignedDistricts": ["Sangli", "Kolhapur", "Satara", "Solapur"],
        "equipmentHighlights": "28 OBM Gemini Boats, 16 Chainsaws, 4 Satellite Comms Terminals",
        "contactOfficer": "Dy. Commandant R. V. Gaikwad",
        "contactPhone": "+91-2117-262100",
    },
    {
        "id": "sdrf-bn-2",
        "name": "Maharashtra SDRF Battalion 2 (Vidarbha / Marathwada)",
        "agency": "SDRF",
        "station": "SRPF Campus, Hingna Road (Nagpur)",
        "coordinates": [21.1012, 78.9950],
        "totalPersonnel": 412,
        "activeDeployments": 2,
        "readinessState": "MOBILIZING",
        "specialization": ["River Basin Flood Rescue", "Forest / Remote Terrain SAR", "Industrial HAZMAT"],
        "assignedDistricts": ["Nagpur", "Gadchiroli", "Bhandara", "Chandrapur", "Nanded"],
        "equipmentHighlights": "24 Boats, 6 De-watering Pump Sets, Night Vision Drones",
        "contactOfficer": "Asst. Commandant P. N. Meshram",
        "contactPhone": "+91-712-2234100",
    },
    {
        "id": "icg-rhq-west",
        "name": "Indian Coast Guard Regional HQ (West)",
        "agency": "Coast Guard",
        "station": "Worli Sea Face, Mumbai",
        "coordinates": [19.0125, 72.8150],
        "totalPersonnel": 850,
        "activeDeployments": 2,
        "readinessState": "MONITORING",
        "specialization": ["Maritime Search & Rescue", "Offshore Cyclone Patrol", "Coastal Inundation Relief"],
        "assignedDistricts": ["Mumbai City", "Mumbai Suburban", "Thane", "Palghar", "Raigad", "Ratnagiri", "Sindhudurg"],
        "equipmentHighlights": "3 Offshore Patrol Vessels, 6 Fast Interceptor Craft, 2 Chetak SAR Helicopters",
        "contactOfficer": "Ops Officer (MRCC Mumbai)",
        "contactPhone": "+91-22-24388065",
    },
]

INFRASTRUCTURE_DATA = [
    {
        "id": "dam-koyna",
        "name": "Koyna Hydroelectric Dam",
        "category": "DAM",
        "district": "Satara",
        "coordinates": [17.4005, 73.7483],
        "status": "OPERATIONAL",
        "vulnerabilityTier": "CRITICAL",
        "capacityMetric": "105.25 TMC gross capacity (82% current storage)",
        "operatorAgency": "Water Resources Dept / Mahagenco",
        "contactPerson": "Chief Engineer (Koyna Project)",
        "backupPowerAvailable": True,
        "structuralHealthScore": 94,
    },
    {
        "id": "hosp-kem-mumbai",
        "name": "King Edward Memorial (KEM) Hospital & Medical College",
        "category": "HOSPITAL",
        "district": "Mumbai City",
        "coordinates": [18.9934, 72.8423],
        "status": "OPERATIONAL",
        "vulnerabilityTier": "CRITICAL",
        "capacityMetric": "1,800 Bed Multi-Speciality • 120 ICU Beds • Level-1 Trauma",
        "operatorAgency": "Municipal Corporation of Greater Mumbai (MCGM)",
        "contactPerson": "Dean & Medical Superintendent",
        "backupPowerAvailable": True,
        "structuralHealthScore": 91,
    },
    {
        "id": "bridge-bhor-viaduct",
        "name": "Bhor Ghat Viaduct & Expressway Complex",
        "category": "BRIDGE",
        "district": "Raigad",
        "coordinates": [18.7612, 73.3512],
        "status": "CONSTRAINED",
        "vulnerabilityTier": "VERY_HIGH",
        "capacityMetric": "6-lane access handling 65,000 PCU/day",
        "operatorAgency": "MSRDC (Maharashtra State Road Dev Corp)",
        "contactPerson": "Superintending Engineer (Expressway)",
        "backupPowerAvailable": True,
        "structuralHealthScore": 79,
    },
]

CORRIDORS_DATA = [
    {
        "id": "corridor-mumbai-pune-exp",
        "name": "Yashwantrao Chavan Mumbai-Pune Expressway",
        "routeType": "EXPRESSWAY",
        "lengthKm": 94.5,
        "connects": "Kalamboli (Navi Mumbai) to Kiwale (Pune)",
        "status": "PARTIALLY_BLOCKED",
        "averageSpeedKmph": 35,
        "activeRestriction": "Landslide clearance active near Adoshi tunnel. Pune-bound traffic throttled.",
        "coordinates": [
            [19.0125, 73.1025],
            [18.8950, 73.2150],
            [18.7562, 73.3441],
            [18.7420, 73.4120],
            [18.6650, 73.7250],
        ],
    },
    {
        "id": "corridor-samruddhi-mahamarg",
        "name": "Hindu Hrudaysamrat Balasaheb Thackeray Maharashtra Samruddhi Mahamarg",
        "routeType": "EXPRESSWAY",
        "lengthKm": 701,
        "connects": "Nagpur to Mumbai (Igatpuri-Bhiwandi phase)",
        "status": "NORMAL",
        "averageSpeedKmph": 110,
        "activeRestriction": None,
        "coordinates": [
            [21.1458, 79.0882],
            [20.7453, 78.6022],
            [20.5293, 76.1837],
            [19.8347, 75.8816],
            [19.8762, 75.3433],
            [19.6967, 73.5500],
        ],
    },
    {
        "id": "corridor-mumbai-goa-nh66",
        "name": "Mumbai-Goa Highway (NH-66 / Kashedi Ghat)",
        "routeType": "GHAT_CORRIDOR",
        "lengthKm": 475,
        "connects": "Panvel to Sindhudurg / Goa border",
        "status": "CONSTRAINED",
        "averageSpeedKmph": 42,
        "activeRestriction": "Kashedi Ghat heavy rain precaution. Speed limit reduced to 30 km/h.",
        "coordinates": [
            [18.9902, 73.1180],
            [18.4350, 73.1180],
            [18.2350, 73.4450],
            [17.5500, 73.5200],
            [16.9902, 73.3120],
            [16.1264, 73.6990],
        ],
    },
]

CROWD_DATA = [
    {
        "id": "crowd-pandharpur-wari",
        "event_name": "Ashadhi Ekadashi Pandharpur Wari Pilgrimage Route",
        "district": "Solapur",
        "estimated_crowd": 1200000,
        "risk_tier": "HIGH",
        "crowd_density_sqm": 3.8,
        "medical_posts_active": 45,
        "status": "HIGH_WATCH",
        "notes": "Pilgrim surge along Alandi-Pandharpur and Dehu-Pandharpur corridors. Water & ORS stations active.",
    },
    {
        "id": "crowd-shirdi-sansthan",
        "event_name": "Shirdi Sai Baba Temple Corridor",
        "district": "Ahmednagar",
        "estimated_crowd": 85000,
        "risk_tier": "MODERATE",
        "crowd_density_sqm": 2.1,
        "medical_posts_active": 12,
        "status": "NORMAL",
        "notes": "Steady inflow from Samruddhi Mahamarg and Shirdi Airport corridor.",
    },
    {
        "id": "crowd-trimbak-nashik",
        "event_name": "Trimbakeshwar Temple & Kushavarta Kund",
        "district": "Nashik",
        "estimated_crowd": 45000,
        "risk_tier": "MODERATE",
        "crowd_density_sqm": 2.4,
        "medical_posts_active": 8,
        "status": "NORMAL",
        "notes": "Bathing ghat access monitored by police QRT.",
    },
]


class OperationsService:
    """Operations data service."""

    @staticmethod
    def get_resources() -> List[Dict[str, Any]]:
        return RESPONSE_FORCES_DATA

    @staticmethod
    def get_infrastructure() -> List[Dict[str, Any]]:
        return INFRASTRUCTURE_DATA

    @staticmethod
    def get_corridors() -> List[Dict[str, Any]]:
        return CORRIDORS_DATA

    @staticmethod
    def get_crowd_intelligence() -> List[Dict[str, Any]]:
        return CROWD_DATA

    @staticmethod
    def get_situation_brief() -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        return {
            "timestamp": now.isoformat(),
            "overallStatePosture": "HEIGHTENED_WATCH",
            "activeDistrictsUnderWatch": 7,
            "primaryHazardFocus": "Western Ghats Orographic Rainfall & Coastal High Tide Influx",
            "evacuationsOrdered": 1420,
            "sdrfNdrfTeamsDeployed": 9,
            "expresswayStatus": "Bhor Ghat Lane 3 Clearance Underway",
            "reservoirSafety": "All major dam spillways governed within rule curve margins",
        }
