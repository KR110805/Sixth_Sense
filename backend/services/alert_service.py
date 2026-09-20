import json
import os
import time
import logging
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
import paho.mqtt.client as mqtt

from schemas.alert import (
    AlertPayload,
    AlertAcknowledgeRequest,
    AlertAcknowledgeResponse,
    AlarmStatusResponse,
)

logger = logging.getLogger(__name__)

MQTT_BROKER = os.getenv("MQTT_BROKER") or os.getenv("MQTT_HOST") or "localhost"
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
CLIENT_ID = "sih26001-alert-service"


class AlertService:
    def __init__(self):
        self.active_alert: Optional[AlertPayload] = None
        self.recent_alerts: List[AlertPayload] = []
        self.current_alarm_state: str = "IDLE"  # IDLE, NORMAL, WARNING, HIGH_ALERT, CRITICAL_ALARM
        self.is_muted: bool = False
        self.recent_mqtt_topic: Optional[str] = None
        self.fcm_dispatched_alert_ids: set = set()
        
        # Hardware tracking
        self.physical_esp32_last_seen: Optional[float] = None
        self.virtual_alarm_last_seen: Optional[float] = None
        
        # MQTT Client
        self.client: Optional[mqtt.Client] = None
        self._connected: bool = False
        self._init_mqtt()

    def _init_mqtt(self):
        try:
            # Using MQTTv5 protocol
            self.client = mqtt.Client(
                callback_api_version=mqtt.CallbackAPIVersion.VERSION2,
                client_id=CLIENT_ID,
                protocol=mqtt.MQTTv5,
            )
            self.client.on_connect = self._on_connect
            self.client.on_message = self._on_message
            self.client.on_disconnect = self._on_disconnect
            
            # Start loop
            self.client.connect_async(MQTT_BROKER, MQTT_PORT, keepalive=60)
            self.client.loop_start()
            logger.info(f"Connecting AlertService MQTT client to {MQTT_BROKER}:{MQTT_PORT}...")
        except Exception as e:
            logger.warning(f"Could not connect AlertService to MQTT Broker: {e}")

    def _on_connect(self, client, userdata, flags, rc, properties=None):
        if rc == 0:
            self._connected = True
            logger.info("AlertService connected to Mosquitto MQTT broker.")
            # Subscribe to alarm heartbeats and acknowledgments
            client.subscribe("ner/alarms/heartbeat", qos=1)
            client.subscribe("ner/alarms/virtual_status", qos=1)
            client.subscribe("ner/alerts/ack", qos=1)
        else:
            self._connected = False
            logger.warning(f"AlertService MQTT connection failed with return code {rc}")

    def _on_disconnect(self, client, userdata, flags, rc, properties=None):
        self._connected = False
        logger.warning(f"AlertService disconnected from MQTT broker (rc: {rc})")

    def _on_message(self, client, userdata, msg):
        try:
            topic = msg.topic
            payload = json.loads(msg.payload.decode("utf-8"))
            now = time.time()

            if topic == "ner/alarms/heartbeat":
                # Heartbeat from physical ESP32 prototype
                self.physical_esp32_last_seen = now
                logger.info(f"Received physical ESP32 heartbeat: {payload}")

            elif topic == "ner/alarms/virtual_status":
                # Heartbeat from Virtual Alarm simulator
                self.virtual_alarm_last_seen = now

            elif topic == "ner/alerts/ack":
                # External hardware acknowledge button pressed
                alert_id = payload.get("alert_id")
                if self.active_alert and (not alert_id or self.active_alert.alert_id == alert_id):
                    self.is_muted = True
                    logger.info(f"Alarm muted via MQTT ack: {payload}")
        except Exception as e:
            logger.error(f"Error handling MQTT message in AlertService: {e}")

    def dispatch_alert(self, alert: AlertPayload) -> bool:
        """Dispatches an alert to Mosquitto on topic ner/alerts/{severity} and updates local state."""
        # Check if the alert is expired before dispatching
        if alert and alert.expires_at:
            try:
                exp_dt = datetime.fromisoformat(alert.expires_at.replace("Z", "+00:00"))
                if exp_dt <= datetime.now(timezone.utc):
                    logger.warning(
                        f"Alert {alert.alert_id} is expired (expires_at={alert.expires_at}); "
                        "skipping MQTT and FCM dispatch."
                    )
                    return False
            except Exception as parse_err:
                logger.warning(f"Could not parse expires_at '{alert.expires_at}': {parse_err}")

        self.active_alert = alert
        self.is_muted = False
        self.recent_alerts.insert(0, alert)
        self.recent_alerts = self.recent_alerts[:50]  # keep last 50
        
        # Determine alarm state
        if alert.severity == "CRITICAL":
            self.current_alarm_state = "CRITICAL_ALARM"
        elif alert.severity == "HIGH":
            self.current_alarm_state = "HIGH_ALERT"
        elif alert.severity == "MODERATE":
            self.current_alarm_state = "WARNING"
        else:
            self.current_alarm_state = "NORMAL"

        topic = f"ner/alerts/{alert.severity}"
        self.recent_mqtt_topic = topic

        # Publish over MQTT (preserved exactly as-is)
        mqtt_success = False
        if self.client and self._connected:
            try:
                payload_json = alert.model_dump_json()
                self.client.publish(topic, payload_json, qos=1)
                self.client.publish("ner/alerts/all", payload_json, qos=1)
                logger.info(f"Published alert to MQTT topic {topic}: {alert.alert_id}")
                mqtt_success = True
            except Exception as e:
                logger.error(f"Failed to publish alert to MQTT: {e}")
                mqtt_success = False
        else:
            logger.warning(f"MQTT client not connected; alert {alert.alert_id} stored in memory only.")
            mqtt_success = False

        # Additional delivery channel: FCM data-only alert trigger
        # Invoked after the alert is registered in local state / MQTT dispatch logic.
        # FCM push rules:
        # 1. Alert must have an alert_id
        # 2. Alert must be ACTIVE (not RESOLVED, EXPIRED, etc.)
        # 3. Alert must not already have been dispatched to FCM (deduplication)
        # 4. FCM failures must NEVER fail alert dispatch or crash the backend.
        alert_id = getattr(alert, "alert_id", None)
        alert_status = getattr(alert, "status", "ACTIVE")
        if alert_id and alert_status == "ACTIVE" and alert_id not in self.fcm_dispatched_alert_ids:
            logger.info(f"[FCM_DISPATCH] alert_id={alert_id} severity={alert.severity} location={alert.location}")
            try:
                from services.fcm_dispatcher import fcm_dispatcher
                sent = fcm_dispatcher.dispatch_fcm_alert(alert_id)
                if sent:
                    self.fcm_dispatched_alert_ids.add(alert_id)
            except Exception as fcm_err:
                logger.warning(f"FCM alert dispatch attempt encountered error: {fcm_err}")
        elif alert_id in self.fcm_dispatched_alert_ids:
            logger.info(f"Alert {alert_id} already dispatched to FCM; skipping duplicate push.")
        elif alert_status != "ACTIVE":
            logger.info(f"Alert {alert_id} has status '{alert_status}'; skipping FCM push.")

        return mqtt_success

    def acknowledge_alert(self, request: AlertAcknowledgeRequest) -> AlertAcknowledgeResponse:
        """Acknowledges an active alert and publishes ack packet to MQTT."""
        self.is_muted = True
        ack_time = datetime.now(timezone.utc).isoformat()
        
        # Mark in-memory alert payloads as acknowledged
        if self.active_alert and (not request.alert_id or self.active_alert.alert_id == request.alert_id):
            self.active_alert.acknowledged = True
            self.active_alert.acknowledged_by = request.acknowledged_by
            self.active_alert.acknowledged_at = ack_time
            
        for a in self.recent_alerts:
            if not request.alert_id or a.alert_id == request.alert_id:
                a.acknowledged = True
                a.acknowledged_by = request.acknowledged_by
                a.acknowledged_at = ack_time

        ack_payload = {
            "alert_id": request.alert_id,
            "acknowledged_by": request.acknowledged_by,
            "timestamp": ack_time,
            "notes": request.notes or "Acknowledged by operator",
        }

        mqtt_sent = False
        if self.client and self._connected:
            try:
                self.client.publish("ner/alerts/ack", json.dumps(ack_payload), qos=1)
                mqtt_sent = True
                logger.info(f"Published ack to ner/alerts/ack for {request.alert_id}")
            except Exception as e:
                logger.error(f"Failed to publish ack to MQTT: {e}")

        return AlertAcknowledgeResponse(
            alert_id=request.alert_id,
            status="ACKNOWLEDGED",
            timestamp=ack_time,
            mqtt_published=mqtt_sent,
        )

    def silence_alarm(self) -> Dict[str, Any]:
        """Silences the audio siren/buzzer without marking the alert as acknowledged."""
        self.is_muted = True
        logger.info("Alarm audio silenced by operator.")
        if self.client and self._connected:
            try:
                self.client.publish("ner/alarms/silence", json.dumps({"action": "SILENCE", "timestamp": datetime.now(timezone.utc).isoformat()}), qos=1)
            except Exception as e:
                logger.error(f"Failed to publish silence to MQTT: {e}")
        return {
            "status": "SILENCED",
            "is_muted": True,
            "alarm_state": self.current_alarm_state,
            "active_alert_id": self.active_alert.alert_id if self.active_alert else None,
        }

    def get_status(self) -> AlarmStatusResponse:
        now = time.time()
        # Physical ESP32 considered connected if seen within 15 seconds
        physical_connected = (
            self.physical_esp32_last_seen is not None
            and (now - self.physical_esp32_last_seen) < 15.0
        )
        # Virtual alarm considered active if seen within 15 seconds
        virtual_active = (
            self.virtual_alarm_last_seen is not None
            and (now - self.virtual_alarm_last_seen) < 15.0
        )

        last_seen_str = None
        if self.physical_esp32_last_seen:
            last_seen_str = datetime.fromtimestamp(
                self.physical_esp32_last_seen, tz=timezone.utc
            ).isoformat()

        return AlarmStatusResponse(
            virtual_alarm_active=virtual_active,
            physical_esp32_connected=physical_connected,
            physical_esp32_last_seen=last_seen_str,
            current_alarm_state=self.current_alarm_state,
            is_muted=self.is_muted,
            active_alert=self.active_alert,
            recent_mqtt_topic=self.recent_mqtt_topic,
        )

    def get_alarm_status(self) -> Dict[str, Any]:
        return self.get_status().model_dump()

    def get_recent_alerts(self) -> List[AlertPayload]:
        return self.recent_alerts


alert_service = AlertService()

