"""
SIH26001 - Environmental Data Foundation: Provenance Module
Maintains immutable traceability and data lineage for all imported datasets and features.
"""

from enum import Enum
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
import json
import os


class ProvenanceStatus(str, Enum):
    AUTHENTIC = "AUTHENTIC"
    RECONSTRUCTED = "RECONSTRUCTED"
    SIMULATED = "SIMULATED"
    UNAVAILABLE = "UNAVAILABLE"


class ProvenanceRuleError(ValueError):
    """Raised when an illegal conversion or missing provenance occurs."""
    pass


def validate_provenance_field(value: Any, status: ProvenanceStatus, field_name: str) -> None:
    """
    CRITICAL PROVENANCE RULE:
    Never silently convert UNAVAILABLE -> 0.
    Never silently convert SIMULATED -> AUTHENTIC.
    """
    if status == ProvenanceStatus.UNAVAILABLE and value is not None and value != "":
        raise ProvenanceRuleError(
            f"Provenance violation on '{field_name}': status is UNAVAILABLE but value is {value!r}. Must be None/null."
        )
    if status == ProvenanceStatus.AUTHENTIC and value is None:
        raise ProvenanceRuleError(
            f"Provenance violation on '{field_name}': status is AUTHENTIC but value is None."
        )


def build_file_metadata(
    source: str,
    product: str,
    version: str,
    acquisition_time: str,
    spatial_resolution: str,
    temporal_resolution: str,
    crs: str,
    bbox: List[float],
    status: ProvenanceStatus,
    reason: Optional[str] = None,
    extra_notes: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Generates standardized companion metadata structure for imported raw files."""
    meta = {
        "source": source,
        "product": product,
        "version": version,
        "acquisition_time": acquisition_time,
        "spatial_resolution": spatial_resolution,
        "temporal_resolution": temporal_resolution,
        "crs": crs,
        "bbox": bbox,
        "status": status.value,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }
    if reason:
        meta["reason"] = reason
    if extra_notes:
        meta["extra_notes"] = extra_notes
    return meta


def save_companion_metadata(metadata_dir: str, filename: str, metadata: Dict[str, Any]) -> str:
    """Writes companion metadata JSON to data/metadata/."""
    os.makedirs(metadata_dir, exist_ok=True)
    out_path = os.path.join(metadata_dir, f"{filename}.metadata.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    return out_path
