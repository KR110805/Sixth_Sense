-- Phase 4.2 Migration: Create risk_assessments table
-- Records transparent deterministic risk evaluations and audit provenance

CREATE TABLE IF NOT EXISTS public.risk_assessments (
    id BIGSERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ NOT NULL,
    location_name VARCHAR(50) NOT NULL,
    location GEOMETRY(Point, 4326) NOT NULL,
    risk_score INTEGER NOT NULL,
    risk_level VARCHAR(20) NOT NULL,
    trend VARCHAR(30) NOT NULL,
    assessment_quality VARCHAR(30) NOT NULL,
    data_completeness DOUBLE PRECISION NOT NULL,
    top_contributing_factors JSONB NOT NULL,
    fused_features JSONB NOT NULL,
    provenance JSONB NOT NULL,
    model_version VARCHAR(50) NOT NULL,
    explanation TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_risk_assessments_loc ON public.risk_assessments USING gist (location);
CREATE INDEX IF NOT EXISTS idx_risk_assessments_timestamp ON public.risk_assessments ("timestamp");
CREATE INDEX IF NOT EXISTS idx_risk_assessments_locname ON public.risk_assessments (location_name);
