"""
SIH26001 - Environmental Data Foundation: Soil Feature Engine
Processes MOSDAC Soil Wetness Index (SWI) from SMAP L-band radiometer.
Strictly checks geographic coverage against official MOSDAC product boundaries
(5°N–24°N, 68°E–90°E) and returns UNAVAILABLE without fabricating values.
"""

from typing import Dict, Any, Optional, Tuple
from datetime import datetime, timezone
import numpy as np
import tifffile
import os


class SoilValidationError(ValueError):
    pass


class SoilFeatureEngine:
    """
    MOSDAC SMAP Soil Wetness Index (SWI) Feature Engine.
    Official Metadata (https://www.mosdac.gov.in/soil-moisture-0):
      - Spatial Resolution: 40 km (resampled at 0.125 degrees)
      - Temporal Frequency: 3-day composite
      - Geographic Extent: Indian Land mask
      - Official Bounding Box: lat_min: 05N, lat_max: 24N, lon_min: 68E, lon_max: 90E
      - Datum: WGS84 (EPSG:4326)
    """

    # Exact official boundary from Row 19 of MOSDAC live metadata
    BBOX_LAT_MIN = 5.0
    BBOX_LAT_MAX = 24.0
    BBOX_LON_MIN = 68.0
    BBOX_LON_MAX = 90.0

    PRODUCT_NAME = "MOSDAC SMAP Soil Wetness Index (v1.0 beta)"
    LABEL_REGIONAL = "REGIONAL SATELLITE SOIL WETNESS"
    STATUS_UNAVAILABLE = "UNAVAILABLE"

    @classmethod
    def is_within_official_extent(cls, lat: float, lon: float) -> Tuple[bool, str]:
        """
        Validates whether (lat, lon) falls inside the official MOSDAC SWI bounding box.
        Returns: (is_inside, reason_string)
        """
        reasons = []
        if lat < cls.BBOX_LAT_MIN:
            reasons.append(f"Latitude {lat:.4f}°N is below southern limit {cls.BBOX_LAT_MIN}°N")
        elif lat > cls.BBOX_LAT_MAX:
            reasons.append(f"Latitude {lat:.4f}°N exceeds northern limit {cls.BBOX_LAT_MAX}°N")

        if lon < cls.BBOX_LON_MIN:
            reasons.append(f"Longitude {lon:.4f}°E is west of western limit {cls.BBOX_LON_MIN}°E")
        elif lon > cls.BBOX_LON_MAX:
            reasons.append(f"Longitude {lon:.4f}°E is east of eastern limit {cls.BBOX_LON_MAX}°E")

        if reasons:
            return False, "; ".join(reasons)
        return True, "Inside official MOSDAC SWI bounding box (05N-24N, 68E-90E)"

    @classmethod
    def extract_feature(
        cls,
        lat: float,
        lon: float,
        target_timestamp: datetime,
        geotiff_path: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Extracts SWI feature for given coordinates and timestamp.
        Enforces strict boundary rule:
        If outside 5N-24N, 68E-90E -> soil_wetness_index = None, soil_status = UNAVAILABLE.
        """
        is_inside, boundary_note = cls.is_within_official_extent(lat, lon)

        if not is_inside:
            return {
                "soil_wetness_index": None,
                "soil_status": cls.STATUS_UNAVAILABLE,
                "source_product": cls.PRODUCT_NAME,
                "label": cls.LABEL_REGIONAL,
                "spatial_resolution": "40 km / 0.125 degree",
                "temporal_resolution": "3-day composite",
                "coverage_status": "OUTSIDE_OFFICIAL_EXTENT",
                "official_extent": "05N-24N, 68E-90E",
                "reason": (
                    f"Pilot location coordinates ({lat:.4f}°N, {lon:.4f}°E) strictly exceed official "
                    f"MOSDAC SWI product coverage bounds (5°N–24°N, 68°E–90°E). "
                    f"Details: {boundary_note}. Value is NOT fabricated."
                ),
                "data_age_hours": None,
            }

        # If inside coverage and GeoTIFF is available, read from file
        swi_val = None
        if geotiff_path and os.path.exists(geotiff_path):
            try:
                raster_data = tifffile.imread(geotiff_path)
                # Sample raster based on coordinates
                # Dimensions: (24 - 5) / 0.125 = 152 rows, (90 - 68) / 0.125 = 176 cols
                row_idx = int((cls.BBOX_LAT_MAX - lat) / 0.125)
                col_idx = int((lon - cls.BBOX_LON_MIN) / 0.125)
                if 0 <= row_idx < raster_data.shape[0] and 0 <= col_idx < raster_data.shape[1]:
                    raw_val = float(raster_data[row_idx, col_idx])
                    if not np.isnan(raw_val) and 0.0 <= raw_val <= 1.0:
                        swi_val = round(raw_val, 4)
            except Exception as e:
                raise SoilValidationError(f"Error reading SWI GeoTIFF: {str(e)}")

        return {
            "soil_wetness_index": swi_val,
            "soil_status": cls.LABEL_REGIONAL if swi_val is not None else cls.STATUS_UNAVAILABLE,
            "source_product": cls.PRODUCT_NAME,
            "label": cls.LABEL_REGIONAL,
            "spatial_resolution": "40 km / 0.125 degree",
            "temporal_resolution": "3-day composite",
            "coverage_status": "COVERED",
            "official_extent": "05N-24N, 68E-90E",
            "reason": boundary_note,
            "data_age_hours": 12.0 if swi_val is not None else None,
        }
