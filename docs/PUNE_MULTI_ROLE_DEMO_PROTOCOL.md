# SIXTH SENSE — PUNE MULTI-ROLE MOBILE DISASTER RESPONSE SYSTEM
## Master Demo Protocol, Architecture & Jury Presentation Script

**Project Identifier:** SIH26001  
**Target Operational Theater:** Pune District, Maharashtra  
**System Layer:** Synchronized Multi-Role Field Mesh & Disaster Simulation Controller  
**Document Version:** 1.0 (Release Freeze Verified)

---

## 1. Executive Summary & Purpose

The **Pune Multi-Role Disaster Response System** provides a synchronized operational mesh connecting strategic disaster command with frontline actors during extreme emergency events.

The core SIXTH SENSE web platform provides strategic and tactical disaster command through:
1. **Maharashtra State Emergency Operations Center (SEOC)** (`/state`): Monitors statewide macro-level hazard intelligence, inter-district resources, and high-level escalations.
2. **Pune District Emergency Operations Center (DEOC)** (`/district/pune`): Monitors local Pune risk zones, safe evacuation routes, relief camps, and multi-agency coordination.
3. **Demo Protocol Control Center** (`/demo-protocol`): Native desktop command center for launching, pausing, resuming, and resetting disaster simulations with 1-click presets, GIS hazard boundaries, and live event timelines.

Frontline mobile applications (Citizen, Police, Rescue) are external client applications (Android/iOS apps) that connect directly to the SIXTH SENSE backend API and WebSocket feeds:
1. **Citizen Application**: Consumes `/api/v1/mobile/citizen/*` to receive real-time evacuation advisories, broadcast SOS requests, find nearby shelters, and register safety status.
2. **Police Tactical Application**: Consumes `/api/v1/mobile/police/*` to monitor crowd density hotspots, receive corridor assignments, manage cordons, and report route clearances.
3. **Rescue Team Application**: Consumes `/api/v1/mobile/rescue/*` to receive urgent triage missions, navigate hazard-avoiding ingress routes, and report extrications.

> **Architecture Note:** Mobile web dashboards have been rolled back from this repository to preserve the single, consistent SIXTH SENSE Command Center design system (`#F5F6F8` light theme). All mobile integration is provided via robust, versioned backend REST and WebSocket APIs.

---

## 2. System Architecture & Information Topology

```mermaid
flowchart TD
    subgraph WebCommand ["SIXTH SENSE Web Command Center"]
        DPCC["Demo Protocol Control Center\n(/demo-protocol)"]
        SEOC["Maharashtra SEOC\n(/state)"]
        DEOC["Pune DEOC\n(/district/pune)"]
    end

    subgraph Backend ["FastAPI Core Services (Port 8000)"]
        DPS["DemoProtocolService\n(In-Memory + Postgres)"]
        MS["MaharashtraService\n(Central Incident Registry)"]
        WSM["WebSocket Manager\n(/ws/demo & /ws/mobile/{role})"]
        COP["Disaster Copilot\n(AI Multi-Signal Grounding)"]
    end

    subgraph ExternalMobile ["External Mobile Applications (Native / PWA)"]
        CIT["Citizen Mobile App\n• Evacuation Advisories\n• One-Touch SOS\n• Nearby Shelters\n• 'I AM SAFE' Status"]
        POL["Police Tactical App\n• Crowd Hotspot Tracking\n• Green Corridor Routing\n• Road Blockage Enforcement\n• Task Execution"]
        RES["Rescue Strike Team App\n• Triage Mission Queue\n• Safe Ingress Navigation\n• Victim Extrication Updates\n• Hazard Warnings"]
    end

    DPCC -->|POST /api/v1/demo/start| DPS
    DPS -->|Atomic Incident Creation| MS
    DPS -->|Broadcast Events| WSM
    WSM -->|Real-time WS / Polling| CIT
    WSM -->|Real-time WS / Polling| POL
    WSM -->|Real-time WS / Polling| RES
    WSM -->|Sync Feed| DPCC

    CIT -->|POST /api/v1/mobile/citizen/sos| DPS
    POL -->|POST /api/v1/mobile/police/tasks/{id}/status| DPS
    RES -->|POST /api/v1/mobile/rescue/missions/{id}/status| DPS

    DPS -->|Grounding Feeds| COP
    MS -->|Active Incidents Feed| SEOC
    MS -->|District Incidents Feed| DEOC
```

### Key Architectural Guarantees:
- **Single Source of Truth:** All roles consume and update the same incident and scenario state in PostgreSQL and shared memory. No disconnected mock JSON files are used.
- **Truthful Provenance:** Every scenario object, task, mission, and alert is explicitly watermarked with `"provenance": "SIMULATED"` to maintain 100% scientific and operational integrity.
- **Resilient Dual-Transport:** Uses live WebSockets with automatic 3-second REST polling fallback if network conditions degrade or firewalls block persistent sockets.
- **Atomic Scenario Cleanup:** The `[ RESET ]` endpoint completely purges simulated incidents, tasks, missions, and SOS alerts, returning the SEOC and DEOC to pristine baseline conditions.

