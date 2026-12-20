"""Seed SQLite database with 28 realistic synthetic claims across 5 districts."""

import math
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models.entities import Attestation, AuditEvent, Claim, DocumentRecord, OfficerRemark
from app.services.attestation import hash_attestation_payload
from app.services.evidence_engine import evaluate_evidence
from app.services.hashing import compute_record_hash, sha256_hex

MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

SEED_SPECS = [
    ("BS-2026-MH-001", "Ramesh Patil", "+91-98230-41102", "Shirol", "Kolhapur", "Maharashtra", "flood", "2026-07-22", 6, 16.7312, 74.6012, 1.85, "142/2A", "Sugarcane", "forwarded_for_decision", "Smallholder", 0.94, 88, 0.92, ["7/12 Extract (partial scan)", "Aadhaar Copy (water-damaged)"], ["neighbour", "neighbour", "official"], False, -1, ["Boundary matches Bhuvan cadastral layer; forwarded for Tehsildar verification."]),
    ("BS-2026-MH-002", "Sunita Jadhav", "+91-98234-12904", "Kurundwad", "Kolhapur", "Maharashtra", "flood", "2026-07-24", 6, 16.6884, 74.5941, 1.2, "88/1B", "Soybean", "under_review", "Tenant Farmer", 0.86, 81, 0.88, ["Crop sowing receipt"], ["neighbour", "official"], False, -1, []),
    ("BS-2026-MH-003", "Vikram Chavan", "+91-98501-33412", "Hatkanangale", "Kolhapur", "Maharashtra", "flood", "2026-07-25", 6, 16.7429, 74.4425, 2.1, "54/3", "Paddy", "needs_evidence", "Tenant Farmer", 0.62, 54, 0.66, [], ["neighbour"], True, 5, ["Declared paddy, but pre-flood NDVI trajectory shows sugarcane signature; check witness dates."]),
    ("BS-2026-MH-004", "Meena Pawar", "+91-97654-88210", "Shirol", "Kolhapur", "Maharashtra", "flood", "2026-07-23", 6, 16.7224, 74.6145, 0.95, "149/4", "Soybean", "under_review", "Smallholder", 0.9, 92, 0.91, ["Bank passbook front page", "7/12 Extract"], ["neighbour", "neighbour", "official"], False, -1, []),
    ("BS-2026-MH-005", "Ganesh Bhosale", "+91-98229-70112", "Kagal", "Kolhapur", "Maharashtra", "flood", "2026-07-26", 6, 16.5782, 74.3168, 1.45, "21/2", "Sugarcane", "submitted", "Smallholder", 0.72, 68, 0.74, ["Self-declaration form"], ["neighbour", "neighbour"], False, 4, []),
    ("BS-2026-MH-006", "Lata Shinde", "+91-90112-45019", "Kurundwad", "Kolhapur", "Maharashtra", "flood", "2026-07-24", 6, 16.6951, 74.5788, 0.75, "91/6", "Groundnut", "needs_evidence", "Tenant Farmer", 0.41, 32, 0.35, [], [], False, 5, ["Insufficient attestations and persistent cloud gap in June."]),
    ("BS-2026-MH-007", "Deepak Mane", "+91-98237-91234", "Ichalkaranji", "Kolhapur", "Maharashtra", "flood", "2026-07-21", 6, 16.6912, 74.4605, 1.65, "104/1", "Turmeric", "forwarded_for_decision", "Smallholder", 0.91, 85, 0.87, ["7/12 Extract", "Seed invoice"], ["neighbour", "neighbour", "official"], False, -1, ["Consistent multi-source evidence; ready for official field review."]),
    ("BS-2026-AS-008", "Bimala Das", "+91-94350-11820", "Jonai", "Dhemaji", "Assam", "flood", "2026-06-28", 5, 27.7721, 95.1582, 2.3, "DJ-44/12", "Paddy (Sali)", "forwarded_for_decision", "Smallholder", 0.93, 94, 0.9, ["Land revenue receipt (damaged)", "KCC card copy"], ["neighbour", "neighbour", "official"], False, -1, []),
    ("BS-2026-AS-009", "Ranjit Borah", "+91-94351-22419", "Silapathar", "Dhemaji", "Assam", "flood", "2026-06-30", 5, 27.5844, 94.7145, 1.5, "DJ-18/7", "Mustard", "under_review", "Tenant Farmer", 0.78, 76, 0.79, ["Tenancy verbal note"], ["neighbour", "official"], False, 4, []),
    ("BS-2026-AS-010", "Dipika Gogoi", "+91-98640-77123", "Gogamukh", "Dhemaji", "Assam", "flood", "2026-07-02", 6, 27.4281, 94.3168, 1.15, "DJ-91/4", "Paddy (Ahu)", "needs_evidence", "Tenant Farmer", 0.55, 71, 0.42, [], ["neighbour"], True, 5, ["Date conflict between farmer declaration and witness statement."]),
    ("BS-2026-AS-011", "Hemanta Kalita", "+91-94354-88901", "Silapathar", "Dhemaji", "Assam", "flood", "2026-06-29", 5, 27.5965, 94.7289, 2.6, "DJ-23/1", "Paddy (Sali)", "under_review", "Smallholder", 0.89, 87, 0.86, ["Panchayat tax slip"], ["neighbour", "neighbour"], False, -1, []),
    ("BS-2026-AS-012", "Monika Narah", "+91-99540-33219", "Jonai", "Dhemaji", "Assam", "flood", "2026-07-03", 6, 27.7618, 95.1422, 0.88, "DJ-51/9", "Jute", "submitted", "Sharecropper", 0.38, 49, 0.31, [], ["same_device"], False, 4, ["Flagged: repeated submission from same device fingerprint."]),
    ("BS-2026-AS-013", "Pranjal Saikia", "+91-94355-64120", "Gogamukh", "Dhemaji", "Assam", "flood", "2026-06-27", 5, 27.4392, 94.3311, 1.72, "DJ-77/3", "Paddy (Sali)", "forwarded_for_decision", "Smallholder", 0.96, 91, 0.94, ["Patta copy", "Seed subsidy receipt"], ["neighbour", "neighbour", "official"], False, -1, []),
    ("BS-2026-AS-014", "Jiten Hazarika", "+91-94350-90412", "Kaliabor", "Nagaon", "Assam", "flood", "2026-07-12", 6, 26.5512, 92.9781, 1.4, "NG-12/4", "Paddy (Sali)", "under_review", "Smallholder", 0.85, 82, 0.84, ["Revenue notice (partial)"], ["neighbour", "official"], False, -1, []),
    ("BS-2026-AS-015", "Rina Begum", "+91-98641-66201", "Dhing", "Nagaon", "Assam", "flood", "2026-07-14", 6, 26.4682, 92.4651, 0.92, "NG-38/2", "Vegetables", "needs_evidence", "Tenant Farmer", 0.52, 59, 0.48, [], ["neighbour"], False, 5, []),
    ("BS-2026-AS-016", "Kamal Nath", "+91-94352-41508", "Raha", "Nagaon", "Assam", "flood", "2026-07-10", 6, 26.2314, 92.5122, 2.05, "NG-67/8", "Jute", "forwarded_for_decision", "Smallholder", 0.9, 89, 0.88, ["Jamabandi extract"], ["neighbour", "neighbour", "official"], False, -1, []),
    ("BS-2026-AS-017", "Arup Sharma", "+91-99543-12881", "Kaliabor", "Nagaon", "Assam", "flood", "2026-07-15", 6, 26.5419, 92.9612, 1.1, "NG-15/5", "Black Gram", "draft", "Sharecropper", 0.34, 24, 0.28, [], [], False, 6, []),
    ("BS-2026-AS-018", "Salma Khatun", "+91-94357-77319", "Dhing", "Nagaon", "Assam", "flood", "2026-07-13", 6, 26.4791, 92.4789, 1.33, "NG-41/1", "Paddy (Ahu)", "submitted", "Smallholder", 0.76, 72, 0.75, ["Ration card copy"], ["neighbour", "neighbour"], False, -1, []),
    ("BS-2026-OD-019", "Subash Mohanty", "+91-94370-12445", "Jashipur", "Mayurbhanj", "Odisha", "fire", "2026-04-18", 3, 21.9665, 86.0821, 1.6, "MB-204/3", "Cashew", "forwarded_for_decision", "Smallholder", 0.92, 90, 0.91, ["RoR copy (charred)", "Forest edge survey note"], ["neighbour", "neighbour", "official"], False, -1, ["NASA FIRMS thermal anomaly intersects northeast parcel edge."]),
    ("BS-2026-OD-020", "Padma Murmu", "+91-94371-66512", "Karanjia", "Mayurbhanj", "Odisha", "fire", "2026-04-21", 3, 21.7782, 85.9742, 1.05, "MB-118/2", "Sal Seed / Millet", "under_review", "Tenant Farmer", 0.81, 79, 0.78, ["Gram Sabha letter"], ["neighbour", "official"], False, -1, []),
    ("BS-2026-OD-021", "Dinesh Naik", "+91-99372-34109", "Rairangpur", "Mayurbhanj", "Odisha", "fire", "2026-04-25", 3, 22.2641, 86.1782, 2.2, "MB-301/6", "Wheat", "needs_evidence", "Smallholder", 0.63, 46, 0.58, [], ["neighbour"], True, -1, ["FIRMS fire hotspot is 1.4 km outside declared boundary; verify parcel coordinates."]),
    ("BS-2026-OD-022", "Gauri Majhi", "+91-94375-55823", "Jashipur", "Mayurbhanj", "Odisha", "fire", "2026-04-19", 3, 21.9548, 86.0991, 0.85, "MB-210/1", "Maize", "submitted", "Sharecropper", 0.74, 83, 0.7, ["Self-declaration"], ["neighbour", "neighbour"], False, -1, []),
    ("BS-2026-OD-023", "Manoj Behera", "+91-94378-99012", "Karanjia", "Mayurbhanj", "Odisha", "fire", "2026-04-22", 3, 21.7905, 85.9899, 1.9, "MB-124/5", "Cashew", "under_review", "Smallholder", 0.88, 84, 0.83, ["RoR copy"], ["neighbour", "official"], False, -1, []),
    ("BS-2026-UK-024", "Harish Rawat", "+91-94120-33412", "Bhimtal", "Nainital", "Uttarakhand", "fire", "2026-05-09", 4, 29.3442, 79.5612, 1.35, "NT-72/4", "Orchard (Apple)", "forwarded_for_decision", "Smallholder", 0.91, 86, 0.89, ["Khatauni extract", "Horticulture pass"], ["neighbour", "neighbour", "official"], False, -1, []),
    ("BS-2026-UK-025", "Kavita Bisht", "+91-94121-77640", "Ramnagar", "Nainital", "Uttarakhand", "fire", "2026-05-14", 4, 29.3948, 79.1265, 1.78, "NT-19/8", "Wheat", "under_review", "Tenant Farmer", 0.82, 77, 0.8, ["Patwari fire report note"], ["neighbour", "official"], False, -1, []),
    ("BS-2026-UK-026", "Pankaj Joshi", "+91-97580-11298", "Haldwani", "Nainital", "Uttarakhand", "fire", "2026-05-16", 4, 29.2183, 79.5122, 0.72, "NT-88/1", "Litchi", "needs_evidence", "Sharecropper", 0.44, 29, 0.36, [], ["same_device"], True, -1, ["Low thermal overlap and witness statement mismatch; flagged for field inspection."]),
    ("BS-2026-UK-027", "Geeta Negi", "+91-94125-44102", "Bhimtal", "Nainital", "Uttarakhand", "fire", "2026-05-11", 4, 29.3561, 79.5488, 1.12, "NT-75/2", "Pea / Millet", "submitted", "Smallholder", 0.77, 70, 0.76, ["Self-declaration"], ["neighbour", "neighbour"], False, -1, []),
    ("BS-2026-UK-028", "Mahesh Pandey", "+91-94129-88341", "Ramnagar", "Nainital", "Uttarakhand", "fire", "2026-05-13", 4, 29.4062, 79.1398, 1.54, "NT-24/3", "Sugarcane", "under_review", "Smallholder", 0.85, 81, 0.82, ["Khatauni copy"], ["neighbour", "official"], False, -1, []),
]

