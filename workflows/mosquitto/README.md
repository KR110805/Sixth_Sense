# SIH26001 — Mosquitto MQTT Broker

## Role
Eclipse Mosquitto serves as the MQTT message broker for sensor telemetry in the SIH26001 pipeline.

## Active Topic

| Topic | Purpose | Phase |
|---|---|---|
| `ner/sensors/telemetry` | Primary sensor telemetry ingestion | Phase 2 (Active) |

## Future Topics (Not Yet Implemented)

| Topic | Purpose | Phase |
|---|---|---|
| `ner/sensors/health` | Sensor node health/heartbeat | Phase 3 |
| `ner/alerts/broadcast` | Alert dissemination | Phase 4 |
| `ner/sensors/config` | Remote sensor configuration | Phase 5 |

## Development Configuration
- **Port**: 1883 (no TLS)
- **Authentication**: Disabled (`allow_anonymous true`)
- **Persistence**: Disabled

> **WARNING**: This configuration is for local development only. Production deployments must enable TLS, password authentication, and topic ACLs.

## Testing
```bash
# Subscribe to telemetry (in a separate terminal)
mosquitto_sub -h localhost -p 1883 -t "ner/sensors/telemetry"

# Publish a test message
mosquitto_pub -h localhost -p 1883 -t "ner/sensors/telemetry" -m '{"sensor_id":"TEST-001","timestamp":"2026-01-01T00:00:00Z","latitude":27.33,"longitude":88.60,"source":"test"}'
```
