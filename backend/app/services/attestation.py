"""Attestation creation, duplicate/device-reuse detection, and conflict checks."""

from typing import List, Optional, Tuple
from app.services.hashing import sha256_hex


def mask_phone(phone: str) -> str:
    clean = (phone or "").strip()
    if len(clean) < 6:
        return "+91-***"
    return f"{clean[:6]}***{clean[-3:]}"


def evaluate_attestation_flags(
    *,
    existing_device_hashes: List[str],
    existing_names: List[str],
    new_device_hash: str,
    new_name: str,
    declared_crops: List[str],
    observed_crop: str,
) -> Tuple[List[str], Optional[str]]:
    """Return (flags[], conflict_note) for an incoming attestation."""
    flags: List[str] = []
    if new_device_hash in existing_device_hashes:
        flags.append("same_device_fingerprint")
    if new_name.strip().lower() in {n.strip().lower() for n in existing_names}:
        flags.append("duplicate_witness_name")

    conflict_note: Optional[str] = None
    if declared_crops and observed_crop:
        declared_token = declared_crops[0].strip().lower().split(" ")[0]
        obs_token = observed_crop.strip().lower().split(" ")[0]
        if declared_token and obs_token and declared_token not in obs_token and obs_token not in declared_token:
            conflict_note = (
                f'Witness reported "{observed_crop}" while claim declares "{declared_crops[0]}".'
            )
    return flags, conflict_note


def hash_attestation_payload(
    *,
    att_id: str,
    claim_id: str,
    name: str,
    role: str,
    crop_observed: str,
    date_range: str,
    timestamp: str,
) -> str:
    return sha256_hex(
        {
            "id": att_id,
            "claim_id": claim_id,
            "name": name,
            "role": role,
            "crop_observed": crop_observed,
            "date_range": date_range,
            "timestamp": timestamp,
        }
    )
