# BHOOMI-SHIELD Testing Matrix

## Backend Tests (`cd backend && pytest`)

| ID | Test | Purpose | Expected Result |
|---|---|---|---|
| BE-01 | `test_scoring_no_evidence` | Claim with zero satellite/docs/witness evidence | Score < 20, `Low` confidence, missing items flagged |
| BE-02 | `test_scoring_full_evidence` | Claim with 12/12 NDVI, 95% SAR, 2 neighbours + official + docs | Score >= 90, `High` confidence, no inconsistencies |
| BE-03 | `test_scoring_conflicting_evidence` | Same-device flag + witness crop/date mismatch | >= 2 inconsistencies surfaced |
| BE-04 | `test_hash_chain_tamper_detection` | Modify genesis record hash after chain creation | `verify_hash_chain()` returns `False` |
| BE-05 | `test_qr_payload_and_png` | Generate QR code bytes for claim ID + short hash | URL contains `/verify/{id}?h=...` and output starts with PNG header |
| BE-06 | `test_api_contract_and_pdf_smoke` | Exercise `/health`, `/api/claims`, `/evidence`, `/score`, `/packet.pdf`, `/verify`, `/dashboard/summary`, `/parcels/geojson` | All 200 OK, PDF starts with `%PDF`, verify hides PII & detects `deadbeef` as `TAMPERED` |

## Frontend Tests (`cd frontend && npm test`)

| ID | Test | Purpose | Expected Result |
|---|---|---|---|
| FE-01 | `ScoreGauge` (High) | Score 88 | Displays `88` and `High confidence` |
| FE-02 | `ScoreGauge` (Low) | Score 32 | Displays `32` and `Low confidence` |
| FE-03 | `VerifyPage` (Valid) | Click Verify on `BS-2026-MH-001` | Displays `VALID` without exposing farmer PII |
| FE-04 | `VerifyPage` (Tampered) | Simulate tampered hash `deadbeef` | Displays `TAMPERED` warning card |

## Manual End-to-End Checklist
1. Switch languages (`EN` / `हिं` / `मरा`) and dark/light mode across public and dashboard screens.
2. Register a claim in the 7-step Farmer Wizard (use demo parcel outline on Leaflet map).
3. Submit a neighbour attestation & a village official attestation; confirm completeness score rises and same-device/crop-mismatch flags appear when triggered.
4. Filter Officer Dashboard by district (`Kolhapur`, `Dhemaji`, `Mayurbhanj`, `Nainital`), disaster type, and score tier.
5. Open `BS-2026-MH-003` (conflicting claim) in Claim Review and verify the red inconsistency banner, amber cloud gap disclosure, NDVI ReferenceLine, and before/after slider.
6. Confirm NO screen displays "Approved", "Eligible", or "Guaranteed" compensation labels.