WITNESS_NAMES = ["Savita Deshmukh", "Mohan Kulkarni", "Anil Kale", "Nirmala Devi", "Raghavendra Rao", "Bharati Deka"]
OFFICIAL_NAMES = ["Prakash Kulkarni (Talathi)", "Dhruba Barman (Gaon Burah)", "Smita Rout (Revenue Inspector)", "Rajendra Tiwari (Patwari)"]


def build_polygon(lat: float, lng: float, size: float = 0.0024):
    return {
        "type": "Polygon",
        "coordinates": [[
            [round(lng - size, 5), round(lat - size * 0.72, 5)],
            [round(lng + size, 5), round(lat - size * 0.6, 5)],
            [round(lng + size * 0.85, 5), round(lat + size * 0.78, 5)],
            [round(lng - size * 0.9, 5), round(lat + size * 0.68, 5)],
            [round(lng - size, 5), round(lat - size * 0.72, 5)],
        ]],
    }


def build_ndvi(month_idx: int, disaster: str, peak: float, drop: float, cloud_gap: int):
    series = []
    for i, m in enumerate(MONTHS):
        if i <= month_idx - 1:
            progress = i / max(1, month_idx - 1)
            val = 0.32 + math.sin(progress * math.pi * 0.82) * (peak - 0.32)
        elif i == month_idx:
            val = max(0.11, peak - drop)
        elif i == month_idx + 1:
            val = max(0.12, peak - drop + 0.04)
        else:
            val = max(0.18, peak - drop + 0.08 + (i - month_idx - 1) * 0.055)
        cloud = 84 if i == cloud_gap else (62 if disaster == "flood" and i == month_idx else 12 + ((i * 7) % 18))
        series.append({
            "month": m,
            "date": f"2026-{i + 1:02d}-15",
            "ndvi": None if i == cloud_gap else round(min(0.92, max(0.08, val)), 2),
            "baseline": round(0.36 + math.sin(((i + 1) / 12) * math.pi) * 0.34, 2),
            "cloud_cover_pct": cloud,
            "source": "Sentinel-2 L2A (synthetic)",
        })
    return series


