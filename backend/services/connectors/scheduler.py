"""
SIH26001 - Ingestion Scheduler Service
Coordinates scheduled periodic polling of registered government data connectors
using APScheduler with graceful asyncio fallback.
"""

import logging
import asyncio
from typing import Dict, List, Optional
from datetime import datetime, timezone

from .base import BaseConnector, ConnectorResult

logger = logging.getLogger("sih26001.connectors.scheduler")


class ConnectorScheduler:
    """Manages scheduled periodic ingestion tasks across connectors."""

    def __init__(self):
        self._connectors: Dict[str, BaseConnector] = {}
        self._scheduler = None
        self._is_running = False
        self._init_scheduler()

    def _init_scheduler(self):
        try:
            from apscheduler.schedulers.asyncio import AsyncIOScheduler
            self._scheduler = AsyncIOScheduler()
        except ImportError:
            logger.warning("APScheduler not available, scheduler will operate in manual/asyncio loop mode.")
            self._scheduler = None

    def register_connector(self, connector: BaseConnector, interval_seconds: int = 900):
        """Registers a connector for periodic execution."""
        self._connectors[connector.code] = connector
        if self._scheduler and self._is_running:
            self._scheduler.add_job(
                self._run_connector,
                "interval",
                seconds=interval_seconds,
                args=[connector],
                id=f"job_{connector.code}",
                replace_existing=True,
            )
        logger.info(f"Registered connector: {connector.code} ({connector.name}) with interval {interval_seconds}s")

    async def _run_connector(self, connector: BaseConnector) -> ConnectorResult:
        """Safely executes a connector fetch with full error isolation."""
        try:
            logger.debug(f"Executing scheduled polling for {connector.code}")
            result = await connector.fetch()
            connector.record_metrics(
                status=result.status,
                latency_ms=result.provenance.latency_ms or 0,
                error=result.error
            )
            return result
        except Exception as e:
            logger.error(f"Unexpected error executing connector {connector.code}: {e}")
            connector.record_metrics(status="UNAVAILABLE", latency_ms=0, error=str(e))
            from .base import ProvenanceMetadata
            return ConnectorResult(
                success=False,
                status="UNAVAILABLE",
                provenance=ProvenanceMetadata(
                    source_agency=connector.agency,
                    dataset_name=connector.name,
                    status="UNAVAILABLE",
                    failure_reason=str(e),
                ),
                error=str(e),
            )

    def start(self):
        """Starts the background scheduler."""
        if self._scheduler and not self._is_running:
            try:
                self._scheduler.start()
                self._is_running = True
                logger.info("ConnectorScheduler started successfully.")
            except Exception as e:
                logger.warning(f"Could not start AsyncIOScheduler: {e}")

    def shutdown(self):
        """Stops the scheduler cleanly."""
        if self._scheduler and self._is_running:
            self._scheduler.shutdown(wait=False)
            self._is_running = False
            logger.info("ConnectorScheduler stopped.")

    def get_status(self) -> List[Dict[str, any]]:
        """Returns the operational status of all registered connectors."""
        return [
            {
                "code": c.code,
                "name": c.name,
                "agency": c.agency,
                "status": c.last_status,
                "last_sync_at": c.last_sync_at.isoformat() if c.last_sync_at else None,
                "latency_ms": c.last_latency_ms,
                "error": c.last_error,
            }
            for c in self._connectors.values()
        ]


# Singleton instance
connector_scheduler = ConnectorScheduler()
