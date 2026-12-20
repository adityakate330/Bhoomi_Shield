"""Configurable transparent scoring weights for BHOOMI-SHIELD evidence completeness."""

from typing import Dict, List

DECISION_SUPPORT_DISCLAIMER = (
    "Decision-support only: BHOOMI-SHIELD reconstructs supporting evidence and highlights "
    "uncertainty. It does not establish legal ownership, determine compensation eligibility, "
    "or approve/reject claims."
)

# Configurable category weights (sum MUST equal 100)
SCORING_WEIGHTS: List[Dict[str, object]] = [
    {
        "key": "satellite_crop_history",
        "label": "Satellite crop history",
        "source": "Sentinel-2 NDVI",
        "weight": 25,
    },
    {
        "key": "disaster_impact",
        "label": "Disaster impact confirmation",
        "source": "Sentinel-1 SAR / NASA FIRMS",
        "weight": 25,
    },
    {
        "key": "parcel_boundary",
        "label": "Parcel boundary match quality",
        "source": "ISRO Bhuvan / GeoJSON",
        "weight": 15,
    },
    {
        "key": "attestations",
        "label": "Multi-party attestations",
        "source": "Community + Village Official",
        "weight": 20,
    },
    {
        "key": "farmer_declaration_docs",
        "label": "Declaration & surviving documents",
        "source": "Farmer Declaration",
        "weight": 10,
    },
    {
        "key": "data_consistency",
        "label": "Data consistency",
        "source": "Cross-source checks",
        "weight": 5,
    },
]

WEIGHT_MAP: Dict[str, int] = {item["key"]: int(item["weight"]) for item in SCORING_WEIGHTS}


def get_confidence_label(score: int) -> str:
    if score >= 75:
        return "High"
    if score >= 50:
        return "Medium"
    return "Low"
