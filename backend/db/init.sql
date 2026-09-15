-- ==============================================================================
-- SIH26001 - Initial Database & Spatial Extension Initialization
-- ==============================================================================

-- Enable PostGIS spatial database engine
CREATE EXTENSION IF NOT EXISTS postgis;

-- Optional spatial helper extension (topology / postgis_raster) can be enabled when needed
-- CREATE EXTENSION IF NOT EXISTS postgis_raster;

-- Minimal verification table to validate spatial storage capabilities in Phase 1
CREATE TABLE IF NOT EXISTS spatial_healthcheck (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    geom geometry(Point, 4326),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Insert reference datum for Guwahati / NER boundary test if not already present
INSERT INTO spatial_healthcheck (name, geom)
SELECT 'NER_Reference_Station_Guwahati', ST_SetSRID(ST_MakePoint(91.7362, 26.1445), 4326)
WHERE NOT EXISTS (
    SELECT 1 FROM spatial_healthcheck WHERE name = 'NER_Reference_Station_Guwahati'
);

-- Phase 2: Sensor Telemetry
CREATE TABLE IF NOT EXISTS sensor_readings (
    id BIGSERIAL PRIMARY KEY,
    sensor_id VARCHAR(50) NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL,
    location geometry(Point, 4326) NOT NULL,
    rainfall_mm_hr DOUBLE PRECISION,
    soil_moisture_pct DOUBLE PRECISION,
    pore_pressure_kpa DOUBLE PRECISION,
    ground_movement_mm DOUBLE PRECISION,
    vibration_g DOUBLE PRECISION,
    tilt_deg DOUBLE PRECISION,
    temperature_c DOUBLE PRECISION,
    humidity_pct DOUBLE PRECISION,
    scenario VARCHAR(50) DEFAULT 'unspecified',
    source VARCHAR(50) DEFAULT 'unknown',
    quality_flag VARCHAR(20) DEFAULT 'valid',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sensor_readings_timestamp ON sensor_readings (timestamp);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_sensor_id ON sensor_readings (sensor_id);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_location ON sensor_readings USING GIST (location);
