# SIH26001 — Workflows & Integrations (Planned Phase 2/3)

> **Phase 1 Status**: Architectural placeholder. No active Node-RED or n8n workflow runtimes are started during Phase 1.

## Role of Workflows
- **Node-RED (Planned Phase 2)**:
  - Serves as an edge/gateway protocol transformer (MQTT, Modbus, HTTP) and payload buffer.
  - Formats raw hardware frames into standard SIH26001 telemetry JSON before dispatching to the backend REST API.
  - **Decoupling Guarantee**: Node-RED is strictly an upstream feeder or sidecar integration; the FastAPI backend does NOT maintain any internal dependency or direct programmatic coupling to Node-RED.
- **n8n (Planned Phase 3/4)**:
  - Dispatches early-warning alerts across multi-channel notification pathways:
    - SMS alerts (CDAC / CAP / Twilio)
    - Webhook events for district emergency operations centers (EOC)
    - Multilingual broadcast templates (Assamese, Bengali, Bodo, Hindi, English, etc.)
