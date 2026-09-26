# SIXTH SENSE — MOBILE ROLES & DEMO PROTOCOL API CONTRACT
## Technical API Reference, Data Payloads & WebSocket Specifications

**Project Identifier:** SIH26001  
**Base URL:** `http://localhost:8000`  
**WebSocket Base URL:** `ws://localhost:8000`  
**Document Version:** 1.0 (Release Freeze Verified)  
**Consumer Target:** External Mobile Native & PWA Applications (Citizen, Police, Rescue Strike Teams)

> **Architectural Scope Notice:** This document defines the backend HTTP and WebSocket API contracts serving frontline mobile devices. In accordance with the SIXTH SENSE system architecture, mobile web pages have been rolled back from the central repository; frontline clients are external applications interfacing with this backend service layer.

---

## 1. Demo Protocol Controller Endpoints (`/api/v1/demo`)

### 1.1 `GET /api/v1/demo/presets`
Returns all pre-configured simulation scenario presets.

#### Response `200 OK`
```json
[
  {
    "id": "pune_earthquake_kothrud",
    "name": "Pune Kothrud Structural Earthquake (M5.8)",
    "category": "Seismic / Urban Collapse",
    "location": "Kothrud, Pune",
    "description": "Magnitude 5.8 shallow seismic rupture. Structural collapse of commercial complex.",
    "config": {
      "disaster_type": "Earthquake",
      "location_name": "Kothrud",
      "district_id": "pune",
      "latitude": 18.5074,
      "longitude": 73.8077,
      "radius_meters": 1500.0,
      "severity": "CRITICAL",
      "affected_population": 15000,
      "trapped_people": 25,
      "crowd_density": "HIGH",
      "road_conditions": "PARTIALLY_BLOCKED",
      "weather_summary": "SIMULATED: Dry with secondary aftershocks",
      "custom_title": "Pune Kothrud Structural Earthquake Drill"
    }
  }
]
```

---

### 1.2 `GET /api/v1/demo/scenario/active`
Retrieves the currently running demo scenario, its metrics, and SEOC incident linkage. Returns `null` if no scenario is active.

#### Response `200 OK`
```json
{
  "id": "SCN-PUN-3D9078",
  "incident_id": "INC-DEMO-KOT-5C0D",
  "disaster_type": "Earthquake",
  "location_name": "Kothrud",
  "district_id": "pune",
  "latitude": 18.5074,
  "longitude": 73.8077,
  "radius_meters": 1500.0,
  "severity": "CRITICAL",
  "affected_population": 15000,
  "trapped_people": 25,
  "crowd_density": "HIGH",
  "road_conditions": "PARTIALLY_BLOCKED",
  "weather_summary": "SIMULATED: Dry with secondary aftershocks",
  "status": "RUNNING",
  "started_at": "2026-09-26T12:00:00Z",
  "paused_at": null,
  "resolved_at": null,
  "provenance": "SIMULATED",
  "metrics": {
    "active_sos": 1,
    "citizens_marked_safe": 42,
    "police_tasks_total": 4,
    "police_tasks_completed": 1,
    "rescue_missions_total": 2,
    "rescue_missions_completed": 1
  }
}
```

---

### 1.3 `POST /api/v1/demo/start`
Starts a simulation drill. Spawns incident in Maharashtra Incident Registry, initial police tasks, and rescue missions.

#### Request Body
```json
{
  "disaster_type": "Earthquake",
  "location_name": "Kothrud",
  "district_id": "pune",
  "latitude": 18.5074,
  "longitude": 73.8077,
  "radius_meters": 1500.0,
  "severity": "CRITICAL",
  "affected_population": 15000,
  "trapped_people": 25,
  "crowd_density": "HIGH",
  "road_conditions": "PARTIALLY_BLOCKED",
  "weather_summary": "Dry conditions",
  "custom_title": "Pune Kothrud Structural Earthquake Drill"
}
```

#### Response `200 OK`
Returns the created `DemoScenarioOut` object.

---

### 1.4 `POST /api/v1/demo/pause` & `POST /api/v1/demo/resume`
Toggles scenario execution between `PAUSED` and `RUNNING`.

---

### 1.5 `POST /api/v1/demo/reset`
Atomically purges all active scenario state, simulated incident in Maharashtra registry, police tasks, rescue missions, and citizen SOS requests.

#### Response `200 OK`
```json
{
  "status": "RESET_SUCCESSFUL",
  "message": "Demo scenario and all simulated state cleared. Baseline restored."
}
```

