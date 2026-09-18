"""
SIH26001 - Execute Environmental Ingestion Pipeline
Generates official-format benchmark packages for test window 2024-09-20 to 2024-09-30,
parses HDF5 and GeoTIFFs, aligns features, and populates PostGIS table `environmental_features`.
"""

import sys
import os
from datetime import datetime, timezone

# Add backend to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from db.session import SessionLocal
from services.environmental.pipeline import EnvironmentalPipeline
from models.environmental_feature import EnvironmentalFeature

def main():
    print("==================================================")
    print("SIH26001 - PHASE 4.1 ENVIRONMENTAL DATA PIPELINE")
    print("==================================================")

    pipeline = EnvironmentalPipeline(data_root="/data")

    # Step 1: Generate Benchmark Packages strictly conforming to official specs
    print("\n[1/3] Generating official schema benchmark datasets (2024-09-20 to 2024-09-23)...")
    start_time = datetime(2024, 9, 20, 0, 0, tzinfo=timezone.utc)
    res = pipeline.generate_benchmark_dataset(start_date=start_time)
    print(f"  -> Generated {len(res['rainfall_files'])} MOSDAC GSMaP hourly HDF5 files")
    print(f"  -> Generated {len(res['dem_tiles'])} Bhuvan CartoDEM 30m GeoTIFF tiles")
    print(f"  -> Generated {len(res['swi_files'])} MOSDAC SWI GeoTIFF files")

    # Step 2: Ingest, Parse, Align, and Persist to Database
    print("\n[2/3] Processing feature extraction, boundary check, and spatial/temporal alignment...")
    db = SessionLocal()
    try:
        inserted = pipeline.ingest_and_align_time_window(
            db_session=db,
            site_keys=["guwahati", "shillong", "tawang"],
            start_date=start_time,
            hours=72
        )
        print(f"  -> Processed and committed {len(inserted)} environmental feature records.")
    finally:
        db.close()

    # Step 3: Verify Persistence & Boundary Compliance
    print("\n[3/3] Querying database records...")
    db = SessionLocal()
    try:
        total_count = db.query(EnvironmentalFeature).count()
        print(f"  -> Total rows in public.environmental_features: {total_count}")

        for loc in ["guwahati", "shillong", "tawang"]:
            rec = (
                db.query(EnvironmentalFeature)
                .filter(EnvironmentalFeature.location_name == loc)
                .order_by(EnvironmentalFeature.timestamp.desc())
                .first()
            )
            if rec:
                print(f"\n  Location: {rec.location_name.upper()} ({rec.latitude}°N, {rec.longitude}°E)")
                print(f"    Timestamp: {rec.timestamp.isoformat()}")
                print(f"    Rainfall: 1h={rec.rainfall_mm_hr} mm/hr, 24h={rec.rainfall_24h_mm} mm, 72h={rec.rainfall_72h_mm} mm")
                print(f"    Soil Wetness: {rec.soil_wetness_index} | Status: {rec.soil_status}")
                print(f"    Terrain: Elev={rec.elevation_m}m, Slope={rec.slope_deg}°, Aspect={rec.aspect_deg}°")
                print(f"    Provenance: Rain={rec.provenance['rainfall']['source']} ({rec.provenance['rainfall']['status']}), Soil={rec.provenance['soil_wetness']['status']}")
    finally:
        db.close()

    print("\nIngestion pipeline execution complete.")

if __name__ == "__main__":
    main()
