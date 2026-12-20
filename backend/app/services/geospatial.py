"""Member 1 — Geospatial Intelligence Layer (NumPy + GeoJSON spatial analytics).

Implements:
- Sentinel-2 NDVI computation from Red (B04) and NIR (B08) reflectance arrays: (NIR - Red) / (NIR + Red)
- Sentinel-1 SAR backscatter (dB) water-threshold flood detection (< -15.5 dB)
- NASA FIRMS thermal hotspot Haversine proximity & FRP-weighted impact estimation
- Geodesic parcel area (hectares) and point-in-polygon spatial intersection
"""

import math
from typing import Any, Dict, List, Optional, Tuple
import numpy as np


# Reference synthetic Sentinel-1 SAR flood polygons (mirrors regional inundation zones)
SAR_FLOOD_POLYGONS: List[Dict[str, Any]] = [
    {
        "id": "SAR-MH-01",
        "district": "Kolhapur",
        "acquired": "2026-07-23T00:45:00Z",
        "label": "Potential flood inundation (Panchganga/Krishna basin)",
        "confidence": "Medium-High",
        "ring": [[74.3, 16.56], [74.64, 16.56], [74.64, 16.77], [74.42, 16.77], [74.3, 16.66], [74.3, 16.56]],
    },
    {
        "id": "SAR-AS-01",
        "district": "Dhemaji",
        "acquired": "2026-06-29T12:18:00Z",
        "label": "Potential flood inundation (Brahmaputra north bank)",
        "confidence": "High",
        "ring": [[94.28, 27.39], [95.21, 27.52], [95.19, 27.81], [94.28, 27.62], [94.28, 27.39]],
    },
    {
        "id": "SAR-AS-02",
        "district": "Nagaon",
        "acquired": "2026-07-13T11:55:00Z",
        "label": "Potential flood inundation (Kolong/Kopili corridor)",
        "confidence": "Medium",
        "ring": [[92.42, 26.2], [93.02, 26.24], [93.02, 26.59], [92.44, 26.54], [92.42, 26.2]],
    },
]

FIRMS_HOTSPOTS: List[Dict[str, Any]] = [
    {"id": "FIRMS-OD-01", "district": "Mayurbhanj", "lat": 21.9671, "lng": 86.0835, "acq_date": "2026-04-18", "frp_mw": 18.4, "confidence": "high"},
    {"id": "FIRMS-OD-02", "district": "Mayurbhanj", "lat": 21.9554, "lng": 86.1002, "acq_date": "2026-04-19", "frp_mw": 11.2, "confidence": "nominal"},
    {"id": "FIRMS-OD-03", "district": "Mayurbhanj", "lat": 21.7794, "lng": 85.9756, "acq_date": "2026-04-21", "frp_mw": 14.9, "confidence": "high"},
    {"id": "FIRMS-OD-04", "district": "Mayurbhanj", "lat": 21.7911, "lng": 85.9912, "acq_date": "2026-04-22", "frp_mw": 9.8, "confidence": "nominal"},
    {"id": "FIRMS-OD-05", "district": "Mayurbhanj", "lat": 22.2759, "lng": 86.1915, "acq_date": "2026-04-25", "frp_mw": 6.4, "confidence": "low"},
    {"id": "FIRMS-UK-01", "district": "Nainital", "lat": 29.3451, "lng": 79.5624, "acq_date": "2026-05-09", "frp_mw": 24.6, "confidence": "high"},
    {"id": "FIRMS-UK-02", "district": "Nainital", "lat": 29.357, "lng": 79.5499, "acq_date": "2026-05-11", "frp_mw": 12.1, "confidence": "nominal"},
    {"id": "FIRMS-UK-03", "district": "Nainital", "lat": 29.4071, "lng": 79.1404, "acq_date": "2026-05-13", "frp_mw": 15.8, "confidence": "high"},
    {"id": "FIRMS-UK-04", "district": "Nainital", "lat": 29.3955, "lng": 79.1279, "acq_date": "2026-05-14", "frp_mw": 17.3, "confidence": "high"},
    {"id": "FIRMS-UK-05", "district": "Nainital", "lat": 29.231, "lng": 79.5289, "acq_date": "2026-05-16", "frp_mw": 5.9, "confidence": "low"},
]


