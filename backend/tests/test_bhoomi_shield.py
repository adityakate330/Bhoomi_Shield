"""Backend pytest suite covering scoring, hash chain tamper detection, QR, PDF, and API contract."""

import os
import tempfile
import pytest
from fastapi.testclient import TestClient

# Use an isolated temporary SQLite database for tests
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from app.main import app  # noqa: E402
from app.services.evidence_engine import evaluate_evidence  # noqa: E402
from app.services.hashing import compute_record_hash, sha256_hex, verify_hash_chain  # noqa: E402
from app.services.qr_service import build_verify_url, generate_qr_png_bytes  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_scoring_no_evidence():
    res = evaluate_evidence({
        "id": "T-EMPTY",
        "disaster_type": "flood",
        "disaster_date": "2026-07-20",
        "parcel": {"area_ha": 1.0},
        "disaster_overlap_pct": 0,
        "boundary_quality": 0,
        "ndvi_continuity": 0,
        "ndvi_series": [],
        "attestations": [],
        "documents": [],
    })
    assert res["total_score"] < 20
    assert res["confidence_label"] == "Low"
    assert len(res["missing_evidence"]) >= 3


def test_scoring_full_evidence():
    res = evaluate_evidence({
        "id": "T-FULL",
        "disaster_type": "flood",
        "disaster_date": "2026-07-20",
        "parcel": {"area_ha": 1.5},
        "disaster_overlap_pct": 95,
        "boundary_quality": 0.96,
        "ndvi_continuity": 0.95,
        "ndvi_series": [{"month": f"M{i}", "ndvi": 0.6, "cloud_cover_pct": 10} for i in range(12)],
        "attestations": [
            {"role": "witness", "flags": []},
            {"role": "witness", "flags": []},
            {"role": "official", "flags": []},
        ],
        "documents": [{"title": "7/12"}, {"title": "Receipt"}],
    })
    assert res["total_score"] >= 90
    assert res["confidence_label"] == "High"
    assert res["inconsistencies"] == []


def test_scoring_conflicting_evidence():
    res = evaluate_evidence({
        "id": "T-CONFLICT",
        "disaster_type": "fire",
        "disaster_date": "2026-04-20",
        "parcel": {"area_ha": 1.0},
        "disaster_overlap_pct": 70,
        "boundary_quality": 0.8,
        "ndvi_continuity": 0.7,
        "ndvi_series": [{"month": f"M{i}", "ndvi": 0.5, "cloud_cover_pct": 12} for i in range(12)],
        "attestations": [
            {"role": "witness", "flags": ["same_device_fingerprint"], "conflict_note": "Date mismatch"},
        ],
        "documents": [],
        "has_conflict": True,
    })
    assert len(res["inconsistencies"]) >= 2


def test_hash_chain_tamper_detection():
    pd1 = sha256_hex({"summary": "first"})
    h1 = compute_record_hash(
        claim_id="C1", event_type="claim_created", actor_role="farmer",
        timestamp="2026-07-01T00:00:00Z", payload_digest=pd1, prev_hash="GENESIS"
    )
    pd2 = sha256_hex({"summary": "second"})
    h2 = compute_record_hash(
        claim_id="C1", event_type="attestation_added", actor_role="witness",
        timestamp="2026-07-02T00:00:00Z", payload_digest=pd2, prev_hash=h1
    )
    chain = [
        {"claim_id": "C1", "event_type": "claim_created", "actor_role": "farmer", "timestamp": "2026-07-01T00:00:00Z", "payload_digest": pd1, "prev_hash": "GENESIS", "record_hash": h1},
        {"claim_id": "C1", "event_type": "attestation_added", "actor_role": "witness", "timestamp": "2026-07-02T00:00:00Z", "payload_digest": pd2, "prev_hash": h1, "record_hash": h2},
    ]
    intact, _ = verify_hash_chain(chain)
    assert intact is True

    # Tamper record digest
    chain[0]["record_hash"] = "0" * 64
    intact_after, _ = verify_hash_chain(chain)
    assert intact_after is False


def test_qr_payload_and_png():
    url = build_verify_url("BS-2026-MH-001", "abcdef1234567890")
    assert "/verify/BS-2026-MH-001?h=abcdef12" in url
    png = generate_qr_png_bytes("BS-2026-MH-001", "abcdef1234567890")
    assert png.startswith(b"\x89PNG")


