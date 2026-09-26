# SIXTH SENSE — DEMO DEPLOYMENT & OPERATIONAL RUNBOOK
## Step-by-Step Launch Instructions, Port Matrix, Health Checks & Offline Resilience

**Project Identifier:** SIH26001  
**Operating Environment:** macOS / Linux / Windows WSL2  
**Target Release:** Grand Finale Evaluation & Live Demonstration  
**Document Version:** 1.0 (Release Freeze Verified)

---

## 1. System Port & Service Matrix

| Service | Port | Protocol | Health Check URL | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend Web** | `3000` | HTTP / Next.js 15 | `http://localhost:3000` | State Command, DEOC & Mobile Hub |
| **Backend API** | `8000` | HTTP / FastAPI | `http://localhost:8000/health` | Multi-hazard core services & API docs |
| **WebSocket Hub** | `8000` | WS / WSS | `ws://localhost:8000/ws/demo` | Live telemetry & multi-role sync |
| **PostgreSQL / PostGIS** | `5432` | TCP / SQL | `pg_isready -h localhost -p 5432` | Geodatabase container (`sih26001_db`) |
| **Mosquitto MQTT** | `1883` | TCP / MQTT | `mosquitto_sub -t test` | IoT sensor ingest (`sih26001_mosquitto`) |
| **Node-RED Engine** | `1880` | HTTP / Flow | `http://localhost:1880` | Telemetry ETL pipeline (`sih26001_nodered`) |

---

## 2. Quick-Start Deployment (3 Steps)

### Step 1: Launch Infrastructure Containers
Ensure Docker Desktop or Docker Engine is active.
```bash
docker-compose up -d
```
Verify container status:
```bash
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```
*Expected: `sih26001_db` (healthy, 5432), `sih26001_mosquitto` (1883), `sih26001_nodered` (1880).*

---

### Step 2: Launch Backend API Server
Activate Python virtual environment and launch FastAPI server:
```bash
cd backend
source .venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
Verify backend health:
```bash
curl -s http://localhost:8000/health | jq .
```
*Expected output: `{"status": "ok", "app": "sih26001-backend", ...}`*

---

### Step 3: Launch Next.js Frontend
In a new terminal window:
```bash
cd frontend
npm run dev -- --port 3000
```
Open your browser at:
`http://localhost:3000`

---

## 3. Dedicated Access URLs & API Endpoints

### Web Command Center Interfaces
- **Demo Protocol Control Center:**
  `http://localhost:3000/demo-protocol` (Desktop Command Center for scenario orchestration)
- **Maharashtra State SEOC:**
  `http://localhost:3000/state`
- **Pune District DEOC:**
  `http://localhost:3000/district/pune`
- **Disaster Scenario Lab:**
  `http://localhost:3000/scenario-lab`

### External Mobile Application Integration Endpoints (Backend API)
- **Citizen Safety & SOS Endpoints:**
  `http://localhost:8000/api/v1/mobile/citizen/*`
- **Police Tactical Response Endpoints:**
  `http://localhost:8000/api/v1/mobile/police/*`
- **Rescue Team Missions & Corridors:**
  `http://localhost:8000/api/v1/mobile/rescue/*`
- **Role-Filtered WebSocket Streams:**
  `ws://localhost:8000/ws/mobile/{role}` (`citizen`, `police`, `rescue`)

> **Note on Mobile Dashboard Rollback:** Mobile web dashboards have been intentionally rolled back from the frontend repository to maintain the single, official SIXTH SENSE Command Center theme (`#F5F6F8`). Frontline mobile clients integrate externally via the above secured endpoints.

---

## 4. Offline Resilience & Fault Tolerance Guarantees

1. **Database Fallback:**
   If PostgreSQL container is offline or stops responding during a live presentation, `MaharashtraService` and `DemoProtocolService` automatically fall back to the in-memory registry without throwing connection exceptions or crashing the API.
2. **WebSocket Fallback:**
   If client browsers are behind enterprise proxies or firewalls that disallow persistent WebSockets, the frontend client automatically activates a 3-second REST polling fallback loop.
3. **Pristine State Recovery:**
   If a drill is interrupted or needs to be re-run from scratch, pressing **[ RESET SIMULATION ]** in the Demo Control Center (`/demo-protocol`) completely wipes simulated entities and restores the baseline without requiring a container restart.

---

## 5. Verification Commands

Run backend automated verification:
```bash
backend/.venv/bin/pytest tests/test_pune_multi_role_demo.py -v
```
Run frontend build verification:
```bash
cd frontend && npm run build
```
Verify database schema migration:
```bash
docker exec -i sih26001_db psql -U postgres -d sih26001 -c "\dt demo_*"
```

---

## 6. Troubleshooting & Recovery

### Issue: Port 8000 or 3000 already in use
```bash
# Find and terminate process on port 8000
lsof -ti :8000 | xargs kill -9

# Find and terminate process on port 3000
lsof -ti :3000 | xargs kill -9
```

### Issue: Reset simulation state via curl
```bash
curl -X POST http://localhost:8000/api/v1/demo/reset
```

### Issue: Database schema missing tables
```bash
docker exec -i sih26001_db psql -U postgres -d sih26001 < backend/db/migrations/005_create_demo_protocol_tables.sql
```
