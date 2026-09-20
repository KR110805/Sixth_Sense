"""
FCM Dispatcher for SIH26001 SIXTH SENSE Emergency Alert System.

Delivers minimal, authoritative-safe DATA-ONLY alerts via Firebase Cloud Messaging topic
'sih26001_alerts'. The payload contains ONLY {"alert_id": "<alert-id>"}.
Android receives NO notification payload from Firebase; Android native notification
and risk rendering handles authoritative display after fetching GET /api/v1/alerts/{alert_id}.
"""
import os
import logging
from typing import Optional

logger = logging.getLogger("FCMDispatcher")

DEFAULT_FCM_TOPIC = "sih26001_alerts"
CREDENTIALS_ENV_VAR = "FIREBASE_CREDENTIALS_PATH"


class FCMDispatcher:
    """
    Dispatcher for broadcasting emergency alert triggers to Android clients
    via Firebase Cloud Messaging (FCM) topic delivery.
    """

    def __init__(self, credentials_path: Optional[str] = None):
        self._initialized: bool = False
        self._app = None
        self._dispatched_alert_ids: set = set()
        self._init_firebase(credentials_path)

    @property
    def is_initialized(self) -> bool:
        """Returns whether the Firebase Admin SDK is initialized and ready for dispatch."""
        return self._initialized

    def _init_firebase(self, credentials_path: Optional[str] = None) -> None:
        """
        Initializes Firebase Admin SDK exactly once using credentials from environment variable
        or explicitly provided path.

        Safety:
        - If FIREBASE_CREDENTIALS_PATH is not set, logs a clear warning and gracefully disables FCM.
        - If the credential file does not exist or is invalid, logs the error and gracefully disables FCM.
        - Avoids duplicate app initialization if an app is already initialized in firebase_admin.
        - Never crashes the backend.
        - Never logs credentials or secrets.
        """
        try:
            cred_path = credentials_path if credentials_path is not None else os.environ.get(CREDENTIALS_ENV_VAR)

            if not cred_path:
                logger.warning(
                    f"{CREDENTIALS_ENV_VAR} environment variable is not set. "
                    "FCM push notification dispatch is gracefully disabled."
                )
                self._initialized = False
                return

            if not os.path.exists(cred_path) or not os.path.isfile(cred_path):
                logger.error(
                    f"FCM credentials path '{cred_path}' does not exist or is not a regular file. "
                    "FCM push notification dispatch is gracefully disabled."
                )
                self._initialized = False
                return

            try:
                import firebase_admin
                from firebase_admin import credentials
            except ImportError:
                logger.warning(
                    "firebase_admin package is not installed. "
                    "FCM push notification dispatch is gracefully disabled."
                )
                self._initialized = False
                return

            try:
                cred = credentials.Certificate(cred_path)
            except Exception as parse_err:
                logger.error(
                    f"Failed to parse Firebase service-account certificate from '{cred_path}': {parse_err}. "
                    "FCM push notification dispatch is gracefully disabled."
                )
                self._initialized = False
                return

            # Avoid duplicate app initialization
            if not firebase_admin._apps:
                self._app = firebase_admin.initialize_app(cred)
                logger.info("Firebase Admin SDK successfully initialized for FCM topic dispatch.")
            else:
                self._app = firebase_admin.get_app()
                logger.info("Using existing Firebase Admin default app for FCM topic dispatch.")

            self._initialized = True

        except Exception as e:
            logger.error(f"Unexpected error during Firebase Admin initialization: {e}")
            self._initialized = False

    def build_message(self, alert_id: str, topic: str = DEFAULT_FCM_TOPIC):
        """
        Builds the DATA-ONLY FCM message with high priority for Android.
        Contains strictly {"alert_id": alert_id}.
        No notification payload is attached (Android client handles rendering).
        """
        from firebase_admin import messaging

        android_config = messaging.AndroidConfig(
            priority="high",
        )

        return messaging.Message(
            data={
                "alert_id": str(alert_id)
            },
            topic=topic,
            android=android_config,
        )

    def dispatch_fcm_alert(self, alert_id: Optional[str], topic: str = DEFAULT_FCM_TOPIC) -> bool:
        """
        Dispatches minimal, authoritative-safe FCM alert trigger to topic.
        Contains ONLY alert_id in data payload.
        Never puts full alert details into FCM payload (REST remains source of truth).

        Args:
            alert_id: Unique alert identifier (e.g. ALT-SHI-1789895209-BEE9).
            topic: Target FCM topic, defaults to 'sih26001_alerts'.

        Returns:
            bool: True if sent successfully, False otherwise (including when disabled).
        """
        if not alert_id or not str(alert_id).strip():
            logger.warning("FCM dispatch aborted: alert_id is empty or invalid.")
            return False

        clean_alert_id = str(alert_id).strip()

        if clean_alert_id in self._dispatched_alert_ids:
            logger.info(
                f"[FCM_DISPATCH_SKIPPED] alert_id={clean_alert_id} already dispatched to topic={topic}; skipping duplicate send."
            )
            return True

        if not self._initialized:
            logger.debug(
                f"[FCM_DISPATCH_DISABLED] Firebase not initialized; skipping push for alert_id={clean_alert_id}"
            )
            return False

        try:
            from firebase_admin import messaging

            message = self.build_message(clean_alert_id, topic=topic)
            response = messaging.send(message)
            self._dispatched_alert_ids.add(clean_alert_id)
            logger.info(
                f"[FCM_DISPATCH_SUCCESS] Dispatched alert_id={clean_alert_id} to topic={topic} (message_id={response})"
            )
            return True
        except Exception as e:
            logger.error(f"[FCM_DISPATCH_FAILED] Failed to dispatch alert_id={clean_alert_id} to topic={topic}: {e}")
            return False

    def reset_history(self) -> None:
        """Clears dispatched alert history (primarily for unit test isolation)."""
        self._dispatched_alert_ids.clear()


# Global singleton instance
fcm_dispatcher = FCMDispatcher()