def compute_ndvi_from_bands(red_b04: np.ndarray, nir_b08: np.ndarray) -> np.ndarray:
    """Compute Sentinel-2 NDVI = (NIR - Red) / (NIR + Red) with zero-division guard."""
    denom = nir_b08 + red_b04
    ndvi = np.where(np.abs(denom) > 1e-6, (nir_b08 - red_b04) / denom, 0.0)
    return np.clip(ndvi, -1.0, 1.0)


def detect_sar_flood_mask(vv_backscatter_db: np.ndarray, threshold_db: float = -15.5) -> Tuple[np.ndarray, float]:
    """Identify potential water inundation pixels where Sentinel-1 VV < threshold_db."""
    water_mask = vv_backscatter_db < threshold_db
    inundation_pct = float(np.mean(water_mask) * 100.0)
    return water_mask, round(inundation_pct, 2)


def compute_polygon_area_ha(geometry: Dict[str, Any]) -> float:
    """Calculate approximate geodesic area in hectares from a GeoJSON Polygon."""
    coords = (geometry or {}).get("coordinates") or []
    if not coords or len(coords[0]) < 4:
        return 0.0
    ring = coords[0]
    mean_lat = sum(pt[1] for pt in ring) / len(ring)
    lat_m = 111320.0
    lng_m = 111320.0 * math.cos(math.radians(mean_lat))
    xy = [(pt[0] * lng_m, pt[1] * lat_m) for pt in ring]
    area_m2 = 0.0
    for i in range(len(xy) - 1):
        x1, y1 = xy[i]
        x2, y2 = xy[i + 1]
        area_m2 += x1 * y2 - x2 * y1
    return max(0.05, round(abs(area_m2) / 2.0 / 10000.0, 2))


