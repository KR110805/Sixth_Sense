import argparse
import json
import time
import paho.mqtt.client as mqtt

from config import MQTT_BROKER, MQTT_PORT, MQTT_TOPIC, CLIENT_ID, SENSORS
from scenarios import ScenarioGenerator

def on_connect(client, userdata, flags, rc, properties=None):
    if rc == 0:
        print(f"✅ Connected to MQTT Broker at {MQTT_BROKER}:{MQTT_PORT}")
    else:
        print(f"❌ Failed to connect, return code {rc}")

def run_simulator(scenario: str, interval: float, sensor_failure: bool):
    print(f"🚀 Starting SIH26001 Sensor Simulator")
    print(f"   Scenario: {scenario.upper()}")
    print(f"   Interval: {interval}s")
    
    client = mqtt.Client(client_id=CLIENT_ID, protocol=mqtt.MQTTv5)
    client.on_connect = on_connect
    
    try:
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        client.loop_start()
    except Exception as e:
        print(f"❌ Could not connect to MQTT Broker: {e}")
        return

    generator = ScenarioGenerator(scenario, sensor_failure)
    
    try:
        while True:
            for sensor in SENSORS:
                reading = generator.generate(sensor)
                payload = reading.model_dump_json()
                
                client.publish(MQTT_TOPIC, payload, qos=1)
                print(f"📡 Published: {sensor['id']} -> {payload[:60]}...")
            
            time.sleep(interval)
            
    except KeyboardInterrupt:
        print("\n🛑 Stopping simulator")
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="SIH26001 Sensor Telemetry Simulator")
    parser.add_argument("--scenario", type=str, default="normal", choices=["normal", "heavy_rain", "slope_instability", "landslide_event"], help="Simulation scenario")
    parser.add_argument("--interval", type=float, default=2.0, help="Publish interval in seconds")
    parser.add_argument("--sensor-failure", action="store_true", help="Randomly simulate sensor dropouts")
    
    args = parser.parse_args()
    run_simulator(args.scenario, args.interval, args.sensor_failure)