---

## 3. Preset Disaster Scenarios

The system includes four pre-calibrated scenario configurations reflecting realistic Pune geography:

| Preset ID | Disaster Type | Primary Location | Severity | Trapped | Key Operational Challenge |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `pune_earthquake_kothrud` | **Earthquake** | Kothrud Urban Core | CRITICAL | 25 | Dense residential collapse, Karve Road debris blockage, panic crowd surge. |
| `pune_flood_sinhagad_mutha` | **Flood** | Sinhagad Road / Mutha Basin | HIGH | 40 | Khadakwasla dam spillway discharge, riverbank inundation, raft extrication. |
| `pune_landslide_bhor_ghat` | **Landslide** | Bhor Ghat / Expressway | CRITICAL | 15 | Expressway corridor blocked at Adoshi Tunnel, heavy equipment clearing. |
| `pune_cloudburst_baner` | **Cloudburst** | Baner-Balewadi Corridor | HIGH | 30 | High-velocity urban torrent, highway underpass submergence, sports complex shelter. |

---

## 4. Multi-Role User Workflows

### Role 1: Citizen Safety Portal (`/mobile/citizen`)
- **Primary Need:** Panic mitigation, clear guidance, emergency SOS.
- **Key Features:**
  - **Active Emergency Banner:** Displays incident type, severity badge, and clear civilian safety advice.
  - **I AM SAFE Button:** Immediately registers the civilian as verified safe, incrementing the command center's verified evacuee counter.
  - **Emergency SOS Workflow:** High-visibility pulsing SOS button opening an emergency location modal. Civilians confirm GPS coordinates, landmark, trapped count, and medical triage urgency.
  - **Active SOS Tracker:** Live countdown, assigned rescue unit (e.g., NDRF 5th Battalion), and survival instructions while awaiting arrival.
  - **Designated Shelters:** Top 3 nearby relief centers (e.g., MIT World Peace Dome, Balewadi Sports Complex) with live capacity bars, food/water amenities, and directions.
  - **One-Tap Emergency Dials:** 112 (National Emergency), 1077 (Pune Disaster Control), 108 (Ambulance), 101 (Fire).

### Role 1: Citizen Mobile Application (`/api/v1/mobile/citizen/*`)
- **Primary Need:** Civilian self-protection, rapid shelter routing, emergency distress signalling.
- **Key Backend Capabilities:**
  - **Evacuation Advisory API:** Real-time instructions based on hazard epicenter, severity, and safe assembly areas.
  - **"I AM SAFE" Check-in:** Allows civilians to report themselves safe, instantly updating the SEOC accountability census.
  - **Emergency SOS Dispatch:** Transmits exact civilian GPS coordinates, trapped count, medical urgency flags, and situational notes directly to the Central Incident Registry.
  - **Shelter Directory:** Proximity-sorted relief camps with live occupancy counters (e.g. MIT World Peace Centre, Balewadi Sports Complex).
  - **One-Tap Emergency Dials:** 112 (National Emergency), 1077 (Pune Disaster Control), 108 (Ambulance), 101 (Fire).

### Role 2: Police Tactical Mobile Application (`/api/v1/mobile/police/*`)
- **Primary Need:** Traffic regulation, perimeter enforcement, crowd panic management.
- **Key Backend Capabilities:**
  - **Sector Command API:** Real-time task count (Pending, In Progress, Completed).
  - **Crowd Surge Hotspots:** Pune locations (Kothrud Stand, Paud Phata, Deccan Gymkhana, Swargate) showing density percentage, headcount, and trend (Rising/Dispersing).
  - **Green Evacuation Corridors:** Active emergency corridors (Paud Road -> Chandani Chowk Bypass) reserved exclusively for NDRF and medical convoys.
  - **Road Closure Alerts:** Real-time road blockage alerts (Karve Road Metro girder collapse) preventing secondary accidents.
  - **Tactical Task Lifecycle:** Stepper allowing officers to acknowledge assigned tasks (`IN_PROGRESS`) and report field resolution (`COMPLETED`).

