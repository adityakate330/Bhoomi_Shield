"""Canonical JSON serialization, SHA-256 hashing, and hash-chain verification."""

import hashlib
import json
from typing import Any, Dict, List, Tuple


def canonical_json(payload: Any) -> str:
    """Serialize payload into deterministic canonical JSON (sorted keys, compact separators)."""
    return json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def sha256_hex(payload: Any) -> str:
    """Return lowercase 64-character SHA-256 hex digest of canonicalized string or object."""
    raw = payload if isinstance(payload, str) else canonical_json(payload)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def compute_record_hash(
    *,
    claim_id: str,
    event_type: str,
    actor_role: str,
    timestamp: str,
    payload_digest: str,
    prev_hash: str,
) -> str:
    """Compute the chained SHA-256 record hash linking to prev_hash."""
    return sha256_hex(
        {
            "claim_id": claim_id,
            "event_type": event_type,
            "actor_role": actor_role,
            "timestamp": timestamp,
            "payload_digest": payload_digest,
            "prev_hash": prev_hash,
        }
    )


def verify_hash_chain(chain: List[Dict[str, Any]]) -> Tuple[bool, str]:
    """Validate genesis link, prev_hash continuity, and recomputed record digests."""
    if not chain:
        return False, "Audit chain is empty."

    for idx, entry in enumerate(chain):
        expected_prev = "GENESIS" if idx == 0 else chain[idx - 1]["record_hash"]
        if entry.get("prev_hash") != expected_prev:
            return False, f"Previous hash mismatch at sequence {idx + 1}."

        recomputed = compute_record_hash(
            claim_id=entry["claim_id"],
            event_type=entry["event_type"],
            actor_role=entry["actor_role"],
            timestamp=entry["timestamp"],
            payload_digest=entry["payload_digest"],
            prev_hash=entry["prev_hash"],
        )
        if recomputed != entry.get("record_hash"):
            return False, f"Digest mismatch at sequence {idx + 1}."

    return True, "All chained records verified intact."
