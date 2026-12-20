# BHOOMI-SHIELD

> **Geospatial Intelligence Platform for Disaster Compensation Claim Reconstruction**

> **Decision-Support Disclaimer:** BHOOMI-SHIELD strictly supports authorized government officials with traceable evidence reconstruction. It **does not** establish legal ownership, determine compensation eligibility, or approve/reject claims. All final decisions remain under the authority of designated officials.

## Features Implemented (All Phases 1–8 Complete)

- **Earth + Satellite Design System**: Deep forest green (`#14532d`), soil brown, satellite-night navy (`#0b1b2b`), warm wheat (`#f5e9c8`), dark/light mode, topographic contour backgrounds, glassmorphism overlays, WCAG AA focus styles, and **English / Hindi / Marathi** i18n (`react-i18next`).
- **Role-Based Portals (Mock Auth)**: Landing page with animated satellite visual, Role Select Login, **Farmer Portal** + **7-step Claim Registration Wizard** (with interactive Leaflet parcel drawing), **Witness / Village Official Portal** (with SHA-256 hash receipt), **Officer Dashboard** (5 KPIs, filters, sortable/paginated table, regional Leaflet map with SAR/FIRMS layers, 4 Recharts charts), **Hero Claim Review Screen** (split map + before/after blend slider, NDVI chart, 7 tabs, animated radial `ScoreGauge`, missing/uncertainty disclosures, audit hash chain, officer remarks), **Public QR Verify Page** (zero personal data exposed), and **Methodology Page**.
- **Complete FastAPI Backend (`backend/`)**: SQLAlchemy + SQLite seeded with **28 realistic synthetic claims** across 5 districts (`Kolhapur`, `Dhemaji`, `Nagaon`, `Mayurbhanj`, `Nainital`), configurable scoring weights (`scoring.py`), explainable evidence engine (`evidence_engine.py`), attestation duplicate/same-device detection (`attestation.py`), canonical JSON SHA-256 hash chaining (`hashing.py`), QR code PNG generation (`qr_service.py`), and multi-page ReportLab PDF claim dossier with embedded QR & Matplotlib NDVI chart (`pdf_service.py`).
- **Automated Tests & Docs**: `pytest` suite (`backend/tests/test_bhoomi_shield.py`), `Vitest` + React Testing Library suite (`frontend/src/test/components.test.jsx`), `docs/API_CONTRACT.md`, `docs/TESTING.md`, and `docs/DEMO_SCRIPT.md`.

## Quick Start

### Option A — Frontend Only (Synthetic Mock Mode, Default)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Mock mode runs automatically via `VITE_USE_MOCK=true` in `frontend/.env`.

### Option B — Full Stack (Live FastAPI + ReportLab PDF + QR)
**Terminal 1 — Backend:**
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Backend API docs: `http://localhost:8000/docs`

**Terminal 2 — Frontend (Connected to Live Backend):**
Set `VITE_USE_MOCK=false` in `frontend/.env`, then:
```bash
cd frontend
npm install
npm run dev
```

### Option C — Docker Compose
```bash
docker-compose up --build
```

## Running Tests & Production Build

```bash
# Frontend tests & build
cd frontend
npm test
npm run build

# Backend tests
cd backend
pytest
```

## Notice on Synthetic Data
All parcel polygons, Sentinel-2 NDVI time-series, Sentinel-1 SAR inundation zones, NASA FIRMS fire hotspots, farmer names, claims, and attestations are **synthetic demo data** provided strictly for demonstration and testing.
