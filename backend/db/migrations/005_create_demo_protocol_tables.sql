-- SIH26001 - Migration 005: Pune Multi-Role Mobile Disaster Response & Demo Protocol
-- Creates demo_scenarios, citizen_sos, police_tasks, rescue_missions, protocol_events

CREATE TABLE IF NOT EXISTS demo_scenarios (
    id VARCHAR(50) PRIMARY KEY,
    incident_id VARCHAR(50) NOT NULL,
    disaster_type VARCHAR(50) NOT NULL,
    location_name VARCHAR(100) NOT NULL,
    district_id VARCHAR(50) NOT NULL DEFAULT 'pune',
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    radius_meters DOUBLE PRECISION DEFAULT 2500.0,
    severity VARCHAR(20) DEFAULT 'CRITICAL',
    affected_population INTEGER DEFAULT 1000,
    trapped_people INTEGER DEFAULT 25,
    crowd_density VARCHAR(20) DEFAULT 'HIGH',
    road_conditions VARCHAR(30) DEFAULT 'PARTIALLY_BLOCKED',
    weather_summary TEXT,
    status VARCHAR(20) DEFAULT 'IDLE',
    started_at TIMESTAMPTZ,
    paused_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    provenance VARCHAR(50) NOT NULL DEFAULT 'SIMULATED',
    metrics JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_demo_scenarios_status ON demo_scenarios(status);
CREATE INDEX IF NOT EXISTS idx_demo_scenarios_incident_id ON demo_scenarios(incident_id);

CREATE TABLE IF NOT EXISTS citizen_sos (
    id VARCHAR(50) PRIMARY KEY,
    scenario_id VARCHAR(50) NOT NULL,
    incident_id VARCHAR(50) NOT NULL,
    citizen_id VARCHAR(50) NOT NULL,
    citizen_name VARCHAR(100) DEFAULT 'Anonymous Citizen',
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    location_name VARCHAR(150) NOT NULL,
    severity VARCHAR(20) DEFAULT 'HIGH',
    status VARCHAR(30) DEFAULT 'REPORTED',
    trapped_count INTEGER DEFAULT 1,
    details TEXT,
    provenance VARCHAR(50) NOT NULL DEFAULT 'SIMULATED',
    reported_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_citizen_sos_scenario ON citizen_sos(scenario_id);
CREATE INDEX IF NOT EXISTS idx_citizen_sos_status ON citizen_sos(status);
CREATE INDEX IF NOT EXISTS idx_citizen_sos_incident ON citizen_sos(incident_id);

CREATE TABLE IF NOT EXISTS police_tasks (
    id VARCHAR(50) PRIMARY KEY,
    scenario_id VARCHAR(50) NOT NULL,
    incident_id VARCHAR(50) NOT NULL,
    task_code VARCHAR(20) NOT NULL,
    title VARCHAR(150) NOT NULL,
    instruction TEXT NOT NULL,
    location_name VARCHAR(150) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    priority VARCHAR(20) DEFAULT 'HIGH',
    assigned_unit VARCHAR(100) DEFAULT 'Pune Police Traffic & Law Enforcement',
    status VARCHAR(30) DEFAULT 'CREATED',
    provenance VARCHAR(50) NOT NULL DEFAULT 'SIMULATED',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_police_tasks_scenario ON police_tasks(scenario_id);
CREATE INDEX IF NOT EXISTS idx_police_tasks_status ON police_tasks(status);

CREATE TABLE IF NOT EXISTS rescue_missions (
    id VARCHAR(50) PRIMARY KEY,
    scenario_id VARCHAR(50) NOT NULL,
    incident_id VARCHAR(50) NOT NULL,
    mission_code VARCHAR(20) NOT NULL,
    title VARCHAR(150) NOT NULL,
    location_name VARCHAR(150) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    priority VARCHAR(20) DEFAULT 'CRITICAL',
    affected_count INTEGER DEFAULT 12,
    trapped_count INTEGER DEFAULT 5,
    assigned_team VARCHAR(100) DEFAULT 'SDRF Unit 1 / NDRF 5th Battalion',
    status VARCHAR(30) DEFAULT 'CREATED',
    access_condition VARCHAR(50) DEFAULT 'Partially Blocked',
    recommended_route_name VARCHAR(100) DEFAULT 'Karve Road Clearance Corridor',
    alternate_route_name VARCHAR(100) DEFAULT 'Paud Road Outer Detour',
    nearest_shelter VARCHAR(150) DEFAULT 'Kothrud Community Sports Complex',
    eta_minutes INTEGER DEFAULT 8,
    route_waypoints JSONB DEFAULT '[]'::jsonb,
    provenance VARCHAR(50) NOT NULL DEFAULT 'SIMULATED',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_rescue_missions_scenario ON rescue_missions(scenario_id);
CREATE INDEX IF NOT EXISTS idx_rescue_missions_status ON rescue_missions(status);

CREATE TABLE IF NOT EXISTS protocol_events (
    id BIGSERIAL PRIMARY KEY,
    event_id VARCHAR(50) UNIQUE NOT NULL,
    scenario_id VARCHAR(50) NOT NULL,
    incident_id VARCHAR(50) NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    actor_role VARCHAR(50) NOT NULL,
    actor_id VARCHAR(100) NOT NULL,
    location_name VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    payload JSONB DEFAULT '{}'::jsonb,
    provenance VARCHAR(50) NOT NULL DEFAULT 'SIMULATED',
    timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_protocol_events_scenario ON protocol_events(scenario_id);
CREATE INDEX IF NOT EXISTS idx_protocol_events_type ON protocol_events(event_type);
CREATE INDEX IF NOT EXISTS idx_protocol_events_ts ON protocol_events(timestamp);
