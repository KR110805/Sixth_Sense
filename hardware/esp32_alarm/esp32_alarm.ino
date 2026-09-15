/*
  =============================================================================
  SIH26001 — AI-Based Early Warning & Landslide Risk Monitoring System in NER
  PHYSICAL WIFI ALARM PROTOTYPE (ESP32 FIRMWARE)
  =============================================================================

  DISCLAIMER:
  This device is a prototype demonstration unit designed specifically for
  Smart India Hackathon 2026 panel demonstration. It is NOT a field-deployed
  government or military disaster warning device.

  HARDWARE CONNECTIONS (ESP32 DevKit V1):
  - GPIO 18 -> Green LED (LOW Risk Indicator) [via 220 Ohm Resistor]
  - GPIO 19 -> Yellow LED (MODERATE Risk Indicator) [via 220 Ohm Resistor]
  - GPIO 21 -> Red LED (HIGH / CRITICAL Alarm Indicator) [via 220 Ohm Resistor]
  - GPIO 22 -> Active Buzzer positive pin (GND to ground)
  - GPIO 23 -> Pushbutton (to GND with internal INPUT_PULLUP) for Mute/Ack

  MQTT PROTOCOL:
  - Subscribes to:
      * ner/alerts/#    (Receives HIGH & CRITICAL alerts)
      * ner/alerts/ack  (Receives remote/dashboard mute acknowledgments)
  - Publishes to:
      * ner/alarms/heartbeat (Every 10s: device status & RSSI)
      * ner/alerts/ack       (When physical pushbutton pressed)
  =============================================================================
*/

#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

// --- Configuration (Update for your WiFi network) ---
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Mosquitto Broker Host IP (Use the IP address of the machine running Docker)
const char* MQTT_SERVER   = "192.168.1.36"; 
const int   MQTT_PORT     = 1883;
const char* CLIENT_ID     = "ESP32-SIH26001-ALARM-01";

// Pin Assignments
const int PIN_LED_GREEN  = 18;
const int PIN_LED_YELLOW = 19;
const int PIN_LED_RED    = 21;
const int PIN_BUZZER     = 22;
const int PIN_BTN_ACK    = 23;

// Alarm State Variables
enum AlarmSeverity { SEV_IDLE, SEV_LOW, SEV_MODERATE, SEV_HIGH, SEV_CRITICAL };
volatile AlarmSeverity currentSeverity = SEV_IDLE;
volatile bool isMuted = false;
String lastAlertId = "";

WiFiClient espClient;
PubSubClient mqttClient(espClient);

unsigned long lastHeartbeat = 0;
const unsigned long HEARTBEAT_INTERVAL = 10000; // 10 seconds

// Button Debouncing
int lastBtnState = HIGH;
unsigned long lastDebounceTime = 0;
const unsigned long DEBOUNCE_DELAY = 50;

// Setup WiFi
void setupWiFi() {
  Serial.println();
  Serial.print("[WiFi] Connecting to ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WiFi] Connected! IP address: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n[WiFi] Failed to connect. Running in offline standalone mode.");
  }
}

// MQTT Message Callback
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message = "";
  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }

  Serial.printf("[MQTT] Message on topic [%s]: %s\n", topic, message.c_str());

  // Check if this is an Acknowledge/Mute message
  if (String(topic) == "ner/alerts/ack") {
    Serial.println("[ALARM] Remote Acknowledgment received. Muting buzzer.");
    isMuted = true;
    digitalWrite(PIN_BUZZER, LOW);
    return;
  }

  // Parse Alert Payload
  StaticJsonDocument<1024> doc;
  DeserializationError error = deserializeJson(doc, message);

  if (error) {
    Serial.print("[JSON] Deserialization failed: ");
    Serial.println(error.f_str());
    return;
  }

  const char* sevStr = doc["severity"] | "LOW";
  lastAlertId = doc["alert_id"] | "UNKNOWN";
  isMuted = false; // New alert resets mute state

  if (strcmp(sevStr, "CRITICAL") == 0) {
    currentSeverity = SEV_CRITICAL;
  } else if (strcmp(sevStr, "HIGH") == 0) {
    currentSeverity = SEV_HIGH;
  } else if (strcmp(sevStr, "MODERATE") == 0) {
    currentSeverity = SEV_MODERATE;
  } else {
    currentSeverity = SEV_LOW;
  }

  Serial.printf("[ALARM] State updated to %s for Alert %s\n", sevStr, lastAlertId.c_str());
}

// Reconnect to MQTT Broker
void reconnectMQTT() {
  if (WiFi.status() != WL_CONNECTED) return;

  while (!mqttClient.connected()) {
    Serial.print("[MQTT] Attempting connection to broker...");
    if (mqttClient.connect(CLIENT_ID)) {
      Serial.println(" connected!");
      // Subscribe to alert channels and acknowledgment channel
      mqttClient.subscribe("ner/alerts/#");
      mqttClient.subscribe("ner/alerts/ack");
      Serial.println("[MQTT] Subscribed to ner/alerts/# and ner/alerts/ack");
    } else {
      Serial.print(" failed, rc=");
      Serial.print(mqttClient.state());
      Serial.println(" retrying in 5 seconds...");
      delay(5000);
    }
  }
}