def test_api_contract_and_pdf_smoke(client):
    r = client.get("/health")
    assert r.status_code == 200

    claims = client.get("/api/claims").json()
    assert claims["total"] >= 28

    cid = claims["items"][0]["id"]
    ev = client.get(f"/api/claims/{cid}/evidence")
    assert ev.status_code == 200
    assert 0 <= ev.json()["total_score"] <= 100

    sc = client.get(f"/api/claims/{cid}/score")
    assert sc.status_code == 200

    pdf = client.get(f"/api/claims/{cid}/packet.pdf")
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content.startswith(b"%PDF")

    # Public verify exposes NO farmer personal data
    ver = client.get(f"/api/verify/{cid}").json()
    assert ver["status"] == "VALID"
    assert "farmer" not in ver
    assert "phone" not in ver

    # Tampered short hash detected
    tampered = client.get(f"/api/verify/{cid}?h=deadbeef").json()
    assert tampered["status"] == "TAMPERED"

    dash = client.get("/api/dashboard/summary").json()
    assert dash["kpis"]["total_claims"] >= 28

    geo = client.get("/api/parcels/geojson").json()
    assert geo["parcels"]["type"] == "FeatureCollection"
    assert len(geo["sar_flood"]["features"]) == 3
    assert len(geo["firms_fire"]) == 10


def test_full_claim_lifecycle_and_hash_chain(client):
    create_res = client.post(
        "/api/claims",
        json={
            "farmer_name": "Lifecycle Test Farmer",
            "farmer_phone": "+91-98000-11223",
            "tenure_type": "Tenant Farmer",
            "village": "Shirol",
            "district": "Kolhapur",
            "state": "Maharashtra",
            "state_code": "MH",
            "disaster_type": "flood",
            "disaster_date": "2026-07-24",
            "survey_number": "999/1",
            "area_ha": 1.5,
            "lat": 16.71,
            "lng": 74.59,
            "declared_crops": ["Sugarcane"],
            "documents": [{"name": "damaged_7_12.jpg", "size": 45000, "condition": "Partially damaged"}],
        },
    )
    assert create_res.status_code == 201
    cid = create_res.json()["id"]

    a1 = client.post(
        f"/api/claims/{cid}/attestations",
        json={
            "name": "Witness A",
            "phone": "+91-98111-22222",
            "role": "witness",
            "relationship": "Adjacent Parcel Neighbour",
            "crop_observed": "Sugarcane",
            "observation": "Saw standing sugarcane inundated on 24 July.",
            "date_range": "2026-07-23 to 2026-07-26",
            "confidence": "High",
            "device_hash": "dev-1",
        },
    )
    assert a1.status_code == 201
    assert a1.json()["attestation"]["flags"] == []

    a2 = client.post(
        f"/api/claims/{cid}/attestations",
        json={
            "name": "Official B",
            "phone": "+91-94222-33333",
            "role": "official",
            "relationship": "Village Talathi / Patwari",
            "crop_observed": "Maize",
            "observation": "Visited site post flood.",
            "date_range": "2026-07-25",
            "confidence": "High",
            "device_hash": "dev-1",
        },
    )
    assert a2.status_code == 201
    assert "same_device_fingerprint" in a2.json()["attestation"]["flags"]
    assert a2.json()["attestation"]["conflict_note"] is not None

    # Simultaneous status + remark update must chain cleanly without UNIQUE constraint error
    patch_res = client.patch(
        f"/api/claims/{cid}",
        json={"status": "forwarded_for_decision", "remark": "Field check scheduled"},
    )
    assert patch_res.status_code == 200
    patched = patch_res.json()
    assert patched["status"] == "forwarded_for_decision"
    assert len(patched["audit_chain"]) == 5

    ver = client.get(f"/api/verify/{cid}?h={patched['head_hash'][:8]}").json()
    assert ver["status"] == "VALID"
    assert ver["chain_intact"] is True


def test_geospatial_engine_and_endpoint(client):
    import numpy as np
    from app.services.geospatial import compute_ndvi_from_bands, detect_sar_flood_mask

    ndvi = compute_ndvi_from_bands(np.array([0.1]), np.array([0.5]))
    assert abs(float(ndvi[0]) - (0.4 / 0.6)) < 1e-5

    mask, pct = detect_sar_flood_mask(np.array([-18.0, -17.0, -10.0, -9.0]))
    assert pct == 50.0
    assert list(mask) == [True, True, False, False]

    res = client.get("/api/claims/BS-2026-MH-001/geospatial")
    assert res.status_code == 200
    body = res.json()
    assert body["geodesic_area_ha"] > 0
    assert body["sentinel2_ndvi"]["ndvi_drop"] >= 0
    assert body["sentinel1_sar"]["water_threshold_db"] == -15.5
