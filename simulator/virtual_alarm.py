import argparse
import json
import os
import sys
import time
import threading
import paho.mqtt.client as mqtt

BROKER = os.getenv("MQTT_BROKER", "localhost")
PORT = int(os.getenv("MQTT_PORT", "1883"))
CLIENT_ID = "virtual-esp32-alarm-fallback"

# ANSI Color Codes
CLR_RESET = "\033[0m"
CLR_RED = "\033[1;31m"
CLR_YELLOW = "\033[1;33m"
CLR_GREEN = "\033[1;32m"
CLR_CYAN = "\033[1;36m"
CLR_BG_RED = "\033[41;1;37m"
CLR_BG_YELLOW = "\033[43;1;30m"


class VirtualAlarm:
    def __init__(self, broker: str, port: int, enable_bell: bool = False):
        self.broker = broker
        self.port = port
        self.enable_bell = enable_bell
        
        self.state = "IDLE"  # IDLE, NORMAL, WARNING, HIGH_ALERT, CRITICAL_ALARM
        self.is_muted = False
        self.active_alert = None
        self.running = True

        self.client = mqtt.Client(
            callback_api_version=mqtt.CallbackAPIVersion.VERSION2,
            client_id=CLIENT_ID,
            protocol=mqtt.MQTTv5,
        )
        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message

    def on_connect(self, client, userdata, flags, rc, properties=None):
        if rc == 0:
            print(f"{CLR_GREEN}✅ Connected to Mosquitto Broker at {self.broker}:{self.port}{CLR_RESET}")
            print(f"{CLR_CYAN}📡 Subscribed to topics: ner/alerts/# and ner/alerts/ack{CLR_RESET}")
            client.subscribe("ner/alerts/#", qos=1)
            client.subscribe("ner/alerts/ack", qos=1)
        else:
            print(f"{CLR_RED}❌ Failed to connect to broker, return code {rc}{CLR_RESET}")

    def on_message(self, client, userdata, msg):
        topic = msg.topic
        try:
            payload = json.loads(msg.payload.decode("utf-8"))
        except Exception:
            return

        if topic == "ner/alerts/ack":
            self.is_muted = True
            print(f"\n{CLR_CYAN}🔔 [VIRTUAL ALARM ACKNOWLEDGE] Received mute signal: {payload.get('alert_id')}{CLR_RESET}")
            print(f"   Buzzer SILENCED. Active state maintained until next alert.\n")
            return

        # Alert received
        sev = payload.get("severity", "LOW").upper()
        self.is_muted = False
        self.active_alert = payload

        if sev == "CRITICAL":
            self.state = "CRITICAL_ALARM"
            print("\n" + "=" * 60)
            print(f"{CLR_BG_RED} 🚨🚨 [CRITICAL ALARM ACTIVATED — RAPID SIREN + RED FLASH] 🚨🚨 {CLR_RESET}")
            print(f"{CLR_RED}Risk Score: {payload.get('risk_score', 0)}/100 | Alert ID: {payload.get('alert_id')}{CLR_RESET}")
            print(f"Message: {payload.get('message')}")
            print(f"Affected Zones: {', '.join(payload.get('affected_infrastructure', []))}")
            print(f"SOP Advisory: {payload.get('recommended_response')}")
            print("=" * 60 + "\n")
            if self.enable_bell:
                sys.stdout.write("\a\a\a")
                sys.stdout.flush()

        elif sev == "HIGH":
            self.state = "HIGH_ALERT"
            print("\n" + "-" * 55)
            print(f"{CLR_BG_YELLOW} ⚠️ [HIGH ALERT ACTIVATED — INTERMITTENT BEEP + RED LED] ⚠️ {CLR_RESET}")
            print(f"{CLR_YELLOW}Risk Score: {payload.get('risk_score', 0)}/100 | Alert ID: {payload.get('alert_id')}{CLR_RESET}")
            print(f"Message: {payload.get('message')}")
            print(f"Affected Zones: {', '.join(payload.get('affected_infrastructure', []))}")
            print(f"SOP Advisory: {payload.get('recommended_response')}")
            print("-" * 55 + "\n")
            if self.enable_bell:
                sys.stdout.write("\a")
                sys.stdout.flush()

        elif sev == "MODERATE":
            self.state = "WARNING"
            print(f"{CLR_YELLOW}🟡 [VIRTUAL ALARM] MODERATE Risk. Yellow LED ON.{CLR_RESET}")
        else:
            self.state = "NORMAL"
            print(f"{CLR_GREEN}🟢 [VIRTUAL ALARM] LOW Risk. Green LED ON.{CLR_RESET}")

    def heartbeat_loop(self):
        """Sends periodic heartbeat to backend so dashboard recognizes virtual alarm as active."""
        while self.running:
            if self.client.is_connected():
                hb = {
                    "device_id": CLIENT_ID,
                    "device_type": "virtual_alarm_fallback",
                    "status": "ONLINE",
                    "current_state": self.state,
                    "is_muted": self.is_muted,
                    "timestamp": time.time(),
                }
                try:
                    self.client.publish("ner/alarms/virtual_status", json.dumps(hb), qos=1)
                except Exception:
                    pass
            time.sleep(4.0)

    def start(self):
        print(f"\n=======================================================")
        print(f"   SIH26001 VIRTUAL ALARM FALLBACK SIMULATOR")
        print(f"   Replaces physical ESP32 when hardware is not connected")
        print(f"=======================================================\n")
        
        hb_thread = threading.Thread(target=self.heartbeat_loop, daemon=True)
        hb_thread.start()

        try:
            self.client.connect(self.broker, self.port, keepalive=60)
            self.client.loop_forever()
        except KeyboardInterrupt:
            print("\n🛑 Stopping Virtual Alarm simulator.")
            self.running = False
            self.client.disconnect()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="SIH26001 Virtual Alarm Fallback Simulator")
    parser.add_argument("--broker", default=BROKER, help="Mosquitto broker host")
    parser.add_argument("--port", type=int, default=PORT, help="Mosquitto broker port")
    parser.add_argument("--bell", action="store_true", help="Emit terminal bell sound on alerts")
    args = parser.parse_args()

    alarm = VirtualAlarm(args.broker, args.port, args.bell)
    alarm.start()