// Send periodic heartbeat to backend
void sendHeartbeat() {
  if (!mqttClient.connected()) return;

  StaticJsonDocument<256> hb;
  hb["device_id"] = CLIENT_ID;
  hb["device_type"] = "physical_esp32";
  hb["status"] = "ONLINE";
  hb["current_state"] = (currentSeverity == SEV_CRITICAL) ? "CRITICAL_ALARM" :
                        (currentSeverity == SEV_HIGH) ? "HIGH_ALERT" :
                        (currentSeverity == SEV_MODERATE) ? "WARNING" : "NORMAL";
  hb["is_muted"] = isMuted;
  hb["ip"] = WiFi.localIP().toString();
  hb["rssi"] = WiFi.RSSI();
  hb["uptime_s"] = millis() / 1000;

  char buffer[256];
  serializeJson(hb, buffer);
  mqttClient.publish("ner/alarms/heartbeat", buffer);
  Serial.printf("[HEARTBEAT] Sent status: %s\n", buffer);
}

// Check hardware physical acknowledge button
void handleAcknowledgeButton() {
  int reading = digitalRead(PIN_BTN_ACK);

  if (reading != lastBtnState) {
    lastDebounceTime = millis();
  }

  if ((millis() - lastDebounceTime) > DEBOUNCE_DELAY) {
    // If state changed to LOW (button pressed)
    if (reading == LOW && !isMuted) {
      Serial.println("[BUTTON] Hardware Mute Button Pressed! Acknowledging alert.");
      isMuted = true;
      digitalWrite(PIN_BUZZER, LOW);

      // Notify Mosquitto and backend
      if (mqttClient.connected()) {
        StaticJsonDocument<256> ackDoc;
        ackDoc["alert_id"] = lastAlertId;
        ackDoc["acknowledged_by"] = "esp32_pushbutton";
        ackDoc["notes"] = "Hardware pushbutton on GPIO 23 pressed by on-site responder";

        char ackBuf[256];
        serializeJson(ackDoc, ackBuf);
        mqttClient.publish("ner/alerts/ack", ackBuf, 1);
        Serial.println("[MQTT] Published hardware ack to ner/alerts/ack");
      }
    }
  }

  lastBtnState = reading;
}

// Update LEDs and Buzzer outputs based on currentSeverity and mute status
void updateOutputs() {
  unsigned long now = millis();

  switch (currentSeverity) {
    case SEV_LOW:
    case SEV_IDLE:
      digitalWrite(PIN_LED_GREEN, HIGH);
      digitalWrite(PIN_LED_YELLOW, LOW);
      digitalWrite(PIN_LED_RED, LOW);
      digitalWrite(PIN_BUZZER, LOW);
      break;

    case SEV_MODERATE:
      digitalWrite(PIN_LED_GREEN, LOW);
      digitalWrite(PIN_LED_YELLOW, HIGH);
      digitalWrite(PIN_LED_RED, LOW);
      digitalWrite(PIN_BUZZER, LOW);
      break;

    case SEV_HIGH:
      // Red LED on, intermittent buzzer (beep every 800ms)
      digitalWrite(PIN_LED_GREEN, LOW);
      digitalWrite(PIN_LED_YELLOW, LOW);
      digitalWrite(PIN_LED_RED, HIGH);
      if (!isMuted) {
        bool beep = (now % 800) < 200; // 200ms ON, 600ms OFF
        digitalWrite(PIN_BUZZER, beep ? HIGH : LOW);
      } else {
        digitalWrite(PIN_BUZZER, LOW);
      }
      break;

    case SEV_CRITICAL:
      // Flashing Red LED (fast 250ms), continuous or rapid buzzer tone
      digitalWrite(PIN_LED_GREEN, LOW);
      digitalWrite(PIN_LED_YELLOW, LOW);
      digitalWrite(PIN_LED_RED, (now % 250 < 125) ? HIGH : LOW);
      if (!isMuted) {
        bool rapidBeep = (now % 200) < 120; // 120ms ON, 80ms OFF rapid warning siren
        digitalWrite(PIN_BUZZER, rapidBeep ? HIGH : LOW);
      } else {
        digitalWrite(PIN_BUZZER, LOW);
      }
      break;
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);

  Serial.println("\n=========================================");
  Serial.println("SIH26001 ESP32 Physical WiFi Alarm Unit");
  Serial.println("Smart India Hackathon 2026 Prototype");
  Serial.println("=========================================");

  pinMode(PIN_LED_GREEN, OUTPUT);
  pinMode(PIN_LED_YELLOW, OUTPUT);
  pinMode(PIN_LED_RED, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  pinMode(PIN_BTN_ACK, INPUT_PULLUP);

  // Self-test LED sequence on boot
  digitalWrite(PIN_LED_GREEN, HIGH);
  delay(200);
  digitalWrite(PIN_LED_YELLOW, HIGH);
  delay(200);
  digitalWrite(PIN_LED_RED, HIGH);
  delay(200);
  digitalWrite(PIN_BUZZER, HIGH);
  delay(100);
  digitalWrite(PIN_BUZZER, LOW);
  digitalWrite(PIN_LED_GREEN, LOW);
  digitalWrite(PIN_LED_YELLOW, LOW);
  digitalWrite(PIN_LED_RED, LOW);

  setupWiFi();

  mqttClient.setServer(MQTT_SERVER, MQTT_PORT);
  mqttClient.setCallback(mqttCallback);
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    if (!mqttClient.connected()) {
      reconnectMQTT();
    }
    mqttClient.loop();
  }

  handleAcknowledgeButton();
  updateOutputs();

  if (millis() - lastHeartbeat >= HEARTBEAT_INTERVAL) {
    lastHeartbeat = millis();
    sendHeartbeat();
  }
}
