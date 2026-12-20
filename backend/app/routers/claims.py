"""FastAPI routes matching docs/API_CONTRACT.md exactly."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.entities import Attestation, AuditEvent, Claim, DocumentRecord, OfficerRemark
from app.schemas.claim_schemas import (
    AttestationCreateRequest,
    ClaimCreateRequest,
    ClaimUpdateRequest,
)
from app.services.attestation import (
    evaluate_attestation_flags,
    hash_attestation_payload,
    mask_phone,
)
from app.services.evidence_engine import evaluate_evidence
from app.services.geospatial import (
    FIRMS_HOTSPOTS,
    SAR_FLOOD_POLYGONS,
    analyze_parcel_geospatial,
)
from app.services.hashing import compute_record_hash, sha256_hex, verify_hash_chain
from app.services.pdf_service import generate_claim_packet_pdf
from app.services.scoring import DECISION_SUPPORT_DISCLAIMER

router = APIRouter(prefix="/api", tags=["BHOOMI-SHIELD"])


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def serialize_claim(c: Claim) -> Dict[str, Any]:
    att_list = [
        {
            "id": a.id,
            "claim_id": a.claim_id,
            "name": a.name,
            "role": a.role,
            "relationship": a.relationship_label,
            "phone_masked": a.phone_masked,
            "crop_observed": a.crop_observed,
            "observation": a.observation,
            "date_range": a.date_range,
            "confidence": a.confidence,
            "geotag": a.geotag,
            "timestamp": a.timestamp,
            "device_hash": a.device_hash,
            "flags": a.flags or [],
            "conflict_note": a.conflict_note,
            "record_hash": a.record_hash,
        }
        for a in c.attestations
    ]
    doc_list = [
        {
            "id": d.id,
            "title": d.title,
            "type": d.doc_type,
            "uploaded_at": d.uploaded_at,
            "file_size_kb": d.file_size_kb,
            "condition": d.condition,
            "sha256": d.sha256,
        }
        for d in c.documents
    ]
    remark_list = [
        {
            "id": r.id,
            "author": r.author,
            "role": r.role,
            "text": r.text,
            "timestamp": r.timestamp,
        }
        for r in c.officer_remarks
    ]
    chain_list = [
        {
            "id": e.id,
            "claim_id": e.claim_id,
            "event_type": e.event_type,
            "actor_role": e.actor_role,
            "actor_name": e.actor_name,
            "timestamp": e.timestamp,
            "payload_digest": e.payload_digest,
            "prev_hash": e.prev_hash,
            "record_hash": e.record_hash,
            "summary": e.summary,
        }
        for e in sorted(c.audit_chain, key=lambda x: x.seq)
    ]

    data = {
        "id": c.id,
        "created_at": c.created_at,
        "updated_at": c.updated_at,
        "status": c.status,
        "disaster_type": c.disaster_type,
        "disaster_date": c.disaster_date,
        "season": c.season,
        "farmer": {
            "name": c.farmer_name,
            "phone": c.farmer_phone,
            "tenure_type": c.tenure_type,
            "village": c.village,
            "district": c.district,
            "state": c.state,
        },
        "parcel": {
            "parcel_id": c.parcel_id,
            "survey_number": c.survey_number,
            "area_ha": c.area_ha,
            "estimated_affected_ha": c.estimated_affected_ha,
            "village": c.village,
            "district": c.district,
            "state": c.state,
            "center": [c.center_lat, c.center_lng],
            "geometry": c.geometry,
            "source": c.parcel_source,
        },
        "declared_crops": c.declared_crops or [],
        "boundary_quality": c.boundary_quality,
        "disaster_overlap_pct": c.disaster_overlap_pct,
        "ndvi_continuity": c.ndvi_continuity,
        "has_conflict": c.has_conflict,
        "conflict_summary": c.conflict_summary,
        "ndvi_series": c.ndvi_series or [],
        "satellite_sources": c.satellite_sources or [],
        "attestations": att_list,
        "documents": doc_list,
        "officer_remarks": remark_list,
        "audit_chain": chain_list,
        "head_hash": c.head_hash,
        "evidence_completeness_score": c.evidence_completeness_score,
        "confidence_label": c.confidence_label,
        "is_synthetic": c.is_synthetic,
    }
    ev = evaluate_evidence(data)
    data["inconsistency_count"] = len(ev["inconsistencies"])
    data["uncertainty_count"] = len(ev["uncertainties"])
    data["missing_count"] = len(ev["missing_evidence"])
    return data


def append_audit(db: Session, claim: Claim, event_type: str, actor_role: str, actor_name: str, payload: Dict[str, Any]) -> str:
    existing = (
        db.query(AuditEvent)
        .filter(AuditEvent.claim_id == claim.id)
        .order_by(AuditEvent.seq.asc())
        .all()
    )
    seq = (existing[-1].seq + 1) if existing else 1
    prev_hash = existing[-1].record_hash if existing else "GENESIS"
    ts = utc_now()
    pd = sha256_hex(payload)
    rh = compute_record_hash(
        claim_id=claim.id,
        event_type=event_type,
        actor_role=actor_role,
        timestamp=ts,
        payload_digest=pd,
        prev_hash=prev_hash,
    )
    ev = AuditEvent(
        id=f"{claim.id}-AUD-{seq:02d}",
        claim_id=claim.id,
        seq=seq,
        event_type=event_type,
        actor_role=actor_role,
        actor_name=actor_name,
        timestamp=ts,
        payload_digest=pd,
        prev_hash=prev_hash,
        record_hash=rh,
        summary=payload.get("summary", event_type),
    )
    db.add(ev)
    db.flush()
    claim.head_hash = rh
    claim.updated_at = ts
    return rh


def refresh_score(claim: Claim) -> Dict[str, Any]:
    ev = evaluate_evidence(serialize_claim(claim))
    claim.evidence_completeness_score = ev["total_score"]
    claim.confidence_label = ev["confidence_label"]
    return ev


@router.get("/claims")
def list_claims(
    district: Optional[str] = None,
    village: Optional[str] = None,
    disaster_type: Optional[str] = None,
    status: Optional[str] = None,
    min_score: Optional[int] = None,
    max_score: Optional[int] = None,
    search: Optional[str] = None,
    sort_by: str = "updated_at",
    sort_dir: str = "desc",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    q = db.query(Claim)
    if district and district != "all":
        q = q.filter(Claim.district == district)
    if village and village != "all":
        q = q.filter(Claim.village == village)
    if disaster_type and disaster_type != "all":
        q = q.filter(Claim.disaster_type == disaster_type)
    if status and status != "all":
        q = q.filter(Claim.status == status)
    if min_score is not None:
        q = q.filter(Claim.evidence_completeness_score >= min_score)
    if max_score is not None:
        q = q.filter(Claim.evidence_completeness_score <= max_score)

    items = [serialize_claim(c) for c in q.all()]
    if search:
        s = search.strip().lower()
        items = [
            c for c in items
            if s in c["id"].lower()
            or s in c["farmer"]["name"].lower()
            or s in c["farmer"]["village"].lower()
            or s in c["farmer"]["district"].lower()
            or s in c["parcel"]["survey_number"].lower()
        ]

    reverse = sort_dir != "asc"
    if sort_by == "score":
        items.sort(key=lambda x: x["evidence_completeness_score"], reverse=reverse)
    elif sort_by == "disaster_date":
        items.sort(key=lambda x: x["disaster_date"], reverse=reverse)
    elif sort_by == "id":
        items.sort(key=lambda x: x["id"], reverse=reverse)
    else:
        items.sort(key=lambda x: x["updated_at"], reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    return {
        "items": items[start : start + page_size],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
        "is_synthetic": True,
    }


@router.post("/claims", status_code=201)
def create_claim(payload: ClaimCreateRequest, db: Session = Depends(get_db)):
    seq = db.query(Claim).count() + 1
    claim_id = f"BS-2026-{payload.state_code.upper()[:2]}-{seq:03d}"
    size = 0.0024
    geometry = payload.geometry or {
        "type": "Polygon",
        "coordinates": [[
            [payload.lng - size, payload.lat - size * 0.7],
            [payload.lng + size, payload.lat - size * 0.65],
            [payload.lng + size * 0.9, payload.lat + size * 0.75],
            [payload.lng - size * 0.9, payload.lat + size * 0.7],
            [payload.lng - size, payload.lat - size * 0.7],
        ]],
    }
    now = utc_now()
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    try:
        m_idx = max(0, min(11, int(payload.disaster_date[5:7]) - 1))
    except Exception:
        m_idx = 6
    ndvi_series = [
        {
            "month": m,
            "date": f"2026-{i + 1:02d}-15",
            "ndvi": 0.72 if i == m_idx - 1 else (0.34 if i == m_idx else round(0.42 + (i % 4) * 0.06, 2)),
            "baseline": 0.55,
            "cloud_cover_pct": 48 if i == m_idx else 16,
            "source": "Sentinel-2 L2A (synthetic)",
        }
        for i, m in enumerate(months)
    ]

    geo_analysis = analyze_parcel_geospatial(
        geometry=geometry,
        disaster_type=payload.disaster_type,
        disaster_date=payload.disaster_date,
        ndvi_series=ndvi_series,
    )
    effective_area = geo_analysis["geodesic_area_ha"] if payload.geometry else payload.area_ha
    sar_overlap = geo_analysis["sentinel1_sar"]["spatial_polygon_overlap_pct"]
    fire_dist = geo_analysis["nasa_firms"]["distance_km"]
    if payload.disaster_type == "flood":
        overlap_pct = sar_overlap if sar_overlap > 0 else 72.0
    else:
        overlap_pct = 82.0 if (fire_dist is not None and fire_dist <= 5.0) else 64.0

    claim = Claim(
        id=claim_id,
        created_at=now,
        updated_at=now,
        status="submitted",
        disaster_type=payload.disaster_type,
        disaster_date=payload.disaster_date,
        season=payload.season,
        farmer_name=payload.farmer_name,
        farmer_phone=payload.farmer_phone,
        tenure_type=payload.tenure_type,
        village=payload.village,
        district=payload.district,
        state=payload.state,
        parcel_id=f"PRC-{claim_id[-6:]}",
        survey_number=payload.survey_number or f"NEW-{seq:03d}",
        area_ha=effective_area,
        estimated_affected_ha=round(effective_area * (overlap_pct / 100.0), 2),
        center_lat=payload.lat,
        center_lng=payload.lng,
        geometry=geometry,
        parcel_source="Farmer-drawn polygon (geodesic)" if payload.geometry else "Survey reference (synthetic)",
        declared_crops=payload.declared_crops,
        boundary_quality=0.82 if payload.geometry else 0.65,
        disaster_overlap_pct=overlap_pct,
        ndvi_continuity=0.78,
        ndvi_series=ndvi_series,
        satellite_sources=[
            {"provider": "Copernicus Sentinel-2 L2A", "acquisition_date": payload.disaster_date, "metric": "NDVI time-series (synthetic)", "synthetic": True},
            {"provider": "Copernicus Sentinel-1 GRD SAR" if payload.disaster_type == "flood" else "NASA FIRMS VIIRS 375m", "acquisition_date": payload.disaster_date, "metric": "Disaster overlay (synthetic)", "synthetic": True},
        ],
    )
    db.add(claim)
    db.flush()

    for idx, doc in enumerate(payload.documents):
        db.add(DocumentRecord(
            id=f"{claim_id}-DOC-{idx + 1}",
            claim_id=claim_id,
            title=doc.name,
            doc_type="uploaded_evidence",
            uploaded_at=now,
            file_size_kb=max(1, round((doc.size or 1024) / 1024)),
            condition=doc.condition or "Readable",
            sha256=sha256_hex(f"{claim_id}:{doc.name}:{now}"),
        ))

    append_audit(db, claim, "claim_created", "farmer", payload.farmer_name, {
        "summary": f"New {payload.disaster_type} claim registered for survey {claim.survey_number}",
        "claim_id": claim_id,
    })
    db.flush()
    refresh_score(claim)
    db.commit()
    db.refresh(claim)
    return serialize_claim(claim)


@router.get("/claims/{claim_id}")
def get_claim(claim_id: str, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail=f'Claim "{claim_id}" not found.')
    return serialize_claim(claim)


@router.patch("/claims/{claim_id}")
def update_claim(claim_id: str, payload: ClaimUpdateRequest, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail=f'Claim "{claim_id}" not found.')
    if payload.status and payload.status != claim.status:
        claim.status = payload.status
        append_audit(db, claim, "status_updated", payload.actor_role, payload.actor_name, {
            "summary": f'Status updated to "{payload.status}"',
            "status": payload.status,
        })
    if payload.remark and payload.remark.strip():
        rem = OfficerRemark(
            id=f"{claim.id}-REM-{len(claim.officer_remarks) + 1}",
            claim_id=claim.id,
            author=payload.actor_name,
            role="officer",
            text=payload.remark.strip(),
            timestamp=utc_now(),
        )
        db.add(rem)
        append_audit(db, claim, "officer_remark", "officer", payload.actor_name, {
            "summary": f'Officer remark: "{rem.text[:60]}"',
        })
    db.flush()
    refresh_score(claim)
    db.commit()
    db.refresh(claim)
    return serialize_claim(claim)


@router.get("/claims/{claim_id}/attestations")
def list_attestations(claim_id: str, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail=f'Claim "{claim_id}" not found.')
    return serialize_claim(claim)["attestations"]


@router.post("/claims/{claim_id}/attestations", status_code=201)
def create_attestation(claim_id: str, payload: AttestationCreateRequest, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail=f'Claim "{claim_id}" not found.')

    now = utc_now()
    aid = f"{claim_id}-ATT-{len(claim.attestations) + 1}"
    dev_hash = payload.device_hash or sha256_hex(f"{payload.name}:{payload.phone}")[:16]

    flags, conflict_note = evaluate_attestation_flags(
        existing_device_hashes=[a.device_hash for a in claim.attestations],
        existing_names=[a.name for a in claim.attestations],
        new_device_hash=dev_hash,
        new_name=payload.name,
        declared_crops=claim.declared_crops or [],
        observed_crop=payload.crop_observed,
    )
    rh = hash_attestation_payload(
        att_id=aid,
        claim_id=claim_id,
        name=payload.name,
        role=payload.role,
        crop_observed=payload.crop_observed,
        date_range=payload.date_range or claim.disaster_date,
        timestamp=now,
    )
    att = Attestation(
        id=aid,
        claim_id=claim_id,
        name=payload.name,
        role=payload.role,
        relationship_label=payload.relationship,
        phone_masked=mask_phone(payload.phone),
        crop_observed=payload.crop_observed,
        observation=payload.observation,
        date_range=payload.date_range or claim.disaster_date,
        confidence=payload.confidence,
        geotag=payload.geotag,
        timestamp=now,
        device_hash=dev_hash,
        flags=flags,
        conflict_note=conflict_note,
        record_hash=rh,
    )
    db.add(att)
    append_audit(db, claim, "attestation_added", payload.role, payload.name, {
        "summary": f"{payload.role} attestation added ({payload.confidence})",
        "attestation_id": aid,
    })
    db.flush()
    ev = refresh_score(claim)
    db.commit()

    return {
        "attestation": {
            "id": att.id,
            "claim_id": att.claim_id,
            "name": att.name,
            "role": att.role,
            "relationship": att.relationship_label,
            "crop_observed": att.crop_observed,
            "observation": att.observation,
            "date_range": att.date_range,
            "confidence": att.confidence,
            "flags": att.flags,
            "conflict_note": att.conflict_note,
            "record_hash": att.record_hash,
            "timestamp": att.timestamp,
        },
        "updated_score": ev["total_score"],
        "confidence_label": ev["confidence_label"],
    }


@router.get("/claims/{claim_id}/evidence")
def get_evidence(claim_id: str, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail=f'Claim "{claim_id}" not found.')
    return evaluate_evidence(serialize_claim(claim))


@router.get("/claims/{claim_id}/score")
def get_score(claim_id: str, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail=f'Claim "{claim_id}" not found.')
    ev = evaluate_evidence(serialize_claim(claim))
    return {
        "claim_id": ev["claim_id"],
        "total_score": ev["total_score"],
        "confidence_label": ev["confidence_label"],
        "weights": ev["weights"],
        "sub_scores": ev["sub_scores"],
        "disclaimer": ev["disclaimer"],
    }


@router.get("/claims/{claim_id}/geospatial")
def get_geospatial_analysis(claim_id: str, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail=f'Claim "{claim_id}" not found.')
    data = serialize_claim(claim)
    return {
        "claim_id": claim.id,
        **analyze_parcel_geospatial(
            geometry=data["parcel"]["geometry"],
            disaster_type=data["disaster_type"],
            disaster_date=data["disaster_date"],
            ndvi_series=data["ndvi_series"],
        ),
    }


@router.get("/claims/{claim_id}/packet.pdf")
def download_packet_pdf(claim_id: str, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail=f'Claim "{claim_id}" not found.')
    data = serialize_claim(claim)
    ev = evaluate_evidence(data)
    pdf_bytes = generate_claim_packet_pdf(data, ev)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{claim_id}-packet.pdf"'},
    )


@router.get("/verify/{claim_id}")
def verify_claim(claim_id: str, h: Optional[str] = None, db: Session = Depends(get_db)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        return {
            "claim_id": claim_id,
            "status": "NOT_FOUND",
            "hash_matched": False,
            "chain_intact": False,
            "record_count": 0,
            "disclaimer": DECISION_SUPPORT_DISCLAIMER,
        }
    data = serialize_claim(claim)
    chain_intact, chain_reason = verify_hash_chain(data["audit_chain"])
    computed_short = claim.head_hash[:8]
    provided = (h or "").strip().lower()
    hash_matched = (not provided) or (provided == computed_short.lower()) or (provided == claim.head_hash.lower())
    status = "VALID" if (chain_intact and hash_matched) else "TAMPERED"

    # Zero personal data exposed on public verification endpoint
    return {
        "claim_id": claim.id,
        "status": status,
        "hash_matched": hash_matched,
        "chain_intact": chain_intact,
        "chain_reason": chain_reason,
        "record_count": len(data["audit_chain"]),
        "head_hash": claim.head_hash,
        "provided_short_hash": provided or None,
        "computed_short_hash": computed_short,
        "disaster_type": claim.disaster_type,
        "district": claim.district,
        "state": claim.state,
        "evidence_completeness_score": claim.evidence_completeness_score,
        "confidence_label": claim.confidence_label,
        "last_updated_utc": claim.updated_at,
        "disclaimer": (
            "Integrity verification confirms record tamper-evidence only. "
            "It does not establish legal ownership, compensation eligibility, or claim approval."
        ),
    }


@router.get("/dashboard/summary")
def dashboard_summary(db: Session = Depends(get_db)):
    claims = [serialize_claim(c) for c in db.query(Claim).all()]
    total = len(claims)
    avg_score = round(sum(c["evidence_completeness_score"] for c in claims) / total) if total else 0

    buckets = [
        {"range": "0-29", "min": 0, "max": 29, "count": 0},
        {"range": "30-49", "min": 30, "max": 49, "count": 0},
        {"range": "50-69", "min": 50, "max": 69, "count": 0},
        {"range": "70-84", "min": 70, "max": 84, "count": 0},
        {"range": "85-100", "min": 85, "max": 100, "count": 0},
    ]
    month_map: Dict[str, Dict[str, Any]] = {}
    village_map: Dict[str, int] = {}

    for c in claims:
        sc = c["evidence_completeness_score"]
        for b in buckets:
            if b["min"] <= sc <= b["max"]:
                b["count"] += 1
                break
        m = c["disaster_date"][:7]
        month_map.setdefault(m, {"month": m, "flood": 0, "fire": 0})
        month_map[m][c["disaster_type"]] += 1
        vk = f"{c['farmer']['village']} ({c['farmer']['district']})"
        village_map[vk] = village_map.get(vk, 0) + 1

    by_village = sorted(
        [{"village": k, "count": v} for k, v in village_map.items()],
        key=lambda x: x["count"],
        reverse=True,
    )[:8]

    return {
        "kpis": {
            "total_claims": total,
            "avg_score": avg_score,
            "high_uncertainty": sum(1 for c in claims if c["evidence_completeness_score"] < 50 or c["uncertainty_count"] >= 2),
            "flagged_inconsistencies": sum(1 for c in claims if c["inconsistency_count"] > 0),
            "awaiting_review": sum(1 for c in claims if c["status"] in {"submitted", "under_review", "needs_evidence"}),
            "flood_claims": sum(1 for c in claims if c["disaster_type"] == "flood"),
            "fire_claims": sum(1 for c in claims if c["disaster_type"] == "fire"),
        },
        "score_distribution": buckets,
        "claims_over_time": sorted(month_map.values(), key=lambda x: x["month"]),
        "evidence_sources": [
            {"name": "Sentinel-2 NDVI", "count": sum(1 for c in claims if c["ndvi_continuity"] >= 0.5)},
            {"name": "SAR / FIRMS", "count": sum(1 for c in claims if c["disaster_overlap_pct"] >= 50)},
            {"name": "Bhuvan Boundary", "count": sum(1 for c in claims if c["boundary_quality"] >= 0.7)},
            {"name": "2+ Attestations", "count": sum(1 for c in claims if len(c["attestations"]) >= 2)},
            {"name": "Surviving Docs", "count": sum(1 for c in claims if len(c["documents"]) > 0)},
        ],
        "by_village": by_village,
        "filters": {
            "districts": sorted({c["farmer"]["district"] for c in claims}),
            "villages": sorted({c["farmer"]["village"] for c in claims}),
        },
        "is_synthetic": True,
    }


@router.get("/parcels/geojson")
def parcels_geojson(db: Session = Depends(get_db)):
    claims = [serialize_claim(c) for c in db.query(Claim).all()]
    features = [
        {
            "type": "Feature",
            "properties": {
                "claim_id": c["id"],
                "parcel_id": c["parcel"]["parcel_id"],
                "survey_number": c["parcel"]["survey_number"],
                "farmer_name": c["farmer"]["name"],
                "village": c["farmer"]["village"],
                "district": c["farmer"]["district"],
                "state": c["farmer"]["state"],
                "disaster_type": c["disaster_type"],
                "area_ha": c["parcel"]["area_ha"],
                "estimated_affected_ha": c["parcel"]["estimated_affected_ha"],
                "disaster_overlap_pct": c["disaster_overlap_pct"],
                "score": c["evidence_completeness_score"],
                "confidence_label": c["confidence_label"],
                "status": c["status"],
            },
            "geometry": c["parcel"]["geometry"],
        }
        for c in claims
    ]
    return {
        "parcels": {"type": "FeatureCollection", "features": features, "metadata": {"is_synthetic": True}},
        "sar_flood": {
            "type": "FeatureCollection",
            "metadata": {"source": "Sentinel-1 GRD SAR (synthetic demonstration layer)", "is_synthetic": True},
            "features": [
                {
                    "type": "Feature",
                    "properties": {
                        "id": p["id"],
                        "district": p["district"],
                        "acquired": p["acquired"],
                        "label": p["label"],
                        "confidence": p["confidence"],
                    },
                    "geometry": {"type": "Polygon", "coordinates": [p["ring"]]},
                }
                for p in SAR_FLOOD_POLYGONS
            ],
        },
        "firms_fire": FIRMS_HOTSPOTS,
    }
