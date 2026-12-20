# BHOOMI-SHIELD API Contract (v1)

Base URL: `/api`  
Toggle mock adapter in frontend with `VITE_USE_MOCK=true | false`.

> **Positioning Rule:** Endpoints return **evidence completeness**, **potential damage**, **estimated affected area**, and **uncertainty disclosures**. They never return `approved`, `eligible`, or `guaranteed`.

## Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/claims` | Register a new disaster claim draft and compute initial SHA-256 genesis record |
| `GET` | `/api/claims` | List claims (supports filters: `district`, `village`, `disaster_type`, `min_score`, `max_score`, `status`, `search`, `sort_by`, `sort_dir`, `page`, `page_size`) |
| `GET` | `/api/claims/{id}` | Retrieve full claim dossier including farmer, parcel, NDVI, SAR/FIRMS observations, documents, attestations, audit chain, and officer remarks |
| `PATCH` | `/api/claims/{id}` | Update status (`draft`, `submitted`, `under_review`, `needs_evidence`, `forwarded_for_decision`) or append officer remark (audit-logged) |
| `POST` | `/api/claims/{id}/attestations` | Submit neighbour/witness or village official attestation; appends SHA-256 chained record |
| `GET` | `/api/claims/{id}/attestations` | List attestations for a claim with duplicate / same-device flags |
| `GET` | `/api/claims/{id}/evidence` | Execute evidence reconstruction engine and return full breakdown |
| `GET` | `/api/claims/{id}/score` | Return total score (0-100), confidence label (`Low`/`Medium`/`High`), weights, and category sub-scores |
| `GET` | `/api/claims/{id}/packet.pdf` | Generate downloadable QR-verifiable PDF claim dossier (ReportLab in live backend) |
| `GET` | `/api/verify/{claim_id}?h={short_hash}` | Public integrity check returning `VALID` or `TAMPERED` with **no personal data exposed** |
| `GET` | `/api/dashboard/summary` | Aggregated KPIs, score distribution histogram, disaster-over-time series, evidence-source breakdown, and village-wise counts |
| `GET` | `/api/parcels/geojson` | GeoJSON `FeatureCollection` of parcel boundaries, enriched with `claim_id`, `score`, `disaster_type`, and `status` |

## Evidence Scoring Weights (Total = 100)

| Key | Category | Weight |
|---|---|---|
| `satellite_crop_history` | Satellite crop history (Sentinel-2 NDVI continuity pre-disaster) | 25 |
| `disaster_impact` | Disaster impact confirmation (Sentinel-1 SAR / NASA FIRMS overlap) | 25 |
| `parcel_boundary` | Parcel boundary match quality (Bhuvan / drawn polygon) | 15 |
| `attestations` | Multi-party attestations (count, diversity, official involvement, consistency) | 20 |
| `farmer_declaration_docs` | Farmer declaration and surviving documents | 10 |
| `data_consistency` | Data consistency (absence of contradictions) | 5 |

## Public Verification Response (`GET /api/verify/{claim_id}?h=...`)

```json
{
  "claim_id": "BS-2026-MH-001",
  "status": "VALID",
  "hash_matched": true,
  "chain_intact": true,
  "record_count": 5,
  "head_hash": "a94f...c812",
  "provided_short_hash": "a94f92e1",
  "computed_short_hash": "a94f92e1",
  "disaster_type": "flood",
  "district": "Kolhapur",
  "state": "Maharashtra",
  "evidence_completeness_score": 88,
  "confidence_label": "High",
  "last_updated_utc": "2026-08-19T08:42:00Z",
  "disclaimer": "Integrity verification confirms record tamper-evidence only. It does not establish legal ownership, compensation eligibility, or claim approval."
}
```
