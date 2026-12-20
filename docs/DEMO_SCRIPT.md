# BHOOMI-SHIELD — 3-Minute Demo Script

> **Opening Note:** Always frame BHOOMI-SHIELD as a **decision-support platform** — it reconstructs traceable evidence and surfaces uncertainty, leaving legal ownership and compensation decisions solely to authorized government officials.

## 0:00 – 0:30 | Landing Page & Problem Context
- Open `http://localhost:5173`.
- Highlight the Earth + Satellite visual, the **decision-support disclaimer banner**, and the **EN / हिं / मरा** language switcher (toggle Hindi/Marathi briefly for impact).

## 0:30 – 1:10 | Register a Claim (Farmer Role)
- Click **Enter Platform** → choose **Farmer**.
- Click **Register New Claim**.
- Walk quickly through the 7-step wizard: keep **Kolhapur (Flood)**, click **Use Demo Parcel Outline** on the Leaflet map, pick **Sugarcane**, skip or drop a damaged document, review, and click **Submit Claim Draft**.
- Show the newly generated **Claim ID**, **SHA-256 genesis hash**, and shareable **witness invite link**.

## 1:10 – 1:45 | Community Attestation (Witness / Official Role)
- Click **Switch Role** → choose **Village Official**.
- Select the claim you just created (or `BS-2026-MH-003`), enter an observation, keep geotag checked, and submit.
- Point out the **SHA-256 receipt hash** and **updated completeness score**.

## 1:45 – 2:30 | Officer Dashboard & Hero Claim Review Screen
- Switch Role → **Government Officer**.
- Briefly show the **5 KPI cards**, filter by `Kolhapur` or `Mayurbhanj`, pan the **Regional Leaflet Map** (toggle SAR Flood / FIRMS Fire), and show the **4 Recharts analytics panels**.
- Click **Open** on **`BS-2026-MH-001`** (high-completeness flood claim) or **`BS-2026-MH-003`** (conflict/cloud-gap claim).
- Drag the **Before / Post-Disaster Layer Blend** slider on the map.
- Click through tabs: **Satellite Evidence** (NDVI drop at disaster date), **Attestations**, **Missing & Uncertain**, **Audit Trail** (hash chain), and **Claim Packet**.
- Emphasize there is **no Approve/Reject button** — only **Forward for Official Decision**.

## 2:30 – 3:00 | Download PDF, QR Verify & Tamper Test
- Click **Download Claim Packet** (full ReportLab QR-embedded PDF when running against live FastAPI backend).
- Click **Open Public QR Verify Page** → verify shows **`VALID`** with **zero personal farmer data**.
- Click **Simulate tampered hash** (`deadbeef`) → instantly flags **`TAMPERED`**.
