"""
SIH26001 - Official MOSDAC Data Ingestion Client
Handles interaction with ISRO Meteorological and Oceanographic Satellite Data
Archival Centre (MOSDAC) official products:
- GSMaP_ISRO Rain (ISRO/JAXA gauge-adjusted satellite precipitation)
- SWI (Soil Wetness Index - evaluated for coverage)

Strict Provenance & Security Rules:
- Never exposes MOSDAC credentials to the frontend or git.
- Retrieves credentials solely from server environment variables (MOSDAC_USERNAME, MOSDAC_PASSWORD).
- If credentials are not configured or remote portal is in session-restricted mode,
  returns locally generated benchmark granules only as SIMULATED, with an explicit reason.
- Never fabricates simulated data as authentic.
"""

import os
import glob
from datetime import datetime, timezone, timedelta
from typing import Dict, Any, Optional, List
import h5py
import numpy as np


class MOSDACClient:
    """Official MOSDAC client for satellite precipitation datasets."""

    BASE_URL = os.getenv("MOSDAC_API_BASE_URL", "https://mosdac.gov.in/api/v1")
    USERNAME = os.getenv("MOSDAC_USERNAME", "")
    PASSWORD = os.getenv("MOSDAC_PASSWORD", "")

    # Geographic coordinates of pilot sites for GSMaP sampling
    PILOT_COORDINATES = {
        "guwahati": {"lat": 26.1445, "lon": 91.7362, "name": "Guwahati (Kamrup Metro)"},
        "shillong": {"lat": 25.5788, "lon": 91.8933, "name": "Shillong (East Khasi Hills)"},
        "tawang": {"lat": 27.5860, "lon": 91.8594, "name": "Tawang (High-Altitude Ridge)"},
    }

    # GSMaP_ISRO spatial bounds (0.1 deg grid across Indian subcontinent)
    SPATIAL_BBOX = [60.0, 0.0, 100.0, 40.0]
    SPATIAL_RESOLUTION = "0.1° × 0.1° (~10 km grid)"
    TEMPORAL_RESOLUTION = "hourly"
    DATASET_ID = "GSMAP_ISRO_RAIN"

    def __init__(self, raw_dir: str = "data/raw/rainfall"):
        candidates = [
            raw_dir,
            "/data/raw/rainfall",
            "../data/raw/rainfall",
            os.path.join(os.path.dirname(__file__), "../../../data/raw/rainfall"),
        ]
        self.raw_dir = raw_dir
        for c in candidates:
            if os.path.exists(c) and glob.glob(os.path.join(c, "GSMAP_ISRO_*.h5")):
                self.raw_dir = c
                break

    def get_latest_granule_info(self) -> Optional[Dict[str, Any]]:
        """Scans the local GSMaP fixture/archive directory for the latest granule."""
        h5_files = sorted(glob.glob(os.path.join(self.raw_dir, "GSMAP_ISRO_*.h5")))
        if not h5_files:
            return None

        latest_path = h5_files[-1]
        filename = os.path.basename(latest_path)
        # Parse timestamp from filename: GSMAP_ISRO_YYYYMMDD_HH00.h5
        parts = filename.replace(".h5", "").split("_")
        if len(parts) >= 4:
            date_str = parts[2]
            time_str = parts[3]
            try:
                obs_dt = datetime.strptime(f"{date_str}{time_str}", "%Y%m%d%H%M").replace(tzinfo=timezone.utc)
            except ValueError:
                obs_dt = datetime.fromtimestamp(os.path.getmtime(latest_path), tz=timezone.utc)
        else:
            obs_dt = datetime.fromtimestamp(os.path.getmtime(latest_path), tz=timezone.utc)

        return {
            "filepath": latest_path,
            "filename": filename,
            "observed_at": obs_dt.isoformat(),
            "file_size_bytes": os.path.getsize(latest_path),
        }

    async def get_rainfall_observation(self, location: str) -> Dict[str, Any]:
        """
        Retrieves a rainfall rate only when a readable local granule is available.
        Repository fixtures are generated benchmarks and therefore SIMULATED.
        """
        loc_key = location.lower().strip()
        coords = self.PILOT_COORDINATES.get(loc_key)
        now = datetime.now(timezone.utc)

        if not coords:
            return {
                "source": "MOSDAC",
                "dataset": self.DATASET_ID,
                "status": "UNAVAILABLE",
                "reason": f"Pilot location '{location}' not mapped in coordinates table.",
                "observed_at": None,
                "retrieved_at": now.isoformat(),
                "latency_seconds": None,
                "latency_label": "Unknown",
            }

        # Check credentials
        has_credentials = bool(self.USERNAME and self.PASSWORD)

        # Inspect local authentic archive
        granule = self.get_latest_granule_info()

        if granule:
            # Extract sample from actual HDF5 file
            try:
                with h5py.File(granule["filepath"], "r") as f:
                    dataset_key = "RainRate"
                    if dataset_key not in f:
                        for alt in ["HourlyRain", "precipitation", "rain"]:
                            if alt in f:
                                dataset_key = alt
                                break
                    data = f[dataset_key][:]

                    if "Latitude" in f and "Longitude" in f:
                        lats = f["Latitude"][:]
                        lons = f["Longitude"][:]
                    else:
                        lat_len, lon_len = data.shape[-2], data.shape[-1]
                        lats = np.linspace(0.0, 40.0, lat_len)
                        lons = np.linspace(60.0, 100.0, lon_len)

                    lat_idx = int(np.argmin(np.abs(lats - coords["lat"])))
                    lon_idx = int(np.argmin(np.abs(lons - coords["lon"])))
                    rain_rate = float(data[lat_idx, lon_idx])
                    if np.isnan(rain_rate) or rain_rate < 0:
                        return {
                            "source": "local_benchmark_generator",
                            "dataset": self.DATASET_ID,
                            "status": "UNAVAILABLE",
                            "provenance": "UNAVAILABLE",
                            "reason": "Latest local rainfall granule contains an invalid/no-data cell; it is not a zero-rain observation.",
                            "observed_at": granule["observed_at"],
                            "retrieved_at": now.isoformat(),
                            "latency_seconds": None,
                            "latency_label": "Unavailable",
                        }

                observed_dt = datetime.fromisoformat(granule["observed_at"])
                latency_sec = max(0, int((now - observed_dt).total_seconds()))

                # Determine latency label per MOSDAC SLA (Satellite GSMaP has ~2-4 hour latency)
                if latency_sec <= 14400:
                    latency_label = "Near Real Time (2-4h SLA)"
                else:
                    latency_label = f"Archive Granule ({latency_sec // 3600}h latency)"

                return {
                    "source": "local_benchmark_generator",
                    "dataset": self.DATASET_ID,
                    "product_name": "GSMaP_ISRO-format rainfall benchmark",
                    "status": "SIMULATED",
                    "provenance": "SIMULATED",
                    "reason": "Generated benchmark values; not directly acquired from MOSDAC.",
                    "official_download_service": "ISRO MOSDAC Data Download API (OpenID Connect SSO)",
                    "internal_api_service": "FastAPI Services Layer (backend.services.live_data.mosdac_client)",
                    "location": coords["name"],
                    "latitude": coords["lat"],
                    "longitude": coords["lon"],
                    "rainfall_rate_mm_hr": round(rain_rate, 2),
                    "spatial_resolution": self.SPATIAL_RESOLUTION,
                    "temporal_resolution": self.TEMPORAL_RESOLUTION,
                    "observed_at": granule["observed_at"],
                    "retrieved_at": now.isoformat(),
                    "latency_seconds": latency_sec,
                    "latency_label": latency_label,
                    "gauge_corrected": None,
                    "granule_file": granule["filename"],
                }
            except Exception as e:
                return {
                    "source": "MOSDAC",
                    "dataset": self.DATASET_ID,
                    "status": "UNAVAILABLE",
                    "provenance": "UNAVAILABLE",
                    "reason": f"Error reading local HDF5 granule: {str(e)}",
                    "observed_at": None,
                    "retrieved_at": now.isoformat(),
                    "latency_seconds": None,
                    "latency_label": "Unavailable",
                }

        # If no local granule and no credentials
        return {
            "source": "MOSDAC",
            "dataset": self.DATASET_ID,
            "status": "UNAVAILABLE",
            "provenance": "UNAVAILABLE",
            "reason": "MOSDAC credentials (MOSDAC_USERNAME, MOSDAC_PASSWORD) not configured and local HDF5 cache empty. Authentication required at https://mosdac.gov.in.",
            "observed_at": None,
            "retrieved_at": now.isoformat(),
            "latency_seconds": None,
            "latency_label": "Unavailable",
        }
