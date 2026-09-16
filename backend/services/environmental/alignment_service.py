"""
SIH26001 - Environmental Data Foundation: Spatial & Temporal Alignment Service
Aligns multi-scale observations (0.1° GSMaP rain, 40 km SMAP SWI, 30 m CartoDEM)
into a unified, normalized feature schema with complete provenance and without artificial upsampling.
"""

from typing import Dict, Any, Optional, List
from datetime import datetime, timezone
import json

from .rain_engine import RainFeatureEngine
from .soil_engine import SoilFeatureEngine
from .terrain_engine import TerrainFeatureEngine
from .provenance import ProvenanceStatus


class EnvironmentalAlignmentService:
    """
    Coordinates spatial and temporal alignment of disparate environmental observation layers.
    Maintains pilot site coordinates and documents sampling mechanics.
    """

    # Exact Pilot Site Registry
    PILOT_SITES = {
        "guwahati": {
            "name": "Guwahati",
            "state": "Assam",
            "district": "Kamrup Metropolitan",
            "latitude": 26.1445,
            "longitude": 91.7362,
            "dem_tile": "N26E091",
            "tile_origin": (26.0, 91.0),
            "imd_district_code": "298",
        },
        "shillong": {
            "name": "Shillong",
            "state": "Meghalaya",
            "district": "East Khasi Hills",
            "latitude": 25.5788,
            "longitude": 91.8933,
            "dem_tile": "N25E091",
            "tile_origin": (25.0, 91.0),
            "imd_district_code": "279",
        },
        "tawang": {
            "name": "Tawang",
            "state": "Arunachal Pradesh",
            "district": "Tawang",
            "latitude": 27.5861,
            "longitude": 91.8694,
            "dem_tile": "N27E091",
            "tile_origin": (27.0, 91.0),
            "imd_district_code": "237",
        },
    }

    def __init__(self):
        self.rain_engine = RainFeatureEngine()
        self.soil_engine = SoilFeatureEngine()
        self.terrain_engine = TerrainFeatureEngine()

    def get_pilot_site(self, site_key: str) -> Dict[str, Any]:
        key = site_key.lower().strip()
        if key not in self.PILOT_SITES:
            raise KeyError(f"Unknown pilot location '{site_key}'. Registered: {list(self.PILOT_SITES.keys())}")
        return self.PILOT_SITES[key]

    def assemble_normalized_feature(
        self,
        site_key: str,
        target_timestamp: datetime,
        hourly_rain_history: List[Dict[str, Any]],
        terrain_metrics: Dict[str, Any],
        swi_geotiff_path: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Assembles a normalized environmental feature record adhering strictly to the common schema.
        Preserves original resolutions and enforces provenance rules.
        """
        site = self.get_pilot_site(site_key)
        lat = site["latitude"]
        lon = site["longitude"]

        # 1. Rain Features (Hourly GSMaP)
        rain_feats = self.rain_engine.compute_features(target_timestamp, hourly_rain_history)

        # 2. Soil Wetness Features (MOSDAC SWI with 5N-24N, 68E-90E extent check)
        soil_feats = self.soil_engine.extract_feature(lat, lon, target_timestamp, swi_geotiff_path)

        # 3. Terrain Features (CartoDEM 30m)
        self.terrain_engine.validate_terrain_metrics(
            terrain_metrics["elevation_m"],
            terrain_metrics["slope_deg"],
            terrain_metrics["aspect_deg"],
            terrain_metrics["curvature"]
        )

        # 4. Construct Provenance Block
        provenance = {
            "rainfall": {
                "source": "local_benchmark_generator",
                "product": "GSMaP_ISRO Rain",
                "version": "1.0_beta",
                "status": ProvenanceStatus.SIMULATED.value,
                "reason": "Generated benchmark rainfall values; not directly acquired from MOSDAC.",
                "spatial_resolution": "0.1° × 0.1° (~10 km grid)",
                "spatial_alignment": f"Nearest grid cell covering ({lat:.4f}°N, {lon:.4f}°E)",
                "temporal_resolution": "hourly",
                "temporal_alignment": f"Exact matching hour {rain_feats['timestamp']}",
                "crs": "EPSG:4326 (WGS84)",
                "missing_data_indicator": rain_feats["missing_data_indicator"],
            },
            "soil_wetness": {
                "source": "MOSDAC",
                "product": "SMAP Soil Wetness Index",
                "version": "1.0_beta",
                "status": soil_feats["soil_status"],  # UNAVAILABLE for NER sites
                "spatial_resolution": "40 km / 0.125° resampled",
                "spatial_alignment": "40 km regional cell (Excluded by official 05N-24N, 68E-90E bounding box)",
                "temporal_resolution": "3-day composite",
                "temporal_alignment": "Latest valid 3-day composite",
                "crs": "EPSG:4326 (WGS84)",
                "reason": soil_feats["reason"],
                "data_age_hours": soil_feats["data_age_hours"],
            },
            "terrain": {
                "source": "local_benchmark_generator",
                "product": "CartoDEM 1 Arc-Second",
                "version": "3 R1",
                "status": ProvenanceStatus.SIMULATED.value,
                "reason": "Generated benchmark terrain grid; not directly acquired from Bhuvan/NRSC.",
                "spatial_resolution": "1 arc-second (~30 m)",
                "spatial_alignment": f"Horn 3x3 local finite difference from tile {site['dem_tile']}",
                "temporal_resolution": "static",
                "temporal_alignment": "Static geomorphometric baseline",
                "crs": "EPSG:4326 (WGS84)",
                "vertical_accuracy_m": 8.0,
            },
            "alignment_timestamp": datetime.now(timezone.utc).isoformat(),
        }

        # Unified Normalized Feature Schema
        return {
            "timestamp": rain_feats["timestamp"],
            "location_name": site_key.lower(),
            "site_name": site["name"],
            "state": site["state"],
            "district": site["district"],
            "latitude": lat,
            "longitude": lon,
            "rainfall_mm_hr": rain_feats["rainfall_mm_hr"],
            "rainfall_3h_mm": rain_feats["rainfall_3h_mm"],
            "rainfall_6h_mm": rain_feats["rainfall_6h_mm"],
            "rainfall_24h_mm": rain_feats["rainfall_24h_mm"],
            "rainfall_72h_mm": rain_feats["rainfall_72h_mm"],
            "intensity_trend": rain_feats["intensity_trend"],
            "missing_data_indicator": rain_feats["missing_data_indicator"],
            "soil_wetness_index": soil_feats["soil_wetness_index"],
            "soil_status": soil_feats["soil_status"],
            "elevation_m": terrain_metrics["elevation_m"],
            "slope_deg": terrain_metrics["slope_deg"],
            "aspect_deg": terrain_metrics["aspect_deg"],
            "curvature": terrain_metrics["curvature"],
            "provenance": provenance,
        }
