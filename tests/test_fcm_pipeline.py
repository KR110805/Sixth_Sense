import os
import json
import tempfile
import unittest
from unittest.mock import patch, MagicMock

import firebase_admin
from firebase_admin import messaging

from schemas.alert import AlertPayload
from services.fcm_dispatcher import FCMDispatcher, DEFAULT_FCM_TOPIC, CREDENTIALS_ENV_VAR
from services.alert_service import AlertService


class TestFCMPipeline(unittest.TestCase):

    def setUp(self):
        self.dummy_alert = AlertPayload(
            alert_id="ALT-SHI-1789895209-BEE9",
            location="Shillong",
            latitude=25.5788,
            longitude=91.8933,
            severity="HIGH",
            risk_score=78.5,
            message="High Landslide Warning near Shillong sector.",
            timestamp="2026-09-20T10:00:00Z",
            drivers=["Heavy rainfall", "Soil moisture"],
            source="risk_fusion",
        )

    def test_01_fcm_disabled_when_credentials_path_missing(self):
        """FCM must be gracefully disabled if FIREBASE_CREDENTIALS_PATH is missing."""
        with patch.dict(os.environ, {}, clear=True):
            dispatcher = FCMDispatcher()
            self.assertFalse(dispatcher.is_initialized)
            self.assertFalse(dispatcher.dispatch_fcm_alert("ALT-123"))

    def test_02_fcm_disabled_when_credentials_file_does_not_exist(self):
        """FCM must be gracefully disabled if credentials file does not exist."""
        with patch.dict(os.environ, {CREDENTIALS_ENV_VAR: "/nonexistent/path/firebase.json"}):
            dispatcher = FCMDispatcher()
            self.assertFalse(dispatcher.is_initialized)
            self.assertFalse(dispatcher.dispatch_fcm_alert("ALT-123"))

    def test_03_fcm_disabled_when_credentials_file_invalid(self):
        """FCM must not crash if credentials file contains invalid json or keys."""
        with tempfile.NamedTemporaryFile("w", delete=False, suffix=".json") as f:
            f.write("not-valid-json-content")
            temp_path = f.name
        try:
            with patch.dict(os.environ, {CREDENTIALS_ENV_VAR: temp_path}):
                dispatcher = FCMDispatcher()
                self.assertFalse(dispatcher.is_initialized)
                self.assertFalse(dispatcher.dispatch_fcm_alert("ALT-123"))
        finally:
            if os.path.exists(temp_path):
                os.remove(temp_path)

    def test_04_fcm_dispatcher_builds_correct_data_only_payload(self):
        """
        Verifies that the message built is strictly DATA-ONLY, contains {"alert_id": id},
        has NO notification payload, sets topic to sih26001_alerts, and Android priority HIGH.
        """
        dispatcher = FCMDispatcher()
        msg = dispatcher.build_message("ALT-SHI-1789895209-BEE9")

        # 1. Data payload contains strictly alert_id
        self.assertEqual(msg.data, {"alert_id": "ALT-SHI-1789895209-BEE9"})

        # 2. Topic matches sih26001_alerts
        self.assertEqual(msg.topic, DEFAULT_FCM_TOPIC)
        self.assertEqual(msg.topic, "sih26001_alerts")

        # 3. Notification field is None (DATA-ONLY contract: Android handles rendering)
        self.assertIsNone(msg.notification)

        # 4. Android priority is HIGH
        self.assertIsNotNone(msg.android)
        self.assertEqual(msg.android.priority, "high")

    def test_05_fcm_dispatcher_custom_topic(self):
        """Verifies custom topic override when specified."""
        dispatcher = FCMDispatcher()
        msg = dispatcher.build_message("ALT-TAW-9999", topic="custom_alerts_topic")
        self.assertEqual(msg.topic, "custom_alerts_topic")
        self.assertEqual(msg.data, {"alert_id": "ALT-TAW-9999"})
        self.assertIsNone(msg.notification)

    def test_06_fcm_dispatch_rejects_empty_or_invalid_alert_id(self):
        """FCM dispatch must reject blank/empty alert IDs safely."""
        dispatcher = FCMDispatcher()
        dispatcher._initialized = True
        self.assertFalse(dispatcher.dispatch_fcm_alert(""))
        self.assertFalse(dispatcher.dispatch_fcm_alert("   "))
        self.assertFalse(dispatcher.dispatch_fcm_alert(None))

    def test_07_fcm_successful_dispatch_calls_messaging_send(self):
        """Verifies successful send invocation when initialized."""
        dispatcher = FCMDispatcher()
        dispatcher._initialized = True

        with patch("firebase_admin.messaging.send", return_value="projects/test/messages/12345") as mock_send:
            result = dispatcher.dispatch_fcm_alert("ALT-SHI-1789895209-BEE9")
            self.assertTrue(result)
            mock_send.assert_called_once()
            called_msg = mock_send.call_args[0][0]
            self.assertEqual(called_msg.data, {"alert_id": "ALT-SHI-1789895209-BEE9"})
            self.assertEqual(called_msg.topic, "sih26001_alerts")
            self.assertIsNone(called_msg.notification)

    def test_08_duplicate_dispatcher_initialization_does_not_create_multiple_firebase_apps(self):
        """Verifies that initializing multiple dispatchers reuses existing Firebase app."""
        fake_app = MagicMock()
        with patch("firebase_admin._apps", {"[DEFAULT]": fake_app}), \
             patch("firebase_admin.get_app", return_value=fake_app) as mock_get_app, \
             patch("firebase_admin.initialize_app") as mock_init_app, \
             patch("firebase_admin.credentials.Certificate", return_value=MagicMock()):
            
            with tempfile.NamedTemporaryFile("w", delete=False, suffix=".json") as f:
                f.write("{\"type\": \"service_account\"}")
                temp_path = f.name
            try:
                dispatcher1 = FCMDispatcher(credentials_path=temp_path)
                dispatcher2 = FCMDispatcher(credentials_path=temp_path)

                self.assertTrue(dispatcher1.is_initialized)
                self.assertTrue(dispatcher2.is_initialized)
                # initialize_app should NOT have been called because _apps already had [DEFAULT]
                mock_init_app.assert_not_called()
                # get_app should have been reused
                self.assertGreaterEqual(mock_get_app.call_count, 2)
            finally:
                if os.path.exists(temp_path):
                    os.remove(temp_path)

    def test_09_fcm_failure_does_not_break_alert_dispatch(self):
        """
        Verifies that if FCM fails (e.g. exception during dispatch),
        the alert is still safely registered in local state and MQTT dispatch logic continues.
        """
        service = AlertService()
        service.client = None
        service._connected = False

        with patch("services.fcm_dispatcher.fcm_dispatcher.dispatch_fcm_alert", side_effect=RuntimeError("FCM Error")):
            # Should not raise exception
            result = service.dispatch_alert(self.dummy_alert)
            # MQTT is not connected in this test so returns False, but alert is stored
            self.assertEqual(service.active_alert.alert_id, self.dummy_alert.alert_id)
            self.assertIn(self.dummy_alert, service.recent_alerts)

    def test_10_existing_mqtt_behavior_remains_intact(self):
        """
        Verifies that existing MQTT dispatch behavior remains unchanged:
        - pub on ner/alerts/{severity}
        - pub on ner/alerts/all
        - returns True when MQTT is connected
        """
        service = AlertService()
        mock_client = MagicMock()
        service.client = mock_client
        service._connected = True

        with patch("services.fcm_dispatcher.fcm_dispatcher.dispatch_fcm_alert", return_value=True):
            result = service.dispatch_alert(self.dummy_alert)
            self.assertTrue(result)
            # Verify 2 MQTT calls: specific severity and /all
            self.assertEqual(mock_client.publish.call_count, 2)
            topics_called = [call[0][0] for call in mock_client.publish.call_args_list]
            self.assertIn(f"ner/alerts/{self.dummy_alert.severity}", topics_called)
            self.assertIn("ner/alerts/all", topics_called)


if __name__ == "__main__":
    unittest.main()