def seed_database(db: Session) -> None:
    if db.query(Claim).count() > 0:
        return

    for idx, s in enumerate(SEED_SPECS):
        (
            cid, farmer, phone, village, district, state, disaster, ddate, m_idx,
            lat, lng, area, survey, crop, status, tenure, boundary, overlap,
            ndvi_cont, docs, atts, conflict, cloud_gap, remarks
        ) = s

        base_dt = datetime.fromisoformat(f"{ddate}T08:00:00+00:00") + timedelta(days=2)
        created_at = base_dt.isoformat().replace("+00:00", "Z")
        ndvi_series = build_ndvi(m_idx, disaster, 0.72 + (idx % 5) * 0.03, 0.44 if overlap > 70 else 0.25, cloud_gap)
        sat_sources = [
            {"provider": "Copernicus Sentinel-2 L2A", "acquisition_date": f"2026-{m_idx + 1:02d}-15", "metric": "NDVI time-series (10m)", "synthetic": True},
            {
                "provider": "Copernicus Sentinel-1 GRD SAR" if disaster == "flood" else "NASA FIRMS VIIRS 375m",
                "acquisition_date": ddate,
                "metric": "VV/VH backscatter water extent" if disaster == "flood" else "Active thermal anomaly / FRP",
                "synthetic": True,
            },
            {"provider": "ISRO Bhuvan", "acquisition_date": "2026-01-10", "metric": "Synthetic parcel boundary", "synthetic": True},
        ]

        claim = Claim(
            id=cid,
            created_at=created_at,
            updated_at=created_at,
            status=status,
            disaster_type=disaster,
            disaster_date=ddate,
            season="Rabi / Zaid 2026" if disaster == "fire" else "Kharif 2026",
            farmer_name=farmer,
            farmer_phone=phone,
            tenure_type=tenure,
            village=village,
            district=district,
            state=state,
            parcel_id=f"PRC-{cid[-6:]}",
            survey_number=survey,
            area_ha=area,
            estimated_affected_ha=round(area * overlap / 100.0, 2),
            center_lat=lat,
            center_lng=lng,
            geometry=build_polygon(lat, lng),
            declared_crops=[crop],
            boundary_quality=boundary,
            disaster_overlap_pct=overlap,
            ndvi_continuity=ndvi_cont,
            has_conflict=conflict,
            conflict_summary=remarks[0] if conflict and remarks else None,
            ndvi_series=ndvi_series,
            satellite_sources=sat_sources,
            is_synthetic=True,
        )
        db.add(claim)

        att_dicts = []
        prev_hash = "GENESIS"
        seq = 1

        def add_audit(event_type, actor_role, actor_name, ts, payload):
            nonlocal prev_hash, seq
            pd = sha256_hex(payload)
            rh = compute_record_hash(
                claim_id=cid, event_type=event_type, actor_role=actor_role,
                timestamp=ts, payload_digest=pd, prev_hash=prev_hash,
            )
            db.add(AuditEvent(
                id=f"{cid}-AUD-{seq:02d}", claim_id=cid, seq=seq,
                event_type=event_type, actor_role=actor_role, actor_name=actor_name,
                timestamp=ts, payload_digest=pd, prev_hash=prev_hash,
                record_hash=rh, summary=payload["summary"],
            ))
            prev_hash = rh
            seq += 1

        add_audit("claim_created", "farmer", farmer, created_at, {"summary": "Initial draft claim created", "claim_id": cid})

        for a_idx, kind in enumerate(atts):
            is_off = kind == "official"
            is_same = kind == "same_device"
            ats = (base_dt + timedelta(hours=4 + a_idx * 3)).isoformat().replace("+00:00", "Z")
            aid = f"{cid}-ATT-{a_idx + 1}"
            aname = OFFICIAL_NAMES[idx % len(OFFICIAL_NAMES)] if is_off else WITNESS_NAMES[(idx + a_idx) % len(WITNESS_NAMES)]
            role = "official" if is_off else "witness"
            obs_crop = "Different crop reported (Maize)" if conflict and a_idx == 0 else crop
            flags = ["same_device_fingerprint"] if is_same else []
            cnote = "Reported crop/date diverges from declaration." if conflict and a_idx == 0 else None
            rh = hash_attestation_payload(
                att_id=aid, claim_id=cid, name=aname, role=role,
                crop_observed=obs_crop, date_range=f"{ddate} ± 2 days", timestamp=ats,
            )
            db.add(Attestation(
                id=aid, claim_id=cid, name=aname, role=role,
                relationship_label="Village Revenue Official" if is_off else "Adjacent Parcel Neighbour",
                phone_masked="+91-94***-**145" if is_off else "+91-98***-**201",
                crop_observed=obs_crop,
                observation=f"Observed {crop} prior to {disaster} event on {ddate} near survey {survey}.",
                date_range=f"{ddate} ± 2 days",
                confidence="High" if is_off or a_idx == 0 else "Medium",
                geotag={"lat": round(lat + 0.0004 * (a_idx + 1), 5), "lng": round(lng - 0.0003 * (a_idx + 1), 5)},
                timestamp=ats,
                device_hash="dev-fp-repeat-991a" if is_same else f"dev-fp-{idx}-{a_idx}",
                flags=flags,
                conflict_note=cnote,
                record_hash=rh,
            ))
            att_dicts.append({"role": role, "flags": flags, "conflict_note": cnote})
            add_audit("attestation_added", role, aname, ats, {"summary": f"{role} attestation recorded", "id": aid})

        doc_dicts = []
        for d_idx, title in enumerate(docs):
            dts = (base_dt + timedelta(hours=1)).isoformat().replace("+00:00", "Z")
            db.add(DocumentRecord(
                id=f"{cid}-DOC-{d_idx + 1}", claim_id=cid, title=title,
                doc_type="id_partial" if "aadhaar" in title.lower() else "land_or_crop",
                uploaded_at=dts, file_size_kb=180 + d_idx * 95,
                condition="Partially damaged" if "damaged" in title.lower() or "charred" in title.lower() else "Readable",
                sha256=sha256_hex(f"{cid}:{title}:{d_idx}"),
            ))
            doc_dicts.append({"title": title})

        for r_idx, text in enumerate(remarks):
            rts = (base_dt + timedelta(hours=24 + r_idx * 4)).isoformat().replace("+00:00", "Z")
            db.add(OfficerRemark(
                id=f"{cid}-REM-{r_idx + 1}", claim_id=cid, author="Ananya Verma, IAS",
                role="officer", text=text, timestamp=rts,
            ))
            add_audit("officer_remark", "officer", "Ananya Verma, IAS", rts, {"summary": f"Remark: {text[:60]}"})

        ev_ts = (base_dt + timedelta(hours=18)).isoformat().replace("+00:00", "Z")
        add_audit("evidence_computed", "system", "Evidence Engine", ev_ts, {"summary": "Completeness score calculated", "status": status})

        ev = evaluate_evidence({
            "id": cid, "disaster_type": disaster, "disaster_date": ddate,
            "parcel": {"area_ha": area}, "disaster_overlap_pct": overlap,
            "boundary_quality": boundary, "ndvi_continuity": ndvi_cont,
            "ndvi_series": ndvi_series, "attestations": att_dicts,
            "documents": doc_dicts, "has_conflict": conflict,
            "conflict_summary": remarks[0] if conflict and remarks else None,
        })
        claim.evidence_completeness_score = ev["total_score"]
        claim.confidence_label = ev["confidence_label"]
        claim.head_hash = prev_hash
        claim.updated_at = ev_ts

    db.commit()
