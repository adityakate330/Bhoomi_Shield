import {
  INITIAL_CLAIMS,
  buildParcelsGeoJson,
  evaluateEvidenceClient,
} from '@/data/mockClaims';
import { SAR_FLOOD_GEOJSON, FIRMS_FIRE_POINTS } from '@/data/mockLayers';
import { sha256Hex, canonicalStringify, verifyHashChain } from '@/lib/hashMock';
import { getConfidenceLabel } from '@/lib/scoreUtils';
import { DECISION_SUPPORT_DISCLAIMER } from '@/lib/constants';

const STORAGE_KEY = 'bhoomi_shield_mock_claims_v1';

function delay(ms = 180) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function loadClaims() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= INITIAL_CLAIMS.length) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return structuredClone(INITIAL_CLAIMS);
}

function saveClaims(claims) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(claims));
  } catch {
    // ignore storage quota errors
  }
}

let claimsStore = loadClaims();

function refreshClaimComputedFields(claim) {
  const evidence = evaluateEvidenceClient(claim);
  const headHash = claim.audit_chain.length
    ? claim.audit_chain[claim.audit_chain.length - 1].record_hash
    : claim.head_hash;
  return {
    ...claim,
    evidence_completeness_score: evidence.total_score,
    confidence_label: evidence.confidence_label,
    inconsistency_count: evidence.inconsistencies.length,
    uncertainty_count: evidence.uncertainties.length,
    missing_count: evidence.missing_evidence.length,
    head_hash: headHash,
    updated_at: new Date().toISOString(),
  };
}

function appendAuditEntry(claim, event_type, actor_role, actor_name, payload) {
  const prev_hash = claim.audit_chain.length
    ? claim.audit_chain[claim.audit_chain.length - 1].record_hash
    : 'GENESIS';
  const timestamp = new Date().toISOString();
  const payload_digest = sha256Hex(canonicalStringify(payload));
  const record_hash = sha256Hex({
    claim_id: claim.id,
    event_type,
    actor_role,
    timestamp,
    payload_digest,
    prev_hash,
  });
  claim.audit_chain.push({
    id: `${claim.id}-AUD-${String(claim.audit_chain.length + 1).padStart(2, '0')}`,
    claim_id: claim.id,
    event_type,
    actor_role,
    actor_name,
    timestamp,
    payload_digest,
    prev_hash,
    record_hash,
    summary: payload.summary,
  });
  claim.head_hash = record_hash;
  return record_hash;
}

