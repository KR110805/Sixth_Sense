# SIH26001 — Database Models (SQLAlchemy / GeoAlchemy2)

> **Phase 1 Status**: Minimal base model declarations and initial migration structure. Spatial and domain entity models will be incrementally added in subsequent phases.

## Planned Domain Entities

- **Stations & Nodes** (`models/sensor.py` - Planned Phase 2):
  - Geo-located IoT sensor stations (Point geometry EPSG:4326), installation depth, battery level, operational status.
- **Telemetry Readings** (`models/telemetry.py` - Planned Phase 2):
  - Time-series readings for rainfall rate, pore pressure, tilt angles (X, Y, Z), soil moisture percentage.
- **Landslide Zones & Hazards** (`models/hazard.py` - Planned Phase 2/3):
  - Polygon / MultiPolygon geometries for high-risk landslide catchments in the North Eastern Region (NER).
- **Incident Reports** (`models/reports.py` - Planned Phase 3):
  - Citizen & field observer geo-tagged reports with offline sync capability and media references.
- **Alert History** (`models/alerts.py` - Planned Phase 3/4):
  - Dispatched alert records, severity levels (Advisory, Watch, Warning), target administrative districts/villages.
