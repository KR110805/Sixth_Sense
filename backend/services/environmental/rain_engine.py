"""
SIH26001 - Environmental Data Foundation: Rain Feature Engine
Processes MOSDAC GSMaP_ISRO hourly rainfall datasets, extracts localized cell values,
and computes rolling accumulations without inventing missing data.
"""

from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, timezone, timedelta
import numpy as np
import h5py
import os


class RainValidationError(ValueError):
    pass


class RainFeatureEngine:
    """
    MOSDAC GSMaP_ISRO Rain Feature Engine.
    Properties:
      - 0.1° × 0.1° lat/lon grid
      - Hourly temporal resolution
      - Units: mm/hr
    """

    MAX_POSSIBLE_HOURLY_RAIN_MM = 500.0  # Physical meteorological threshold

    def __init__(self, raw_dir: Optional[str] = None):
        self.raw_dir = raw_dir

    @staticmethod
    def sample_h5_grid(
        h5_filepath: str,
        target_lat: float,
        target_lon: float,
        dataset_name: str = "RainRate"
    ) -> Tuple[Optional[float], float, float]:
        """
        Samples the 0.1° GSMaP HDF5 grid at target coordinate.
        Returns: (sampled_rainfall_mm_hr, cell_center_lat, cell_center_lon)
        """
        if not os.path.exists(h5_filepath):
            raise FileNotFoundError(f"HDF5 file not found: {h5_filepath}")

        with h5py.File(h5_filepath, "r") as f:
            if dataset_name not in f:
                # Try common alternates in GSMaP products
                alternates = ["HourlyRain", "precipitation", "rain"]
                found = False
                for alt in alternates:
                    if alt in f:
                        dataset_name = alt
                        found = True
                        break
                if not found:
                    raise RainValidationError(
                        f"Dataset '{dataset_name}' not found in {h5_filepath}. Keys: {list(f.keys())}"
                    )

            data = f[dataset_name][:]
            # Check for coordinates in file
            if "Latitude" in f and "Longitude" in f:
                lats = f["Latitude"][:]
                lons = f["Longitude"][:]
            else:
                # Standard Indian Subcontinent GSMaP grid: Lat: 0 to 40 (0.1 step), Lon: 60 to 100 (0.1 step)
                lat_len, lon_len = data.shape[-2], data.shape[-1]
                lats = np.linspace(0.0, 40.0, lat_len)
                lons = np.linspace(60.0, 100.0, lon_len)

            lat_idx = int(np.argmin(np.abs(lats - target_lat)))
            lon_idx = int(np.argmin(np.abs(lons - target_lon)))

            val = float(data[lat_idx, lon_idx])
            if np.isnan(val) or val < 0.0:
                # A no-data/invalid cell is not a measured zero-rain observation.
                return None, float(lats[lat_idx]), float(lons[lon_idx])

            return val, float(lats[lat_idx]), float(lons[lon_idx])

    def validate_hourly_record(self, timestamp: datetime, rainfall_mm_hr: float) -> None:
        """Validates timestamp and value bounds."""
        if rainfall_mm_hr is None:
            raise RainValidationError("Hourly rainfall cannot be None.")
        if rainfall_mm_hr < 0.0:
            raise RainValidationError(f"Negative rainfall rate detected: {rainfall_mm_hr} mm/hr.")
        if rainfall_mm_hr > self.MAX_POSSIBLE_HOURLY_RAIN_MM:
            raise RainValidationError(
                f"Impossible rainfall rate detected: {rainfall_mm_hr} mm/hr exceeds {self.MAX_POSSIBLE_HOURLY_RAIN_MM} limit."
            )

    def compute_features(
        self,
        target_timestamp: datetime,
        hourly_history: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Given a target timestamp and a list of hourly records:
        [{'timestamp': datetime, 'rainfall_mm_hr': float}, ...]
        Strictly computes 1h, 3h, 6h, 24h, 72h accumulation.
        Does NOT invent missing hours.
        """
        # Sort and deduplicate by timestamp
        seen = set()
        clean_history = []
        for rec in sorted(hourly_history, key=lambda x: x["timestamp"]):
            ts = rec["timestamp"]
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
            if ts not in seen:
                seen.add(ts)
                self.validate_hourly_record(ts, rec["rainfall_mm_hr"])
                clean_history.append({"timestamp": ts, "rainfall_mm_hr": float(rec["rainfall_mm_hr"])})

        # Build lookup table by hour
        record_map = {r["timestamp"]: r["rainfall_mm_hr"] for r in clean_history}

        # Normalize target timestamp to top of hour
        target_ts = target_timestamp.replace(minute=0, second=0, microsecond=0)
        if target_ts.tzinfo is None:
            target_ts = target_ts.replace(tzinfo=timezone.utc)

        # 1-hour rate
        current_1h = record_map.get(target_ts)

        def get_accumulation(hours: int) -> Tuple[Optional[float], int]:
            """Returns (accumulated_mm, missing_hours_count)."""
            total = 0.0
            missing_count = 0
            for i in range(hours):
                t = target_ts - timedelta(hours=i)
                if t in record_map:
                    total += record_map[t]
                else:
                    missing_count += 1
            if missing_count == hours:
                return None, missing_count
            return round(total, 2), missing_count

        rain_3h, miss_3h = get_accumulation(3)
        rain_6h, miss_6h = get_accumulation(6)
        rain_24h, miss_24h = get_accumulation(24)
        rain_72h, miss_72h = get_accumulation(72)

        # Missing data indicator
        missing_data_indicator = any([miss_3h > 0, miss_6h > 0, miss_24h > 0, miss_72h > 0])

        # Rainfall Intensity Trend: compare current 3h accumulation against preceding 3h (t-3 to t-6)
        trend = "STEADY"
        if rain_3h is not None and rain_6h is not None:
            preceding_3h = round(rain_6h - rain_3h, 2)
            if rain_3h > preceding_3h + 2.0:
                trend = "ACCELERATING"
            elif rain_3h < preceding_3h - 2.0:
                trend = "DECELERATING"

        return {
            "timestamp": target_ts.isoformat(),
            "rainfall_mm_hr": current_1h,
            "rainfall_3h_mm": rain_3h,
            "rainfall_6h_mm": rain_6h,
            "rainfall_24h_mm": rain_24h,
            "rainfall_72h_mm": rain_72h,
            "intensity_trend": trend,
            "missing_data_indicator": missing_data_indicator,
            "missing_hours_72h_window": miss_72h,
            "source_product": "MOSDAC GSMaP_ISRO Rain (v1.0 beta)",
            "native_spatial_resolution": "0.1_degree (~10km)",
            "native_temporal_resolution": "hourly",
            "crs": "EPSG:4326"
        }