export const mockApi = {
  async listClaims(params = {}) {
    await delay(180);
    let items = [...claimsStore];

    if (params.district && params.district !== 'all') {
      items = items.filter((c) => c.farmer.district === params.district);
    }
    if (params.village && params.village !== 'all') {
      items = items.filter((c) => c.farmer.village === params.village);
    }
    if (params.disaster_type && params.disaster_type !== 'all') {
      items = items.filter((c) => c.disaster_type === params.disaster_type);
    }
    if (params.status && params.status !== 'all') {
      items = items.filter((c) => c.status === params.status);
    }
    if (params.min_score !== undefined && params.min_score !== '') {
      items = items.filter((c) => c.evidence_completeness_score >= Number(params.min_score));
    }
    if (params.max_score !== undefined && params.max_score !== '') {
      items = items.filter((c) => c.evidence_completeness_score <= Number(params.max_score));
    }
    if (params.search) {
      const q = params.search.trim().toLowerCase();
      items = items.filter(
        (c) =>
          c.id.toLowerCase().includes(q) ||
          c.farmer.name.toLowerCase().includes(q) ||
          c.farmer.village.toLowerCase().includes(q) ||
          c.farmer.district.toLowerCase().includes(q) ||
          c.parcel.survey_number.toLowerCase().includes(q)
      );
    }

    const sortBy = params.sort_by || 'updated_at';
    const sortDir = params.sort_dir === 'asc' ? 1 : -1;
    items.sort((a, b) => {
      if (sortBy === 'score') {
        return (a.evidence_completeness_score - b.evidence_completeness_score) * sortDir;
      }
      if (sortBy === 'disaster_date') {
        return (new Date(a.disaster_date) - new Date(b.disaster_date)) * sortDir;
      }
      if (sortBy === 'id') {
        return a.id.localeCompare(b.id) * sortDir;
      }
      return (new Date(a.updated_at) - new Date(b.updated_at)) * sortDir;
    });

    const total = items.length;
    const page = Number(params.page || 1);
    const pageSize = Number(params.page_size || 50);
    const start = (page - 1) * pageSize;
    const paginated = items.slice(start, start + pageSize);

    return {
      items: paginated,
      total,
      page,
      page_size: pageSize,
      total_pages: Math.max(1, Math.ceil(total / pageSize)),
      is_synthetic: true,
    };
  },

  async getClaim(claimId) {
    await delay(140);
    const claim = claimsStore.find((c) => c.id === claimId);
    if (!claim) {
      const err = new Error(`Claim "${claimId}" not found.`);
      err.status = 404;
      throw err;
    }
    return structuredClone(claim);
  },

  async createClaim(payload) {
    await delay(280);
    const seq = String(claimsStore.length + 1).padStart(3, '0');
    const stateCode = payload.state_code || 'MH';
    const id = `BS-2026-${stateCode}-${seq}`;
    const lat = Number(payload.lat ?? 16.715);
    const lng = Number(payload.lng ?? 74.585);
    const areaHa = Number(payload.area_ha ?? 1.25);
    const disasterType = payload.disaster_type || 'flood';
    const disasterDate = payload.disaster_date || new Date().toISOString().slice(0, 10);
    const monthIdx = Math.max(0, Math.min(11, Number(disasterDate.slice(5, 7)) - 1));
    const createdAt = new Date().toISOString();

    const size = 0.0024;
    const geometry = payload.geometry || {
      type: 'Polygon',
      coordinates: [
        [
          [lng - size, lat - size * 0.7],
          [lng + size, lat - size * 0.65],
          [lng + size * 0.9, lat + size * 0.75],
          [lng - size * 0.9, lat + size * 0.7],
          [lng - size, lat - size * 0.7],
        ],
      ],
    };

    const ndvi_series = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(
      (month, idx) => ({
        month,
        date: `2026-${String(idx + 1).padStart(2, '0')}-15`,
        ndvi:
          idx === monthIdx - 1
            ? 0.72
            : idx === monthIdx
              ? 0.34
              : idx === monthIdx + 1
                ? 0.38
                : Number((0.42 + (idx % 4) * 0.07).toFixed(2)),
        baseline: Number((0.38 + Math.sin(((idx + 1) / 12) * Math.PI) * 0.32).toFixed(2)),
        cloud_cover_pct: idx === monthIdx ? 48 : 16,
        source: 'Sentinel-2 L2A (synthetic)',
      })
    );

    const newClaim = {
      id,
      created_at: createdAt,
      updated_at: createdAt,
      status: 'submitted',
      disaster_type: disasterType,
      disaster_date: disasterDate,
      season: payload.season || 'Kharif 2026',
      farmer: {
        name: payload.farmer_name || 'Demo Farmer',
        phone: payload.farmer_phone || '+91-98000-00000',
        tenure_type: payload.tenure_type || 'Smallholder',
        village: payload.village || 'Shirol',
        district: payload.district || 'Kolhapur',
        state: payload.state || 'Maharashtra',
      },
      parcel: {
        parcel_id: `PRC-${id.slice(-6)}`,
        survey_number: payload.survey_number || `NEW-${seq}`,
        area_ha: areaHa,
        estimated_affected_ha: Number((areaHa * 0.72).toFixed(2)),
        village: payload.village || 'Shirol',
        district: payload.district || 'Kolhapur',
        state: payload.state || 'Maharashtra',
        center: [lat, lng],
        geometry,
        source: payload.geometry ? 'Farmer-drawn polygon (synthetic)' : 'Survey reference (synthetic)',
      },
      declared_crops: payload.declared_crops?.length ? payload.declared_crops : ['Soybean'],
      boundary_quality: payload.geometry ? 0.82 : 0.65,
      disaster_overlap_pct: disasterType === 'flood' ? 76 : 68,
      ndvi_continuity: 0.78,
      has_conflict: false,
      conflict_summary: null,
      ndvi_series,
      satellite_sources: [
        { provider: 'Copernicus Sentinel-2 L2A', acquisition_date: disasterDate, metric: 'NDVI time-series (synthetic)', synthetic: true },
        {
          provider: disasterType === 'flood' ? 'Copernicus Sentinel-1 GRD SAR' : 'NASA FIRMS VIIRS 375m',
          acquisition_date: disasterDate,
          metric: disasterType === 'flood' ? 'Backscatter inundation (synthetic)' : 'Thermal anomaly (synthetic)',
          synthetic: true,
        },
      ],
      attestations: [],
      documents: (payload.documents || []).map((doc, i) => ({
        id: `${id}-DOC-${i + 1}`,
        title: doc.name || doc.title || `Document ${i + 1}`,
        type: 'uploaded_evidence',
        uploaded_at: createdAt,
        file_size_kb: doc.size ? Math.max(1, Math.round(doc.size / 1024)) : 120,
        condition: doc.condition || 'Readable',
        sha256: sha256Hex(`${id}:${doc.name || i}:${createdAt}`),
      })),
      officer_remarks: [],
      audit_chain: [],
      head_hash: '',
      is_synthetic: true,
    };

    appendAuditEntry(newClaim, 'claim_created', 'farmer', newClaim.farmer.name, {
      summary: `New ${disasterType} claim draft submitted for survey ${newClaim.parcel.survey_number}`,
      claim_id: id,
    });

    const finalized = refreshClaimComputedFields(newClaim);
    claimsStore = [finalized, ...claimsStore];
    saveClaims(claimsStore);
    return structuredClone(finalized);
  },

  async updateClaim(claimId, patch) {
    await delay(180);
    const idx = claimsStore.findIndex((c) => c.id === claimId);
    if (idx === -1) {
      const err = new Error(`Claim "${claimId}" not found.`);
      err.status = 404;
      throw err;
    }
    const claim = structuredClone(claimsStore[idx]);

    if (patch.status && patch.status !== claim.status) {
      claim.status = patch.status;
      appendAuditEntry(claim, 'status_updated', patch.actor_role || 'officer', patch.actor_name || 'Officer', {
        summary: `Claim review status changed to "${patch.status}"`,
        status: patch.status,
      });
    }
    if (patch.remark && patch.remark.trim()) {
      const remarkObj = {
        id: `${claim.id}-REM-${claim.officer_remarks.length + 1}`,
        author: patch.actor_name || 'Ananya Verma, IAS',
        role: 'officer',
        text: patch.remark.trim(),
        timestamp: new Date().toISOString(),
      };
      claim.officer_remarks.push(remarkObj);
      appendAuditEntry(claim, 'officer_remark', 'officer', remarkObj.author, {
        summary: `Officer remark logged: "${remarkObj.text.slice(0, 56)}${remarkObj.text.length > 56 ? '…' : ''}"`,
      });
    }

    const updated = refreshClaimComputedFields(claim);
    claimsStore[idx] = updated;
    saveClaims(claimsStore);
    return structuredClone(updated);
  },

  async listAttestations(claimId) {
    await delay(120);
    const claim = claimsStore.find((c) => c.id === claimId);
    if (!claim) {
      const err = new Error(`Claim "${claimId}" not found.`);
      err.status = 404;
      throw err;
    }
    return structuredClone(claim.attestations);
  },

  async createAttestation(claimId, payload) {
    await delay(260);
    const idx = claimsStore.findIndex((c) => c.id === claimId);
    if (idx === -1) {
      const err = new Error(`Claim "${claimId}" not found.`);
      err.status = 404;
      throw err;
    }
    const claim = structuredClone(claimsStore[idx]);
    const timestamp = new Date().toISOString();
    const id = `${claimId}-ATT-${claim.attestations.length + 1}`;
    const device_hash = payload.device_hash || 'dev-fp-browser-session';
    const flags = [];
    if (claim.attestations.some((a) => a.device_hash === device_hash)) {
      flags.push('same_device_fingerprint');
    }
    const normCrop = (payload.crop_observed || '').trim().toLowerCase();
    const declaredCrop = (claim.declared_crops[0] || '').trim().toLowerCase();
    const conflict_note =
      normCrop && declaredCrop && !normCrop.includes(declaredCrop.split(' ')[0]) && !declaredCrop.includes(normCrop.split(' ')[0])
        ? `Witness reported "${payload.crop_observed}" while claim declares "${claim.declared_crops[0]}".`
        : null;

    const corePayload = {
      id,
      claim_id: claimId,
      name: payload.name,
      role: payload.role || 'witness',
      crop_observed: payload.crop_observed,
      date_range: payload.date_range,
      timestamp,
    };
    const record_hash = sha256Hex(canonicalStringify(corePayload));

    const att = {
      id,
      claim_id: claimId,
      name: payload.name || 'Community Witness',
      role: payload.role || 'witness',
      relationship: payload.relationship || 'Adjacent Parcel Neighbour',
      phone_masked: payload.phone ? `${payload.phone.slice(0, 6)}***${payload.phone.slice(-3)}` : '+91-98***-***01',
      crop_observed: payload.crop_observed || claim.declared_crops[0],
      observation: payload.observation || '',
      date_range: payload.date_range || claim.disaster_date,
      confidence: payload.confidence || 'Medium',
      geotag: payload.geotag || null,
      timestamp,
      device_hash,
      flags,
      conflict_note,
      record_hash,
    };

    claim.attestations.push(att);
    appendAuditEntry(claim, 'attestation_added', att.role, att.name, {
      summary: `${att.role === 'official' ? 'Village official' : 'Neighbour witness'} attestation added (${att.confidence})`,
      attestation_id: att.id,
      crop: att.crop_observed,
    });

    claimsStore[idx] = refreshClaimComputedFields(claim);
    saveClaims(claimsStore);
    return {
      attestation: structuredClone(att),
      updated_score: claimsStore[idx].evidence_completeness_score,
      confidence_label: claimsStore[idx].confidence_label,
    };
  },

  async getEvidence(claimId) {
    await delay(160);
    const claim = claimsStore.find((c) => c.id === claimId);
    if (!claim) {
      const err = new Error(`Claim "${claimId}" not found.`);
      err.status = 404;
      throw err;
    }
    return evaluateEvidenceClient(claim);
  },

  async getScore(claimId) {
    await delay(110);
    const evidence = await this.getEvidence(claimId);
    return {
      claim_id: evidence.claim_id,
      total_score: evidence.total_score,
      confidence_label: evidence.confidence_label,
      weights: evidence.weights,
      sub_scores: evidence.sub_scores,
      disclaimer: evidence.disclaimer,
    };
  },

  async getGeospatial(claimId) {
    await delay(100);
    const claim = claimsStore.find((c) => c.id === claimId);
    if (!claim) {
      const err = new Error(`Claim "${claimId}" not found.`);
      err.status = 404;
      throw err;
    }
    const validMonths = claim.ndvi_series.filter((p) => p.ndvi !== null);
    const mIdx = Math.max(0, Math.min(11, Number(claim.disaster_date.slice(5, 7)) - 1));
    const preVals = claim.ndvi_series.slice(0, mIdx).filter((p) => p.ndvi !== null).map((p) => p.ndvi);
    const postVals = claim.ndvi_series.slice(mIdx, mIdx + 2).filter((p) => p.ndvi !== null).map((p) => p.ndvi);
    const preMean = preVals.length ? preVals.reduce((a, b) => a + b, 0) / preVals.length : 0.62;
    const postMean = postVals.length ? postVals.reduce((a, b) => a + b, 0) / postVals.length : 0.28;
    return {
      claim_id: claim.id,
      geodesic_area_ha: claim.parcel.area_ha,
      centroid: claim.parcel.center,
      sentinel2_ndvi: {
        formula: '(B08_NIR - B04_Red) / (B08_NIR + B04_Red)',
        valid_months: validMonths.length,
        pre_disaster_mean: Number(preMean.toFixed(3)),
        post_disaster_mean: Number(postMean.toFixed(3)),
        ndvi_drop: Number(Math.max(0, preMean - postMean).toFixed(3)),
      },
      sentinel1_sar: {
        water_threshold_db: -15.5,
        spatial_polygon_overlap_pct: claim.disaster_overlap_pct,
        sample_grid_inundation_pct: claim.disaster_overlap_pct,
        matched_sar_layer_id: claim.disaster_type === 'flood' ? 'SAR-AUTO' : null,
      },
      nasa_firms: {
        nearest_hotspot_id: claim.disaster_type === 'fire' ? 'FIRMS-AUTO' : null,
        distance_km: claim.disaster_type === 'fire' ? 1.2 : 145.0,
        frp_mw: claim.disaster_type === 'fire' ? 16.5 : null,
      },
      is_synthetic_imagery: true,
    };
  },

  async verifyClaim(claimId, shortHash) {
    await delay(240);
    const claim = claimsStore.find((c) => c.id.toUpperCase() === (claimId || '').trim().toUpperCase());
    if (!claim) {
      return {
        claim_id: claimId,
        status: 'NOT_FOUND',
        hash_matched: false,
        chain_intact: false,
        record_count: 0,
        disclaimer: DECISION_SUPPORT_DISCLAIMER,
      };
    }
    const chainCheck = verifyHashChain(claim.audit_chain);
    const computedShort = claim.head_hash.slice(0, 8);
    const provided = (shortHash || '').trim().toLowerCase();
    const hashMatched = !provided || computedShort.toLowerCase() === provided || claim.head_hash.toLowerCase() === provided;
    const valid = chainCheck.intact && hashMatched;

    // IMPORTANT: zero personal data exposed on public verification endpoint
    return {
      claim_id: claim.id,
      status: valid ? 'VALID' : 'TAMPERED',
      hash_matched: hashMatched,
      chain_intact: chainCheck.intact,
      chain_reason: chainCheck.reason,
      record_count: claim.audit_chain.length,
      head_hash: claim.head_hash,
      provided_short_hash: provided || null,
      computed_short_hash: computedShort,
      disaster_type: claim.disaster_type,
      district: claim.farmer.district,
      state: claim.farmer.state,
      evidence_completeness_score: claim.evidence_completeness_score,
      confidence_label: getConfidenceLabel(claim.evidence_completeness_score),
      last_updated_utc: claim.updated_at,
      disclaimer:
        'Integrity verification confirms record tamper-evidence only. It does not establish legal ownership, compensation eligibility, or claim approval.',
    };
  },

  async getDashboardSummary() {
    await delay(200);
    const total = claimsStore.length;
    const avgScore = total
      ? Math.round(claimsStore.reduce((acc, c) => acc + c.evidence_completeness_score, 0) / total)
      : 0;
    const highUncertainty = claimsStore.filter((c) => c.evidence_completeness_score < 50 || c.uncertainty_count >= 2).length;
    const flaggedInconsistencies = claimsStore.filter((c) => c.inconsistency_count > 0).length;
    const awaitingReview = claimsStore.filter(
      (c) => c.status === 'submitted' || c.status === 'under_review' || c.status === 'needs_evidence'
    ).length;

    // Histogram buckets
    const buckets = [
      { range: '0-29', min: 0, max: 29, count: 0 },
      { range: '30-49', min: 30, max: 49, count: 0 },
      { range: '50-69', min: 50, max: 69, count: 0 },
      { range: '70-84', min: 70, max: 84, count: 0 },
      { range: '85-100', min: 85, max: 100, count: 0 },
    ];
    claimsStore.forEach((c) => {
      const b = buckets.find(
        (bk) => c.evidence_completeness_score >= bk.min && c.evidence_completeness_score <= bk.max
      );
      if (b) b.count += 1;
    });

    // Claims by disaster over time (month)
    const monthMap = {};
    claimsStore.forEach((c) => {
      const m = c.disaster_date.slice(0, 7);
      if (!monthMap[m]) monthMap[m] = { month: m, flood: 0, fire: 0 };
      monthMap[m][c.disaster_type] += 1;
    });
    const timeline = Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));

    // Evidence source coverage
    const sources = [
      { name: 'Sentinel-2 NDVI', count: claimsStore.filter((c) => c.ndvi_continuity >= 0.5).length },
      { name: 'SAR / FIRMS', count: claimsStore.filter((c) => c.disaster_overlap_pct >= 50).length },
      { name: 'Bhuvan Boundary', count: claimsStore.filter((c) => c.boundary_quality >= 0.7).length },
      { name: '2+ Attestations', count: claimsStore.filter((c) => c.attestations.length >= 2).length },
      { name: 'Surviving Docs', count: claimsStore.filter((c) => c.documents.length > 0).length },
    ];

    // Village breakdown
    const villageMap = {};
    claimsStore.forEach((c) => {
      const key = `${c.farmer.village} (${c.farmer.district})`;
      villageMap[key] = (villageMap[key] || 0) + 1;
    });
    const byVillage = Object.entries(villageMap)
      .map(([village, count]) => ({ village, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // District & village filter options
    const districts = [...new Set(claimsStore.map((c) => c.farmer.district))].sort();
    const villages = [...new Set(claimsStore.map((c) => c.farmer.village))].sort();

    return {
      kpis: {
        total_claims: total,
        avg_score: avgScore,
        high_uncertainty: highUncertainty,
        flagged_inconsistencies: flaggedInconsistencies,
        awaiting_review: awaitingReview,
        flood_claims: claimsStore.filter((c) => c.disaster_type === 'flood').length,
        fire_claims: claimsStore.filter((c) => c.disaster_type === 'fire').length,
      },
      score_distribution: buckets,
      claims_over_time: timeline,
      evidence_sources: sources,
      by_village: byVillage,
      filters: { districts, villages },
      is_synthetic: true,
    };
  },

  async getParcelsGeoJson() {
    await delay(160);
    return {
      parcels: buildParcelsGeoJson(claimsStore),
      sar_flood: SAR_FLOOD_GEOJSON,
      firms_fire: FIRMS_FIRE_POINTS,
    };
  },

  async downloadPacketPdf(claimId) {
    // In live FastAPI mode this downloads the real ReportLab PDF.
    // In mock mode we generate a structured summary blob so the button works end-to-end.
    await delay(200);
    const claim = await this.getClaim(claimId);
    const ev = evaluateEvidenceClient(claim);
    const lines = [
      `BHOOMI-SHIELD — CLAIM RECONSTRUCTION DOSSIER (MOCK PREVIEW)`,
      `Claim ID: ${claim.id}`,
      `Generated: ${new Date().toISOString()}`,
      `Head SHA-256: ${claim.head_hash}`,
      ``,
      `DISCLAIMER: ${DECISION_SUPPORT_DISCLAIMER}`,
      ``,
      `Farmer: ${claim.farmer.name} (${claim.farmer.tenure_type})`,
      `Location: ${claim.farmer.village}, ${claim.farmer.district}, ${claim.farmer.state}`,
      `Survey No.: ${claim.parcel.survey_number} | Area: ${claim.parcel.area_ha} ha | Est. Affected: ${claim.parcel.estimated_affected_ha} ha`,
      `Disaster: ${claim.disaster_type.toUpperCase()} on ${claim.disaster_date}`,
      `Evidence Completeness Score: ${ev.total_score}/100 (${ev.confidence_label})`,
      ``,
      `Note: Run the live FastAPI backend (VITE_USE_MOCK=false) for the full ReportLab QR-embedded PDF dossier.`,
    ];
    return new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  },

  resetDemoData() {
    claimsStore = structuredClone(INITIAL_CLAIMS);
    saveClaims(claimsStore);
  },
};