---

### 1.6 `GET /api/v1/demo/events?limit=30`
Returns the recent audit and event timeline entries.

---

## 2. Citizen Mobile Endpoints (`/api/v1/mobile/citizen`)

### 2.1 `POST /api/v1/mobile/citizen/safe`
Marks a civilian as verified safe and evacuating.

#### Request Body
```json
{
  "citizen_id": "citizen-001",
  "is_safe": true,
  "latitude": 18.5074,
  "longitude": 73.8077,
  "current_location": "Kothrud Community Hall"
}
```

---

### 2.2 `POST /api/v1/mobile/citizen/sos`
Dispatches an emergency distress SOS call.

#### Request Body
```json
{
  "citizen_name": "Aarav Deshmukh",
  "contact_number": "+91 98220 12345",
  "latitude": 18.5074,
  "longitude": 73.8077,
  "location_detail": "Kothrud Depot, Building A, 2nd floor",
  "people_count": 3,
  "medical_emergency": true,
  "notes": "Staircase collapsed. Trapped with 1 senior citizen."
}
```

#### Response `200 OK`
```json
{
  "id": "SOS-0C34B8",
  "scenario_id": "SCN-PUN-3D9078",
  "citizen_name": "Aarav Deshmukh",
  "contact_number": "+91 98220 12345",
  "latitude": 18.5074,
  "longitude": 73.8077,
  "location_detail": "Kothrud Depot, Building A, 2nd floor",
  "people_count": 3,
  "medical_emergency": true,
  "notes": "Staircase collapsed. Trapped with 1 senior citizen.",
  "status": "PENDING",
  "assigned_unit": "NDRF 5th Battalion Unit 2",
  "created_at": "2026-09-26T12:05:00Z",
  "updated_at": "2026-09-26T12:05:00Z",
  "provenance": "SIMULATED"
}
```

---

### 2.3 `GET /api/v1/mobile/citizen/active-alert?district_id=pune`
Retrieves the current civilian safety alert and instructions.

---

### 2.4 `GET /api/v1/mobile/citizen/shelters?lat=18.5074&lon=73.8077`
Returns designated relief centers and emergency shelters ordered by distance.

---

## 3. Police Tactical Endpoints (`/api/v1/mobile/police`)

### 3.1 `GET /api/v1/mobile/police/tasks`
Returns active tactical police tasks for the scenario.

---

### 3.2 `POST /api/v1/mobile/police/tasks/{task_id}/status`
Transitions task lifecycle status.

#### Request Body
```json
{
  "status": "IN_PROGRESS",
  "notes": "Barricades deployed at Karve Road."
}
```

Valid statuses: `ASSIGNED` -> `IN_PROGRESS` -> `COMPLETED`.

---

### 3.3 `GET /api/v1/mobile/police/crowd-hotspots`
Returns crowd density analysis for monitored sectors in Pune.

---

## 4. Rescue Team Endpoints (`/api/v1/mobile/rescue`)

### 4.1 `GET /api/v1/mobile/rescue/missions`
Returns all active search and rescue missions assigned to NDRF/SDRF teams.

---

### 4.2 `POST /api/v1/mobile/rescue/missions/{mission_id}/status`
Transitions rescue mission lifecycle.

#### Request Body
```json
{
  "status": "COMPLETED",
  "extricated_count": 15,
  "notes": "15 victims safely extricated from collapsed basement."
}
```

Valid statuses: `ASSIGNED` -> `RESPONDING` -> `ARRIVED` -> `COMPLETED`.

---

### 4.3 `GET /api/v1/mobile/rescue/tactical-routes`
Returns categorized ingress routing:
- `recommended`: Primary safe corridor.
- `alternate`: Slower backup corridor.
- `blocked`: Hazard zones to avoid.

---

## 5. WebSocket Protocol Specifications

### Endpoints
- `/ws/demo`: Broadcasts all simulation events and master scenario synchronization.
- `/ws/mobile/{role}`: Filtered streams for `citizen`, `police`, or `rescue`.

### Message Payload Format
```json
{
  "type": "CITIZEN_SOS",
  "role": "citizen",
  "data": {
    "sos_id": "SOS-0C34B8",
    "people_count": 3,
    "location": "Kothrud Depot"
  },
  "timestamp": "2026-09-26T12:05:00Z",
  "provenance": "SIMULATED"
}
```
