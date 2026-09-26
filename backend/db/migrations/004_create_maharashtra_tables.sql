-- ==============================================================================
-- SIH26001 - Migration 004: Maharashtra State Disaster Intelligence & Operations
-- Tables for 36 Districts, 6 Divisions, Incidents, Field Reports, Data Sources,
-- Weather, River Gauges, Reservoirs, Risk Evaluations, and Audit Logs
-- ==============================================================================

-- 1. Divisions
CREATE TABLE IF NOT EXISTS public.divisions (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    headquarters VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 2. Districts (36 Administrative Districts of Maharashtra)
CREATE TABLE IF NOT EXISTS public.districts (
    id VARCHAR(50) PRIMARY KEY,
    division_id VARCHAR(50) REFERENCES public.divisions(id) ON DELETE SET NULL,
    name VARCHAR(100) NOT NULL,
    marathi_name VARCHAR(100) NOT NULL,
    headquarters VARCHAR(100) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    geom GEOMETRY(Point, 4326),
    population_approx VARCHAR(50),
    area_sq_km DOUBLE PRECISION,
    primary_hazards JSONB DEFAULT '[]'::jsonb,
    is_pilot_monitored BOOLEAN DEFAULT FALSE,
    hazard_vulnerability VARCHAR(20) DEFAULT 'MODERATE',
    default_risk_level VARCHAR(20) DEFAULT 'NORMAL',
    default_risk_score INTEGER DEFAULT 20,
    road_access VARCHAR(30) DEFAULT 'NORMAL',
    resource_pressure VARCHAR(30) DEFAULT 'NORMAL',
    weather_summary TEXT,
    major_corridor VARCHAR(150),
    assigned_sdrf_force VARCHAR(150),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_districts_geom ON public.districts USING gist (geom);
CREATE INDEX IF NOT EXISTS idx_districts_division ON public.districts (division_id);

-- 3. Data Sources Registry (IMD, CWC, WRD, GSDA, MOSDAC, INCOIS, etc.)
CREATE TABLE IF NOT EXISTS public.data_sources (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(50) NOT NULL UNIQUE,
    agency VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL, -- WEATHER, HYDROLOGY, SEISMIC, SATELLITE, INFRASTRUCTURE
    protocol VARCHAR(20) DEFAULT 'REST',
    frequency_seconds INTEGER DEFAULT 900,
    endpoint VARCHAR(255),
    auth_type VARCHAR(50) DEFAULT 'API_KEY',
    status VARCHAR(30) NOT NULL DEFAULT 'UNAVAILABLE', -- AUTHENTIC, UNAVAILABLE, DEGRADED
    latency_ms INTEGER,
    last_sync_at TIMESTAMPTZ,
    failure_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Weather Observations (Per District / Station)
CREATE TABLE IF NOT EXISTS public.weather_observations (
    id BIGSERIAL PRIMARY KEY,
    district_id VARCHAR(50) REFERENCES public.districts(id) ON DELETE CASCADE,
    station_id VARCHAR(50),
    rainfall_1h_mm DOUBLE PRECISION,
    rainfall_24h_mm DOUBLE PRECISION,
    temperature_c DOUBLE PRECISION,
    humidity_pct DOUBLE PRECISION,
    wind_speed_kmh DOUBLE PRECISION,
    warning_color VARCHAR(30) DEFAULT 'GREEN_NORMAL', -- GREEN_NORMAL, YELLOW_WATCH, ORANGE_ALERT, RED_WARNING
    source VARCHAR(50) NOT NULL DEFAULT 'IMD',
    provenance VARCHAR(50) NOT NULL DEFAULT 'AUTHENTIC',
    observed_at TIMESTAMPTZ NOT NULL,
    retrieved_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_weather_dist_obs ON public.weather_observations (district_id, observed_at DESC);

-- 5. River Gauges & Basins (CWC / WRD)
CREATE TABLE IF NOT EXISTS public.river_gauges (
    id VARCHAR(50) PRIMARY KEY,
    district_id VARCHAR(50) REFERENCES public.districts(id) ON DELETE SET NULL,
    station_name VARCHAR(100) NOT NULL,
    river_name VARCHAR(100) NOT NULL,
    basin VARCHAR(100),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    geom GEOMETRY(Point, 4326),
    current_level_m DOUBLE PRECISION,
    warning_level_m DOUBLE PRECISION,
    danger_level_m DOUBLE PRECISION,
    status VARCHAR(30) DEFAULT 'NORMAL', -- NORMAL, ABOVE_WARNING, ABOVE_DANGER
    source VARCHAR(50) DEFAULT 'CWC',
    provenance VARCHAR(50) DEFAULT 'AUTHENTIC',
    observed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 6. Reservoirs & Dams (WRD Maharashtra)
CREATE TABLE IF NOT EXISTS public.reservoirs (
    id VARCHAR(50) PRIMARY KEY,
    district_id VARCHAR(50) REFERENCES public.districts(id) ON DELETE SET NULL,
    name VARCHAR(100) NOT NULL,
    gross_capacity_tmc DOUBLE PRECISION,
    current_storage_tmc DOUBLE PRECISION,
    storage_pct DOUBLE PRECISION,
    inflow_cusecs DOUBLE PRECISION,
    discharge_cusecs DOUBLE PRECISION,
    status VARCHAR(30) DEFAULT 'NORMAL',
    source VARCHAR(50) DEFAULT 'WRD_MAHARASHTRA',
    provenance VARCHAR(50) DEFAULT 'AUTHENTIC',
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 7. Incidents (5-Stage Operational Lifecycle)
CREATE TABLE IF NOT EXISTS public.incidents (
    id VARCHAR(50) PRIMARY KEY,
    district_id VARCHAR(50) REFERENCES public.districts(id) ON DELETE RESTRICT,
    title VARCHAR(200) NOT NULL,
    hazard_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'MODERATE', -- LOW, MODERATE, HIGH, CRITICAL
    stage VARCHAR(30) NOT NULL DEFAULT 'REPORTED', -- REPORTED, VERIFYING, CONFIRMED, RESPONDING, RESOLVED
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    geom GEOMETRY(Point, 4326),
    location_name VARCHAR(150),
    reporter_type VARCHAR(50) DEFAULT 'CITIZEN', -- CITIZEN, OFFICIAL, SENSOR, SATELLITE
    description TEXT,
    affected_population INTEGER DEFAULT 0,
    casualties_count INTEGER DEFAULT 0,
    dispatched_teams JSONB DEFAULT '[]'::jsonb,
    reported_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_incidents_geom ON public.incidents USING gist (geom);
CREATE INDEX IF NOT EXISTS idx_incidents_stage ON public.incidents (stage);
CREATE INDEX IF NOT EXISTS idx_incidents_district ON public.incidents (district_id);

-- 8. Field Reports (Ground Truth Verification Queue)
CREATE TABLE IF NOT EXISTS public.field_reports (
    id VARCHAR(50) PRIMARY KEY,
    incident_id VARCHAR(50) REFERENCES public.incidents(id) ON DELETE CASCADE,
    district_id VARCHAR(50) REFERENCES public.districts(id) ON DELETE CASCADE,
    officer_name VARCHAR(100) NOT NULL,
    agency VARCHAR(100) NOT NULL,
    notes TEXT NOT NULL,
    status VARCHAR(30) DEFAULT 'SUBMITTED', -- SUBMITTED, VERIFIED, REJECTED
    media_urls JSONB DEFAULT '[]'::jsonb,
    reported_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 9. Maharashtra District Risk Evaluations (Independent of NER risk engine)
CREATE TABLE IF NOT EXISTS public.maharashtra_risk_evaluations (
    id BIGSERIAL PRIMARY KEY,
    district_id VARCHAR(50) REFERENCES public.districts(id) ON DELETE CASCADE,
    risk_score INTEGER NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
    risk_level VARCHAR(20) NOT NULL,
    trend VARCHAR(30) NOT NULL DEFAULT 'STABLE',
    dominant_hazard VARCHAR(50),
    weather_score DOUBLE PRECISION,
    hydrology_score DOUBLE PRECISION,
    vulnerability_score DOUBLE PRECISION,
    historical_score DOUBLE PRECISION,
    contributing_factors JSONB DEFAULT '[]'::jsonb,
    provenance JSONB DEFAULT '{}'::jsonb,
    evaluated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mh_risk_dist_eval ON public.maharashtra_risk_evaluations (district_id, evaluated_at DESC);

-- 10. Audit Logs (Operational Traceability)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_id VARCHAR(100) NOT NULL,
    actor_role VARCHAR(50) NOT NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(100),
    details JSONB DEFAULT '{}'::jsonb,
    ip_address VARCHAR(45),
    timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs (actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_time ON public.audit_logs (timestamp DESC);
