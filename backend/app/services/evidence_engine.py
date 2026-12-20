"""Transparent evidence reconstruction engine for BHOOMI-SHIELD."""

from datetime import datetime, timezone
from typing import Any, Dict, List

from app.services.scoring import (
    DECISION_SUPPORT_DISCLAIMER,
    SCORING_WEIGHTS,
    WEIGHT_MAP,
    get_confidence_label,
)


def evaluate_evidence(claim_dict: Dict[str, Any]) -> Dict[str, Any]:
    """Consolidate satellite, parcel, attestation, and document signals into explainable output."""
    available: List[Dict[str, Any]] = []
    missing: List[Dict[str, Any]] = []
    inconsistencies: List[Dict[str, Any]] = []
    uncertainties: List[Dict[str, Any]] = []

    ndvi_series = claim_dict.get("ndvi_series") or []
    valid_months = sum(1 for pt in ndvi_series if pt.get("ndvi") is not None)
    total_months = max(1, len(ndvi_series) or 12)
    continuity_ratio = min(1.0, valid_months / total_months)
    ndvi_continuity = float(claim_dict.get("ndvi_continuity", 0.0))

    # 1. Satellite crop history (25)
    sat_score = round(
        WEIGHT_MAP["satellite_crop_history"] * (ndvi_continuity * 0.65 + continuity_ratio * 0.35)
    )
    if valid_months >= 10:
        available.append(
            {
                "id": "ev-ndvi",
                "category": "satellite_crop_history",
                "title": "Sentinel-2 NDVI multi-temporal crop history",
                "detail": f"{valid_months}/12 monthly observations usable with change at {claim_dict.get('disaster_date')}.",
                "source": "Sentinel-2 L2A",
            }
        )
    else:
        missing.append(
            {
                "id": "ms-ndvi",
                "category": "satellite_crop_history",
                "severity": "medium",
                "title": "Incomplete optical NDVI time-series",
                "detail": f"Only {valid_months}/12 months have usable cloud-free NDVI observations.",
            }
        )

    for pt in ndvi_series:
        if pt.get("ndvi") is None:
            uncertainties.append(
                {
                    "id": f"un-cloud-{pt.get('month', 'gap')}",
                    "severity": "medium",
                    "title": f"Optical cloud gap in {pt.get('month')}",
                    "detail": f"{pt.get('cloud_cover_pct', 0)}% cloud cover prevented Sentinel-2 reading. SAR radar prioritized.",
                }
            )
            break

    # 2. Disaster impact confirmation (25)
    overlap_pct = max(0.0, min(100.0, float(claim_dict.get("disaster_overlap_pct", 0.0))))
    disaster_type = claim_dict.get("disaster_type", "flood")
    area_ha = float((claim_dict.get("parcel") or {}).get("area_ha", claim_dict.get("area_ha", 1.0)))
    est_ha = round((area_ha * overlap_pct) / 100.0, 2)
    impact_score = round(WEIGHT_MAP["disaster_impact"] * (overlap_pct / 100.0))

    if overlap_pct >= 60:
        available.append(
            {
                "id": "ev-impact",
                "category": "disaster_impact",
                "title": (
                    "Sentinel-1 SAR potential inundation overlap"
                    if disaster_type == "flood"
                    else "NASA FIRMS thermal anomaly proximity"
                ),
                "detail": f"Estimated {overlap_pct:.0f}% potential overlap with parcel polygon (est. {est_ha} ha).",
                "source": "Sentinel-1 GRD SAR" if disaster_type == "flood" else "NASA FIRMS VIIRS",
            }
        )
    else:
        missing.append(
            {
                "id": "ms-impact",
                "category": "disaster_impact",
                "severity": "high",
                "title": "Limited satellite disaster overlap",
                "detail": f"Estimated overlap is {overlap_pct:.0f}%. Ground inspection recommended.",
            }
        )
        uncertainties.append(
            {
                "id": "un-overlap",
                "severity": "high",
                "title": "Low disaster footprint overlap",
                "detail": f"Only {overlap_pct:.0f}% of the parcel intersects the detected {disaster_type} layer.",
            }
        )

    # 3. Parcel boundary match quality (15)
    boundary_q = max(0.0, min(1.0, float(claim_dict.get("boundary_quality", 0.0))))
    boundary_score = round(WEIGHT_MAP["parcel_boundary"] * boundary_q)
    if boundary_q >= 0.75:
        available.append(
            {
                "id": "ev-parcel",
                "category": "parcel_boundary",
                "title": "Parcel boundary spatial match",
                "detail": f"Parcel geometry aligns at {round(boundary_q * 100)}% confidence.",
                "source": "ISRO Bhuvan / GeoJSON",
            }
        )
    else:
        missing.append(
            {
                "id": "ms-parcel",
                "category": "parcel_boundary",
                "severity": "medium",
                "title": "Unverified parcel boundary alignment",
                "detail": f"Alignment confidence is {round(boundary_q * 100)}%; corner coordinates require verification.",
            }
        )
        uncertainties.append(
            {
                "id": "un-boundary",
                "severity": "medium",
                "title": "Boundary geometry uncertainty",
                "detail": "Polygon approximated from verbal landmarks or partial survey map.",
            }
        )

    # 4. Multi-party attestations (20)
    attestations = claim_dict.get("attestations") or []
    neighbours = [a for a in attestations if a.get("role") == "witness"]
    officials = [a for a in attestations if a.get("role") == "official"]
    flagged = [a for a in attestations if a.get("flags")]

    att_raw = min(12, len(neighbours) * 6) + min(8, len(officials) * 8)
    if flagged:
        att_raw = max(0, att_raw - 6)
    att_score = min(WEIGHT_MAP["attestations"], att_raw)

    if attestations:
        available.append(
            {
                "id": "ev-att",
                "category": "attestations",
                "title": "Multi-party community attestations",
                "detail": f"{len(neighbours)} neighbour witness(es) and {len(officials)} village official(s) recorded.",
                "source": "Community Attestation Log",
            }
        )
    if len(neighbours) < 2:
        missing.append(
            {
                "id": "ms-att-nb",
                "category": "attestations",
                "severity": "high",
                "title": "Fewer than 2 independent neighbour attestations",
                "detail": f"Currently {len(neighbours)} recorded; protocol recommends at least 2 independent neighbours.",
            }
        )
    if not officials:
        missing.append(
            {
                "id": "ms-att-off",
                "category": "attestations",
                "severity": "medium",
                "title": "No village official attestation yet",
                "detail": "Optional Talathi / Patwari / Gaon Burah attestation strengthens packet completeness.",
            }
        )
    if flagged:
        inconsistencies.append(
            {
                "id": "inc-device",
                "severity": "high",
                "title": "Same-device / duplicate attestation flag",
                "detail": f"{len(flagged)} attestation(s) triggered automated device-fingerprint reuse check.",
            }
        )

    # 5. Farmer declaration & surviving documents (10)
    docs = claim_dict.get("documents") or []
    docs_score = min(WEIGHT_MAP["farmer_declaration_docs"], round(3 + len(docs) * 3.5))
    if docs:
        available.append(
            {
                "id": "ev-docs",
                "category": "farmer_declaration_docs",
                "title": "Surviving / partial supporting documents",
                "detail": f"{len(docs)} supporting file(s) attached alongside farmer declaration.",
                "source": "Farmer Upload",
            }
        )
    else:
        missing.append(
            {
                "id": "ms-docs",
                "category": "farmer_declaration_docs",
                "severity": "medium",
                "title": "No surviving physical documents uploaded",
                "detail": "Expected when physical records are destroyed; satellite and witness evidence carry primary weight.",
            }
        )

    # 6. Data consistency (5)
    has_conflict = bool(claim_dict.get("has_conflict")) or any(
        bool(a.get("conflict_note")) for a in attestations
    )
    if has_conflict:
        inconsistencies.append(
            {
                "id": "inc-crop-date",
                "severity": "high",
                "title": "Cross-source date or crop discrepancy",
                "detail": claim_dict.get("conflict_summary")
                or "Witness-reported crop/date range diverges from farmer declaration or NDVI pattern.",
            }
        )
    consistency_score = 1 if has_conflict else (2 if flagged else WEIGHT_MAP["data_consistency"])

    sub_scores = [
        {
            "key": "satellite_crop_history",
            "label": "Satellite crop history",
            "score": sat_score,
            "max_score": WEIGHT_MAP["satellite_crop_history"],
            "source": "Sentinel-2 NDVI",
            "reasoning": f"{valid_months}/{total_months} usable monthly observations; continuity index {round(ndvi_continuity * 100)}%.",
        },
        {
            "key": "disaster_impact",
            "label": "Disaster impact confirmation",
            "score": impact_score,
            "max_score": WEIGHT_MAP["disaster_impact"],
            "source": "Sentinel-1 SAR" if disaster_type == "flood" else "NASA FIRMS",
            "reasoning": f"Estimated {overlap_pct:.0f}% potential parcel overlap with detected {disaster_type} layer.",
        },
        {
            "key": "parcel_boundary",
            "label": "Parcel boundary match quality",
            "score": boundary_score,
            "max_score": WEIGHT_MAP["parcel_boundary"],
            "source": "ISRO Bhuvan / GeoJSON",
            "reasoning": f"Boundary alignment confidence assessed at {round(boundary_q * 100)}%.",
        },
        {
            "key": "attestations",
            "label": "Multi-party attestations",
            "score": att_score,
            "max_score": WEIGHT_MAP["attestations"],
            "source": "Community + Official",
            "reasoning": f"{len(neighbours)} neighbour(s), {len(officials)} official(s)"
            + (f"; {len(flagged)} flagged." if flagged else "."),
        },
        {
            "key": "farmer_declaration_docs",
            "label": "Declaration & surviving documents",
            "score": docs_score,
            "max_score": WEIGHT_MAP["farmer_declaration_docs"],
            "source": "Farmer Declaration",
            "reasoning": f"Declaration present with {len(docs)} surviving document(s).",
        },
        {
            "key": "data_consistency",
            "label": "Data consistency",
            "score": consistency_score,
            "max_score": WEIGHT_MAP["data_consistency"],
            "source": "Cross-source checks",
            "reasoning": (
                "Contradiction detected between declaration, witness dates, or NDVI crop pattern."
                if has_conflict
                else (
                    "Device-reuse flag lowered consistency score."
                    if flagged
                    else "No material contradictions detected across available sources."
                )
            ),
        },
    ]

    total_score = max(0, min(100, sum(s["score"] for s in sub_scores)))

    return {
        "claim_id": claim_dict.get("id", ""),
        "total_score": total_score,
        "confidence_label": get_confidence_label(total_score),
        "weights": SCORING_WEIGHTS,
        "sub_scores": sub_scores,
        "available_evidence": available,
        "missing_evidence": missing,
        "inconsistencies": inconsistencies,
        "uncertainties": uncertainties,
        "computed_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "disclaimer": DECISION_SUPPORT_DISCLAIMER,
    }