### Role 3: Rescue Team Tactical Mobile Application (`/api/v1/mobile/rescue/*`)
- **Primary Need:** Victim extrication, hazard reconnaissance, safe ingress routing.
- **Key Backend Capabilities:**
  - **Mission Operations API:** Live counters for trapped victims, extricated evacuees, and active strike missions.
  - **Tactical Route Guidance:** Categorized into:
    - *Recommended Primary Corridor:* Fast, structurally safe, police-cleared.
    - *Alternate Backup Corridor:* Passable but slower or waterlogged.
    - *Blocked / Impassable Corridor:* Marked with red hazard perimeter.
  - **Mission Stepper Lifecycle:**
    - Step 1: `ASSIGNED` -> Officer sends `RESPONDING`
    - Step 2: `RESPONDING` -> Team travels along safe corridor -> Officer sends `ARRIVED`
    - Step 3: `ARRIVED` -> Team conducts breach & search -> Officer inputs victim count saved -> sends `COMPLETED`
    - Step 4: `COMPLETED` -> Victims transferred to medical triage.

---

## 5. Live Jury Demonstration Protocol (5-Minute Script)

Follow this precise sequence to demonstrate the entire platform to judges and evaluators during the Smart India Hackathon:

### Preparation (T - 1 Minute)
1. Display 1 (Main Screen): `http://localhost:3000/demo-protocol` (Native Desktop Demo Control Center).
2. Display 2 (Command Center): `http://localhost:3000/state` (Maharashtra SEOC) and `http://localhost:3000/district/pune` (Pune DEOC).
3. External Mobile / API Terminal: Connected via external mobile device or test harness to `http://localhost:8000/api/v1/mobile/*`.

### Act 1: The Incident Strikes (Minute 0:00 - 1:00)
- **Presenter:** *"Respected judges, we will now simulate a real-world multi-agency response to a major 5.8 magnitude earthquake in Kothrud, Pune."*
- **Action:** In `/demo-protocol`, select preset **Pune Kothrud Structural Earthquake** and click **[ START DEMO PROTOCOL ]**.
- **Observation:**
  - State Command Center (`/state`) and Pune DEOC (`/district/pune`) immediately register active incident `INC-DEMO-KOT-...`.
  - The Event Timeline records incident initiation.
  - External mobile WebSocket feeds broadcast active alerts to connected devices.

### Act 2: Civilian Safety & Emergency SOS (Minute 1:00 - 2:00)
- **Presenter:** *"A resident in Kothrud receives the official government alert and transmits an emergency SOS distress signal."*
- **Action:** External mobile client or test API dispatches SOS (`POST /api/v1/mobile/citizen/sos`).
- **Observation:**
  - In `/demo-protocol`, the "Active Citizen SOS" counter ticks from 0 to 1!
  - The Protocol Event Stream records civilian distress call.

### Act 3: Police Green Corridor & Crowd Control (Minute 2:00 - 3:15)
- **Presenter:** *"Simultaneously, Pune Traffic and Law Enforcement receive and execute tactical crowd cordoning tasks."*
- **Action:** Police officer marks task `IN_PROGRESS` and then `COMPLETED` (`POST /api/v1/mobile/police/tasks/{id}/status`).
- **Observation:** In `/demo-protocol`, the Police Tasks counter increments to `1 / 4`.

### Act 4: NDRF Tactical Rescue & Extrication (Minute 3:15 - 4:15)
- **Presenter:** *"Now let's examine the NDRF Search and Rescue team executing safe-route extrication."*
- **Action:** Rescue unit marks mission `RESPONDING` -> `ARRIVED` -> `COMPLETED` with 15 extricated victims.
- **Observation:**
  - The Extricated counter increments to 15.
  - In `/demo-protocol`, "Rescue Missions Done" increments to `1 / 2`.

### Act 5: Disaster Copilot & Clean Reset (Minute 4:15 - 5:00)
- **Presenter:** *"Finally, executive commanders can ask the AI Disaster Copilot about the active scenario, then reset with zero side effects."*
- **Action 1:** In Copilot query: *"What is happening in Kothrud?"* -> Copilot responds with the exact active demo metrics and rescue status.
- **Action 2:** In `/demo-protocol`, click **[ RESET SIMULATION ]**.
- **Observation:**
  - All simulated incidents, tasks, missions, and SOS alerts are cleanly wiped.
  - SEOC and DEOC return to pristine baseline.
  - Zero orphan records remain in PostgreSQL.

---

## 6. Verification Checklist

- [x] All 4 preset scenarios load valid configuration parameters.
- [x] Central incident created in Maharashtra Incident Registry on demo start.
- [x] Citizen safe and SOS workflows persist to backend database and update metrics.
- [x] Police task lifecycle transitions (`ASSIGNED` -> `IN_PROGRESS` -> `COMPLETED`).
- [x] Rescue mission lifecycle transitions (`ASSIGNED` -> `RESPONDING` -> `ARRIVED` -> `COMPLETED`).
- [x] Disaster Copilot tool retrieves active scenario status in both English and Marathi.
- [x] WebSocket streams broadcast role-targeted events with automated polling fallback.
- [x] Reset endpoint atomically cleans memory and database state.
- [x] Full automated test suite passes (`tests/test_pune_multi_role_demo.py`).
- [x] Next.js frontend builds with zero TypeScript errors.