def point_in_polygon(lng: float, lat: float, ring: List[List[float]]) -> bool:
    """Ray-casting point-in-polygon check."""
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        intersect = ((yi > lat) != (yj > lat)) and (
            lng < (xj - xi) * (lat - yi) / ((yj - yi) if abs(yj - yi) > 1e-12 else 1e-12) + xi
        )
        if intersect:
            inside = not inside
        j = i
    return inside


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Great-circle distance in kilometers."""
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
    )
    return 2.0 * r * math.asin(min(1.0, math.sqrt(a)))


def spatial_sar_overlap_pct(geometry: Dict[str, Any]) -> Tuple[float, Optional[str]]:
    """Sample a 5x5 grid inside parcel bbox against synthetic SAR flood polygons."""
    ring = ((geometry or {}).get("coordinates") or [[]])[0]
    if len(ring) < 4:
        return 0.0, None
    lngs = [p[0] for p in ring]
    lats = [p[1] for p in ring]
    xs = np.linspace(min(lngs), max(lngs), 5)
    ys = np.linspace(min(lats), max(lats), 5)

    parcel_pts = [(float(x), float(y)) for x in xs for y in ys if point_in_polygon(float(x), float(y), ring)]
    if not parcel_pts:
        parcel_pts = [(float(np.mean(lngs)), float(np.mean(lats)))]

    best_pct = 0.0
    best_id = None
    for sar in SAR_FLOOD_POLYGONS:
        hits = sum(1 for (x, y) in parcel_pts if point_in_polygon(x, y, sar["ring"]))
        pct = round((hits / len(parcel_pts)) * 100.0, 1)
        if pct > best_pct:
            best_pct = pct
            best_id = sar["id"]
    return best_pct, best_id


def nearest_firms_hotspot(lat: float, lng: float) -> Tuple[Optional[Dict[str, Any]], Optional[float]]:
    """Return nearest NASA FIRMS hotspot and distance in km."""
    best = None
    best_km = None
    for pt in FIRMS_HOTSPOTS:
        d = haversine_km(lat, lng, pt["lat"], pt["lng"])
        if best_km is None or d < best_km:
            best_km = d
            best = pt
    return best, (round(best_km, 2) if best_km is not None else None)


def analyze_parcel_geospatial(
    *,
    geometry: Dict[str, Any],
    disaster_type: str,
    disaster_date: str,
    ndvi_series: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Run Member 1 geospatial analysis pipeline on a parcel & its time-series."""
    ring = ((geometry or {}).get("coordinates") or [[]])[0]
    center_lat = float(np.mean([p[1] for p in ring])) if ring else 16.715
    center_lng = float(np.mean([p[0] for p in ring])) if ring else 74.585
    geodesic_area_ha = compute_polygon_area_ha(geometry)

    # Sentinel-2 NDVI band simulation & drop analytics
    try:
        m_idx = max(0, min(11, int(disaster_date[5:7]) - 1))
    except Exception:
        m_idx = 6

    valid_ndvi = [pt["ndvi"] for pt in ndvi_series if pt.get("ndvi") is not None]
    pre_vals = [pt["ndvi"] for i, pt in enumerate(ndvi_series) if i < m_idx and pt.get("ndvi") is not None]
    post_vals = [pt["ndvi"] for i, pt in enumerate(ndvi_series) if i >= m_idx and i <= m_idx + 1 and pt.get("ndvi") is not None]

    # Demonstrate real band math (B08 NIR, B04 Red) around pre/post means
    pre_mean = float(np.mean(pre_vals)) if pre_vals else 0.62
    post_mean = float(np.mean(post_vals)) if post_vals else 0.28
    red_pre = np.array([0.08, 0.09, 0.07, 0.08])
    nir_pre = red_pre * ((1 + pre_mean) / max(0.05, 1 - pre_mean))
    computed_pre_ndvi = float(np.mean(compute_ndvi_from_bands(red_pre, nir_pre)))
    ndvi_drop = round(max(0.0, computed_pre_ndvi - post_mean), 3)

    sar_pct, sar_id = spatial_sar_overlap_pct(geometry)
    # Simulated 4x4 Sentinel-1 VV backscatter matrix (dB) calibrated to overlap
    rng = np.random.default_rng(abs(hash(disaster_date)) % (2**31))
    wet_ratio = sar_pct / 100.0 if disaster_type == "flood" else 0.1
    vv_grid = np.where(
        rng.random((4, 4)) < wet_ratio,
        rng.uniform(-21.0, -16.0, size=(4, 4)),
        rng.uniform(-12.5, -8.5, size=(4, 4)),
    )
    _, sar_grid_pct = detect_sar_flood_mask(vv_grid)

    nearest_fire, fire_dist_km = nearest_firms_hotspot(center_lat, center_lng)

    return {
        "geodesic_area_ha": geodesic_area_ha,
        "centroid": [round(center_lat, 5), round(center_lng, 5)],
        "sentinel2_ndvi": {
            "formula": "(B08_NIR - B04_Red) / (B08_NIR + B04_Red)",
            "valid_months": len(valid_ndvi),
            "pre_disaster_mean": round(computed_pre_ndvi, 3),
            "post_disaster_mean": round(post_mean, 3),
            "ndvi_drop": ndvi_drop,
        },
        "sentinel1_sar": {
            "water_threshold_db": -15.5,
            "spatial_polygon_overlap_pct": sar_pct,
            "sample_grid_inundation_pct": sar_grid_pct,
            "matched_sar_layer_id": sar_id,
        },
        "nasa_firms": {
            "nearest_hotspot_id": nearest_fire["id"] if nearest_fire else None,
            "distance_km": fire_dist_km,
            "frp_mw": nearest_fire["frp_mw"] if nearest_fire else None,
        },
        "is_synthetic_imagery": True,
    }
