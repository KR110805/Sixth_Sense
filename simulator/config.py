import os

MQTT_BROKER = os.getenv("MQTT_HOST", "localhost")
MQTT_PORT = int(os.getenv("MQTT_PORT", 1883))
MQTT_TOPIC = "ner/sensors/telemetry"
CLIENT_ID = "python_simulator"

# Simulated NER Sensor Nodes
SENSORS = [
    {"id": "NODE-GHY-01", "lat": 26.1445, "lon": 91.7362, "desc": "Guwahati Reference"},
    {"id": "NODE-SLG-02", "lat": 25.5788, "lon": 91.8933, "desc": "Shillong Slope"},
    {"id": "NODE-TWA-03", "lat": 27.5861, "lon": 91.8694, "desc": "Tawang High-Altitude"},
]
