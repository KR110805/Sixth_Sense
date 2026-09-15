-- Phase 4.1 Migration: Create environmental_features table
-- Preserves sensor_readings completely for Phase 2 zero-regression

CREATE TABLE IF NOT EXISTS public.environmental_features (
    id BIGSERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location GEOMETRY(Point, 4326) NOT NULL,
    location_name VARCHAR(50) NOT NULL,
    rainfall_mm_hr DOUBLE PRECISION,
    rainfall_3h_mm DOUBLE PRECISION,
    rainfall_6h_mm DOUBLE PRECISION,
    rainfall_24h_mm DOUBLE PRECISION,
    rainfall_72h_mm DOUBLE PRECISION,
    soil_wetness_index DOUBLE PRECISION,
    soil_status VARCHAR(50) NOT NULL DEFAULT 'UNAVAILABLE',
    elevation_m DOUBLE PRECISION,
    slope_deg DOUBLE PRECISION,
    aspect_deg DOUBLE PRECISION,
    curvature DOUBLE PRECISION,
    provenance JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_env_features_location ON public.environmental_features USING gist (location);
CREATE INDEX IF NOT EXISTS idx_env_features_timestamp ON public.environmental_features ("timestamp");
CREATE INDEX IF NOT EXISTS idx_env_features_locname ON public.environmental_features (location_name);
CREATE UNIQUE INDEX IF NOT EXISTS idx_env_features_loc_time ON public.environmental_features (location_name, "timestamp");
