# SIH26001 — ESP32 Physical WiFi Alarm Unit (Prototype)

> **IMPORTANT DISCLAIMER**  
> This device is a **prototype demonstration unit** built specifically for the **Smart India Hackathon 2026** live jury evaluation.  
> It is **NOT** a certified, field-deployed government or military disaster warning device.

---

## 1. Overview & Architecture

When the SIH26001 Multi-Source Risk Engine escalates risk to `HIGH` or `CRITICAL`, the backend dispatches an MQTT alert payload to Mosquitto topic `ner/alerts/{severity}`. The physical ESP32 alarm unit connects to the local WiFi, subscribes to this topic, and physically alerts responders via LEDs and an active acoustic buzzer.

```
┌─────────────────────────┐          ┌──────────────────────┐          ┌───────────────────────┐
│ FastAPI Alert Service   │ ───────> │ Eclipse Mosquitto    │ ───────> │ ESP32 WiFi Alarm      │
│ (Triggers HIGH/CRITICAL)│ MQTT:1883│ ner/alerts/{severity}│          │ (Buzzer + LEDs + Btn) │
└─────────────────────────┘          └──────────────────────┘          └───────────────────────┘
                                                 ▲                                 │
                                                 │       ner/alerts/ack            │
                                                 └─────────────────────────────────┘
                                                    (Hardware Pushbutton Ack)
```

---

## 2. Hardware Bill of Materials (BOM)

| Item | Quantity | Description |
|---|---|---|
| **ESP32 NodeMCU DevKit V1** | 1 | 30-pin or 38-pin dual-core 2.4 GHz WiFi board |
| **Active 5V/3.3V Buzzer** | 1 | High-decibel piezo buzzer |
| **Green 5mm LED** | 1 | Normal / Low risk indicator |
| **Yellow 5mm LED** | 1 | Moderate risk indicator |
| **Red 5mm LED** | 1 | High / Critical alarm indicator |
| **220Ω Resistors** | 3 | Current limiting for LEDs |
| **Tactile Pushbutton** | 1 | Mute / Hardware Acknowledge button |
| **Half-Size Breadboard** | 1 | Prototyping base |
| **Jumper Wires** | ~10 | Male-to-Male Dupont wires |

---

## 3. Wiring Pinout Diagram

```
                 ┌───────────────────────────┐
                 │       ESP32 DevKit        │
                 │                           │
  [GND] ─────────┤ GND                       │
                 │                           │
  [220Ω] ────────┤ GPIO 18 ──> [ + Green LED │ (LOW Risk)
                 │                           │
  [220Ω] ────────┤ GPIO 19 ──> [ + Yellow LED│ (MODERATE Risk)
                 │                           │
  [220Ω] ────────┤ GPIO 21 ──> [ + Red LED   │ (HIGH/CRITICAL Alert)
                 │                           │
                 │ GPIO 22 ──> [ + Buzzer ]  │ (Acoustic Siren)
                 │                           │
  [GND] ─────────┤ Pushbutton ─> GPIO 23     │ (Mute / Acknowledge)
                 └───────────────────────────┘
```

---

## 4. Behavior Matrix

| Risk Level | Green LED | Yellow LED | Red LED | Buzzer Pattern | Dashboard State |
|---|---|---|---|---|---|
| **LOW / IDLE** | **ON** | OFF | OFF | OFF | Idle / Monitoring |
| **MODERATE** | OFF | **ON** | OFF | OFF | Caution Advisory |
| **HIGH** | OFF | OFF | **ON** | Intermittent (200ms Beep / 600ms Silence) | Orange Warning |
| **CRITICAL** | OFF | OFF | **FLASHING** | Rapid Continuous Siren (120ms Beep / 80ms Silence) | Red Emergency |
| **ACK / MUTE** | Retains Level | Retains Level | Retains Level | **SILENCED** | Acknowledged |

---

## 5. MQTT Topic Specification

- **Alert Ingress:** `ner/alerts/#` (Payload format: JSON with `alert_id`, `severity`, `risk_score`, `message`, `affected_infrastructure`)
- **Acknowledge:** `ner/alerts/ack` (Published when button on GPIO 23 is pressed; also listened to for remote dashboard mutes)
- **Heartbeat:** `ner/alarms/heartbeat` (Published every 10 seconds to indicate online status to the dashboard)
