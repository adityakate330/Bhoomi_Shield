// Deterministic synthetic seed data generator for BHOOMI-SHIELD (28 claims)
// Clearly labeled as synthetic demo data in UI and API responses.

import { sha256Hex, canonicalStringify } from '@/lib/hashMock';
import { SCORING_WEIGHTS } from '@/lib/constants';
import { getConfidenceLabel } from '@/lib/scoreUtils';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildParcelPolygon(lat, lng, sizeDeg = 0.0028, skew = 0.0005) {
  return {
    type: 'Polygon',
    coordinates: [
      [
        [Number((lng - sizeDeg).toFixed(5)), Number((lat - sizeDeg * 0.72).toFixed(5))],
        [Number((lng + sizeDeg + skew).toFixed(5)), Number((lat - sizeDeg * 0.6).toFixed(5))],
        [Number((lng + sizeDeg * 0.85).toFixed(5)), Number((lat + sizeDeg * 0.78).toFixed(5))],
        [Number((lng - sizeDeg * 0.92).toFixed(5)), Number((lat + sizeDeg * 0.68).toFixed(5))],
        [Number((lng - sizeDeg).toFixed(5)), Number((lat - sizeDeg * 0.72).toFixed(5))],
      ],
    ],
  };
}

function buildNdviSeries(disasterMonthIdx, disasterType, peak = 0.76, drop = 0.42, cloudGapIdx = -1) {
  return MONTHS.map((month, idx) => {
    let val = 0.34;
    if (idx <= disasterMonthIdx - 1) {
      const progress = idx / Math.max(1, disasterMonthIdx - 1);
      val = 0.32 + Math.sin(progress * Math.PI * 0.82) * (peak - 0.32);
    } else if (idx === disasterMonthIdx) {
      val = Math.max(0.11, peak - drop);
    } else if (idx === disasterMonthIdx + 1) {
      val = Math.max(0.12, peak - drop + 0.04);
    } else {
      val = Math.max(0.18, peak - drop + 0.08 + (idx - disasterMonthIdx - 1) * 0.055);
    }
    const cloudCover = idx === cloudGapIdx ? 84 : disasterType === 'flood' && idx === disasterMonthIdx ? 62 : 12 + ((idx * 7) % 18);
    return {
      month,
      date: `2026-${String(idx + 1).padStart(2, '0')}-15`,
      ndvi: idx === cloudGapIdx ? null : Number(Math.min(0.92, Math.max(0.08, val)).toFixed(2)),
      baseline: Number((0.36 + Math.sin(((idx + 1) / 12) * Math.PI) * 0.34).toFixed(2)),
      cloud_cover_pct: cloudCover,
      source: 'Sentinel-2 L2A (synthetic)',
    };
  });
}

function buildAuditChain(claimId, createdAt, attestations, status, officerRemarks) {
  const entries = [];
  let prev = 'GENESIS';

  const push = (event_type, actor_role, actor_name, timestamp, payload) => {
    const payload_digest = sha256Hex(canonicalStringify(payload));
    const record_hash = sha256Hex({
      claim_id: claimId,
      event_type,
      actor_role,
      timestamp,
      payload_digest,
      prev_hash: prev,
    });
    entries.push({
      id: `${claimId}-AUD-${String(entries.length + 1).padStart(2, '0')}`,
      claim_id: claimId,
      event_type,
      actor_role,
      actor_name,
      timestamp,
      payload_digest,
      prev_hash: prev,
      record_hash,
      summary: payload.summary,
    });
    prev = record_hash;
  };

  push('claim_created', 'farmer', 'Farmer Declaration', createdAt, {
    summary: 'Initial draft claim packet created with parcel reference',
    claim_id: claimId,
  });

  attestations.forEach((att) => {
    push('attestation_added', att.role, att.name, att.timestamp, {
      summary: `${att.role === 'official' ? 'Village official' : 'Neighbour witness'} attestation recorded (${att.confidence} confidence)`,
      attestation_id: att.id,
      crop: att.crop_observed,
    });
  });

  push('evidence_computed', 'system', 'Evidence Reconstruction Engine', addHours(createdAt, 18), {
    summary: 'Satellite NDVI, SAR/FIRMS overlap, and completeness score computed',
    status,
  });

  if (officerRemarks && officerRemarks.length > 0) {
    officerRemarks.forEach((rem) => {
      push('officer_remark', 'officer', rem.author, rem.timestamp, {
        summary: `Officer review remark logged: "${rem.text.slice(0, 56)}${rem.text.length > 56 ? '…' : ''}"`,
      });
    });
  }

  return entries;
}

function addHours(iso, hours) {
  const d = new Date(iso);
  d.setHours(d.getHours() + hours);
  return d.toISOString();
}

// Seed specifications spanning 5 districts across 4 states (28 claims total)
const SEED_SPECS = [
  { id: 'BS-2026-MH-001', farmer: 'Ramesh Patil', phone: '+91-98230-41102', village: 'Shirol', district: 'Kolhapur', state: 'Maharashtra', disaster: 'flood', date: '2026-07-22', monthIdx: 6, lat: 16.7312, lng: 74.6012, area: 1.85, survey: '142/2A', crop: 'Sugarcane', status: 'forwarded_for_decision', tenure: 'Smallholder', boundary: 0.94, sarOverlap: 88, ndviContinuity: 0.92, docs: ['7/12 Extract (partial scan)', 'Aadhaar Copy (water-damaged)'], att: ['neighbour', 'neighbour', 'official'], conflict: false, cloudGap: -1, remarks: ['Boundary matches Bhuvan cadastral layer; forwarded for Tehsildar verification.'] },
  { id: 'BS-2026-MH-002', farmer: 'Sunita Jadhav', phone: '+91-98234-12904', village: 'Kurundwad', district: 'Kolhapur', state: 'Maharashtra', disaster: 'flood', date: '2026-07-24', monthIdx: 6, lat: 16.6884, lng: 74.5941, area: 1.2, survey: '88/1B', crop: 'Soybean', status: 'under_review', tenure: 'Tenant Farmer', boundary: 0.86, sarOverlap: 81, ndviContinuity: 0.88, docs: ['Crop sowing receipt'], att: ['neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-MH-003', farmer: 'Vikram Chavan', phone: '+91-98501-33412', village: 'Hatkanangale', district: 'Kolhapur', state: 'Maharashtra', disaster: 'flood', date: '2026-07-25', monthIdx: 6, lat: 16.7429, lng: 74.4425, area: 2.1, survey: '54/3', crop: 'Paddy', status: 'needs_evidence', tenure: 'Tenant Farmer', boundary: 0.62, sarOverlap: 54, ndviContinuity: 0.66, docs: [], att: ['neighbour'], conflict: true, cloudGap: 5, remarks: ['Declared paddy, but pre-flood NDVI trajectory shows sugarcane signature; check witness dates.'] },
  { id: 'BS-2026-MH-004', farmer: 'Meena Pawar', phone: '+91-97654-88210', village: 'Shirol', district: 'Kolhapur', state: 'Maharashtra', disaster: 'flood', date: '2026-07-23', monthIdx: 6, lat: 16.7224, lng: 74.6145, area: 0.95, survey: '149/4', crop: 'Soybean', status: 'under_review', tenure: 'Smallholder', boundary: 0.9, sarOverlap: 92, ndviContinuity: 0.91, docs: ['Bank passbook front page', '7/12 Extract'], att: ['neighbour', 'neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-MH-005', farmer: 'Ganesh Bhosale', phone: '+91-98229-70112', village: 'Kagal', district: 'Kolhapur', state: 'Maharashtra', disaster: 'flood', date: '2026-07-26', monthIdx: 6, lat: 16.5782, lng: 74.3168, area: 1.45, survey: '21/2', crop: 'Sugarcane', status: 'submitted', tenure: 'Smallholder', boundary: 0.72, sarOverlap: 68, ndviContinuity: 0.74, docs: ['Self-declaration form'], att: ['neighbour', 'neighbour'], conflict: false, cloudGap: 4, remarks: [] },
  { id: 'BS-2026-MH-006', farmer: 'Lata Shinde', phone: '+91-90112-45019', village: 'Kurundwad', district: 'Kolhapur', state: 'Maharashtra', disaster: 'flood', date: '2026-07-24', monthIdx: 6, lat: 16.6951, lng: 74.5788, area: 0.75, survey: '91/6', crop: 'Groundnut', status: 'needs_evidence', tenure: 'Tenant Farmer', boundary: 0.41, sarOverlap: 32, ndviContinuity: 0.35, docs: [], att: [], conflict: false, cloudGap: 5, remarks: ['Insufficient attestations and persistent cloud gap in June.'] },
  { id: 'BS-2026-MH-007', farmer: 'Deepak Mane', phone: '+91-98237-91234', village: 'Ichalkaranji', district: 'Kolhapur', state: 'Maharashtra', disaster: 'flood', date: '2026-07-21', monthIdx: 6, lat: 16.6912, lng: 74.4605, area: 1.65, survey: '104/1', crop: 'Turmeric', status: 'forwarded_for_decision', tenure: 'Smallholder', boundary: 0.91, sarOverlap: 85, ndviContinuity: 0.87, docs: ['7/12 Extract', 'Seed invoice'], att: ['neighbour', 'neighbour', 'official'], conflict: false, cloudGap: -1, remarks: ['Consistent multi-source evidence; ready for official field review.'] },

  { id: 'BS-2026-AS-008', farmer: 'Bimala Das', phone: '+91-94350-11820', village: 'Jonai', district: 'Dhemaji', state: 'Assam', disaster: 'flood', date: '2026-06-28', monthIdx: 5, lat: 27.7721, lng: 95.1582, area: 2.3, survey: 'DJ-44/12', crop: 'Paddy (Sali)', status: 'forwarded_for_decision', tenure: 'Smallholder', boundary: 0.93, sarOverlap: 94, ndviContinuity: 0.9, docs: ['Land revenue receipt (damaged)', 'KCC card copy'], att: ['neighbour', 'neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-AS-009', farmer: 'Ranjit Borah', phone: '+91-94351-22419', village: 'Silapathar', district: 'Dhemaji', state: 'Assam', disaster: 'flood', date: '2026-06-30', monthIdx: 5, lat: 27.5844, lng: 94.7145, area: 1.5, survey: 'DJ-18/7', crop: 'Mustard', status: 'under_review', tenure: 'Tenant Farmer', boundary: 0.78, sarOverlap: 76, ndviContinuity: 0.79, docs: ['Tenancy verbal note'], att: ['neighbour', 'official'], conflict: false, cloudGap: 4, remarks: [] },
  { id: 'BS-2026-AS-010', farmer: 'Dipika Gogoi', phone: '+91-98640-77123', village: 'Gogamukh', district: 'Dhemaji', state: 'Assam', disaster: 'flood', date: '2026-07-02', monthIdx: 6, lat: 27.4281, lng: 94.3168, area: 1.15, survey: 'DJ-91/4', crop: 'Paddy (Ahu)', status: 'needs_evidence', tenure: 'Tenant Farmer', boundary: 0.55, sarOverlap: 71, ndviContinuity: 0.42, docs: [], att: ['neighbour'], conflict: true, cloudGap: 5, remarks: ['Date conflict between farmer declaration and witness statement.'] },
  { id: 'BS-2026-AS-011', farmer: 'Hemanta Kalita', phone: '+91-94354-88901', village: 'Silapathar', district: 'Dhemaji', state: 'Assam', disaster: 'flood', date: '2026-06-29', monthIdx: 5, lat: 27.5965, lng: 94.7289, area: 2.6, survey: 'DJ-23/1', crop: 'Paddy (Sali)', status: 'under_review', tenure: 'Smallholder', boundary: 0.89, sarOverlap: 87, ndviContinuity: 0.86, docs: ['Panchayat tax slip'], att: ['neighbour', 'neighbour'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-AS-012', farmer: 'Monika Narah', phone: '+91-99540-33219', village: 'Jonai', district: 'Dhemaji', state: 'Assam', disaster: 'flood', date: '2026-07-03', monthIdx: 6, lat: 27.7618, lng: 95.1422, area: 0.88, survey: 'DJ-51/9', crop: 'Jute', status: 'submitted', tenure: 'Sharecropper', boundary: 0.38, sarOverlap: 49, ndviContinuity: 0.31, docs: [], att: ['same_device'], conflict: false, cloudGap: 4, remarks: ['Flagged: repeated submission from same device fingerprint.'] },
  { id: 'BS-2026-AS-013', farmer: 'Pranjal Saikia', phone: '+91-94355-64120', village: 'Gogamukh', district: 'Dhemaji', state: 'Assam', disaster: 'flood', date: '2026-06-27', monthIdx: 5, lat: 27.4392, lng: 94.3311, area: 1.72, survey: 'DJ-77/3', crop: 'Paddy (Sali)', status: 'forwarded_for_decision', tenure: 'Smallholder', boundary: 0.96, sarOverlap: 91, ndviContinuity: 0.94, docs: ['Patta copy', 'Seed subsidy receipt'], att: ['neighbour', 'neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },

  { id: 'BS-2026-AS-014', farmer: 'Jiten Hazarika', phone: '+91-94350-90412', village: 'Kaliabor', district: 'Nagaon', state: 'Assam', disaster: 'flood', date: '2026-07-12', monthIdx: 6, lat: 26.5512, lng: 92.9781, area: 1.4, survey: 'NG-12/4', crop: 'Paddy (Sali)', status: 'under_review', tenure: 'Smallholder', boundary: 0.85, sarOverlap: 82, ndviContinuity: 0.84, docs: ['Revenue notice (partial)'], att: ['neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-AS-015', farmer: 'Rina Begum', phone: '+91-98641-66201', village: 'Dhing', district: 'Nagaon', state: 'Assam', disaster: 'flood', date: '2026-07-14', monthIdx: 6, lat: 26.4682, lng: 92.4651, area: 0.92, survey: 'NG-38/2', crop: 'Vegetables', status: 'needs_evidence', tenure: 'Tenant Farmer', boundary: 0.52, sarOverlap: 59, ndviContinuity: 0.48, docs: [], att: ['neighbour'], conflict: false, cloudGap: 5, remarks: [] },
  { id: 'BS-2026-AS-016', farmer: 'Kamal Nath', phone: '+91-94352-41508', village: 'Raha', district: 'Nagaon', state: 'Assam', disaster: 'flood', date: '2026-07-10', monthIdx: 6, lat: 26.2314, lng: 92.5122, area: 2.05, survey: 'NG-67/8', crop: 'Jute', status: 'forwarded_for_decision', tenure: 'Smallholder', boundary: 0.9, sarOverlap: 89, ndviContinuity: 0.88, docs: ['Jamabandi extract'], att: ['neighbour', 'neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-AS-017', farmer: 'Arup Sharma', phone: '+91-99543-12881', village: 'Kaliabor', district: 'Nagaon', state: 'Assam', disaster: 'flood', date: '2026-07-15', monthIdx: 6, lat: 26.5419, lng: 92.9612, area: 1.1, survey: 'NG-15/5', crop: 'Black Gram', status: 'draft', tenure: 'Sharecropper', boundary: 0.34, sarOverlap: 24, ndviContinuity: 0.28, docs: [], att: [], conflict: false, cloudGap: 6, remarks: [] },
  { id: 'BS-2026-AS-018', farmer: 'Salma Khatun', phone: '+91-94357-77319', village: 'Dhing', district: 'Nagaon', state: 'Assam', disaster: 'flood', date: '2026-07-13', monthIdx: 6, lat: 26.4791, lng: 92.4789, area: 1.33, survey: 'NG-41/1', crop: 'Paddy (Ahu)', status: 'submitted', tenure: 'Smallholder', boundary: 0.76, sarOverlap: 72, ndviContinuity: 0.75, docs: ['Ration card copy'], att: ['neighbour', 'neighbour'], conflict: false, cloudGap: -1, remarks: [] },

  { id: 'BS-2026-OD-019', farmer: 'Subash Mohanty', phone: '+91-94370-12445', village: 'Jashipur', district: 'Mayurbhanj', state: 'Odisha', disaster: 'fire', date: '2026-04-18', monthIdx: 3, lat: 21.9665, lng: 86.0821, area: 1.6, survey: 'MB-204/3', crop: 'Cashew', status: 'forwarded_for_decision', tenure: 'Smallholder', boundary: 0.92, sarOverlap: 90, ndviContinuity: 0.91, docs: ['RoR copy (charred)', 'Forest edge survey note'], att: ['neighbour', 'neighbour', 'official'], conflict: false, cloudGap: -1, remarks: ['NASA FIRMS thermal anomaly intersects northeast parcel edge.'] },
  { id: 'BS-2026-OD-020', farmer: 'Padma Murmu', phone: '+91-94371-66512', village: 'Karanjia', district: 'Mayurbhanj', state: 'Odisha', disaster: 'fire', date: '2026-04-21', monthIdx: 3, lat: 21.7782, lng: 85.9742, area: 1.05, survey: 'MB-118/2', crop: 'Sal Seed / Millet', status: 'under_review', tenure: 'Tenant Farmer', boundary: 0.81, sarOverlap: 79, ndviContinuity: 0.78, docs: ['Gram Sabha letter'], att: ['neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-OD-021', farmer: 'Dinesh Naik', phone: '+91-99372-34109', village: 'Rairangpur', district: 'Mayurbhanj', state: 'Odisha', disaster: 'fire', date: '2026-04-25', monthIdx: 3, lat: 22.2641, lng: 86.1782, area: 2.2, survey: 'MB-301/6', crop: 'Wheat', status: 'needs_evidence', tenure: 'Smallholder', boundary: 0.63, sarOverlap: 46, ndviContinuity: 0.58, docs: [], att: ['neighbour'], conflict: true, cloudGap: -1, remarks: ['FIRMS fire hotspot is 1.4 km outside declared boundary; verify parcel coordinates.'] },
  { id: 'BS-2026-OD-022', farmer: 'Gauri Majhi', phone: '+91-94375-55823', village: 'Jashipur', district: 'Mayurbhanj', state: 'Odisha', disaster: 'fire', date: '2026-04-19', monthIdx: 3, lat: 21.9548, lng: 86.0991, area: 0.85, survey: 'MB-210/1', crop: 'Maize', status: 'submitted', tenure: 'Sharecropper', boundary: 0.74, sarOverlap: 83, ndviContinuity: 0.7, docs: ['Self-declaration'], att: ['neighbour', 'neighbour'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-OD-023', farmer: 'Manoj Behera', phone: '+91-94378-99012', village: 'Karanjia', district: 'Mayurbhanj', state: 'Odisha', disaster: 'fire', date: '2026-04-22', monthIdx: 3, lat: 21.7905, lng: 85.9899, area: 1.9, survey: 'MB-124/5', crop: 'Cashew', status: 'under_review', tenure: 'Smallholder', boundary: 0.88, sarOverlap: 84, ndviContinuity: 0.83, docs: ['RoR copy'], att: ['neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },

  { id: 'BS-2026-UK-024', farmer: 'Harish Rawat', phone: '+91-94120-33412', village: 'Bhimtal', district: 'Nainital', state: 'Uttarakhand', disaster: 'fire', date: '2026-05-09', monthIdx: 4, lat: 29.3442, lng: 79.5612, area: 1.35, survey: 'NT-72/4', crop: 'Orchard (Apple)', status: 'forwarded_for_decision', tenure: 'Smallholder', boundary: 0.91, sarOverlap: 86, ndviContinuity: 0.89, docs: ['Khatauni extract', 'Horticulture pass'], att: ['neighbour', 'neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-UK-025', farmer: 'Kavita Bisht', phone: '+91-94121-77640', village: 'Ramnagar', district: 'Nainital', state: 'Uttarakhand', disaster: 'fire', date: '2026-05-14', monthIdx: 4, lat: 29.3948, lng: 79.1265, area: 1.78, survey: 'NT-19/8', crop: 'Wheat', status: 'under_review', tenure: 'Tenant Farmer', boundary: 0.82, sarOverlap: 77, ndviContinuity: 0.8, docs: ['Patwari fire report note'], att: ['neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-UK-026', farmer: 'Pankaj Joshi', phone: '+91-97580-11298', village: 'Haldwani', district: 'Nainital', state: 'Uttarakhand', disaster: 'fire', date: '2026-05-16', monthIdx: 4, lat: 29.2183, lng: 79.5122, area: 0.72, survey: 'NT-88/1', crop: 'Litchi', status: 'needs_evidence', tenure: 'Sharecropper', boundary: 0.44, sarOverlap: 29, ndviContinuity: 0.36, docs: [], att: ['same_device'], conflict: true, cloudGap: -1, remarks: ['Low thermal overlap and witness statement mismatch; flagged for field inspection.'] },
  { id: 'BS-2026-UK-027', farmer: 'Geeta Negi', phone: '+91-94125-44102', village: 'Bhimtal', district: 'Nainital', state: 'Uttarakhand', disaster: 'fire', date: '2026-05-11', monthIdx: 4, lat: 29.3561, lng: 79.5488, area: 1.12, survey: 'NT-75/2', crop: 'Pea / Millet', status: 'submitted', tenure: 'Smallholder', boundary: 0.77, sarOverlap: 70, ndviContinuity: 0.76, docs: ['Self-declaration'], att: ['neighbour', 'neighbour'], conflict: false, cloudGap: -1, remarks: [] },
  { id: 'BS-2026-UK-028', farmer: 'Mahesh Pandey', phone: '+91-94129-88341', village: 'Ramnagar', district: 'Nainital', state: 'Uttarakhand', disaster: 'fire', date: '2026-05-13', monthIdx: 4, lat: 29.4062, lng: 79.1398, area: 1.54, survey: 'NT-24/3', crop: 'Sugarcane', status: 'under_review', tenure: 'Smallholder', boundary: 0.85, sarOverlap: 81, ndviContinuity: 0.82, docs: ['Khatauni copy'], att: ['neighbour', 'official'], conflict: false, cloudGap: -1, remarks: [] },
];

const WITNESS_NAMES = [
  'Savita Deshmukh',
  'Mohan Kulkarni',
  'Anil Kale',
  'Nirmala Devi',
  'Raghavendra Rao',
  'Bharati Deka',
  'Sanjay Verma',
  'Tulasi Pradhan',
];

const OFFICIAL_NAMES = [
  'Prakash Kulkarni (Talathi)',
  'Dhruba Barman (Gaon Burah)',
  'Smita Rout (Revenue Inspector)',
  'Rajendra Tiwari (Patwari)',
];

export function evaluateEvidenceClient(claim) {
  const weights = Object.fromEntries(SCORING_WEIGHTS.map((w) => [w.key, w.weight]));
  const available_evidence = [];
  const missing_evidence = [];
  const inconsistencies = [];
  const uncertainties = [];

  // 1. Satellite crop history (25)
  const validMonths = claim.ndvi_series.filter((p) => p.ndvi !== null).length;
  const continuityRatio = Math.min(1, validMonths / 12);
  const satRaw = Math.round(weights.satellite_crop_history * (claim.ndvi_continuity * 0.65 + continuityRatio * 0.35));
  if (validMonths >= 10) {
    available_evidence.push({
      id: 'ev-ndvi',
      category: 'satellite_crop_history',
      title: 'Sentinel-2 NDVI multi-temporal crop history',
      detail: `${validMonths}/12 monthly cloud-usable observations with visible drop at ${claim.disaster_date}.`,
      source: 'Sentinel-2 L2A (synthetic)',
    });
  } else {
    missing_evidence.push({
      id: 'ms-ndvi',
      category: 'satellite_crop_history',
      severity: 'medium',
      title: 'Incomplete optical NDVI time-series',
      detail: `Only ${validMonths}/12 months have usable cloud-free NDVI readings.`,
    });
  }
  const cloudGapMonth = claim.ndvi_series.find((p) => p.ndvi === null);
  if (cloudGapMonth) {
    uncertainties.push({
      id: 'un-cloud',
      severity: 'medium',
      title: `Optical cloud gap in ${cloudGapMonth.month}`,
      detail: `${cloudGapMonth.cloud_cover_pct}% cloud cover prevented Sentinel-2 vegetation observation. SAR radar used where available.`,
    });
  }

  // 2. Disaster impact confirmation (25)
  const impactRatio = Math.min(1, claim.disaster_overlap_pct / 100);
  const impactRaw = Math.round(weights.disaster_impact * impactRatio);
  if (claim.disaster_overlap_pct >= 60) {
    available_evidence.push({
      id: 'ev-impact',
      category: 'disaster_impact',
      title:
        claim.disaster_type === 'flood'
          ? 'Sentinel-1 SAR potential inundation overlap'
          : 'NASA FIRMS thermal anomaly proximity',
      detail: `Estimated ${claim.disaster_overlap_pct}% potential overlap with parcel polygon (est. ${((claim.parcel.area_ha * claim.disaster_overlap_pct) / 100).toFixed(2)} ha).`,
      source: claim.disaster_type === 'flood' ? 'Sentinel-1 GRD SAR (synthetic)' : 'NASA FIRMS VIIRS (synthetic)',
    });
  } else {
    missing_evidence.push({
      id: 'ms-impact',
      category: 'disaster_impact',
      severity: 'high',
      title: 'Limited satellite disaster overlap',
      detail: `Estimated overlap is only ${claim.disaster_overlap_pct}%. Ground verification is recommended.`,
    });
    uncertainties.push({
      id: 'un-overlap',
      severity: 'high',
      title: 'Low disaster footprint overlap',
      detail: `Only ${claim.disaster_overlap_pct}% of the parcel intersects the detected ${claim.disaster_type} layer.`,
    });
  }

  // 3. Parcel boundary match quality (15)
  const boundaryRaw = Math.round(weights.parcel_boundary * claim.boundary_quality);
  if (claim.boundary_quality >= 0.75) {
    available_evidence.push({
      id: 'ev-parcel',
      category: 'parcel_boundary',
      title: 'Parcel boundary spatial match',
      detail: `Survey ${claim.parcel.survey_number} matches reference layer at ${Math.round(claim.boundary_quality * 100)}% spatial alignment.`,
      source: 'ISRO Bhuvan (synthetic GeoJSON)',
    });
  } else {
    missing_evidence.push({
      id: 'ms-parcel',
      category: 'parcel_boundary',
      severity: 'medium',
      title: 'Unverified parcel boundary alignment',
      detail: `Alignment confidence is ${Math.round(claim.boundary_quality * 100)}%; cadastral corner coordinates need confirmation.`,
    });
    uncertainties.push({
      id: 'un-boundary',
      severity: 'medium',
      title: 'Boundary geometry uncertainty',
      detail: 'Polygon was approximated from verbal landmarks or partial survey map.',
    });
  }

  // 4. Multi-party attestations (20)
  const neighbours = claim.attestations.filter((a) => a.role === 'witness');
  const officials = claim.attestations.filter((a) => a.role === 'official');
  const dupFlags = claim.attestations.filter((a) => a.flags && a.flags.length > 0);
  let attScore = Math.min(12, neighbours.length * 6) + Math.min(8, officials.length * 8);
  if (dupFlags.length > 0) attScore = Math.max(0, attScore - 6);
  const attRaw = Math.min(weights.attestations, attScore);

  if (claim.attestations.length > 0) {
    available_evidence.push({
      id: 'ev-att',
      category: 'attestations',
      title: 'Multi-party community attestations',
      detail: `${neighbours.length} neighbour witness(es) and ${officials.length} village official(s) recorded with SHA-256 receipts.`,
      source: 'Community Attestation Log',
    });
  }
  if (neighbours.length < 2) {
    missing_evidence.push({
      id: 'ms-att-nb',
      category: 'attestations',
      severity: 'high',
      title: 'Fewer than 2 independent neighbour attestations',
      detail: `Currently ${neighbours.length} recorded; protocol recommends at least 2 independent neighbours.`,
    });
  }
  if (officials.length === 0) {
    missing_evidence.push({
      id: 'ms-att-off',
      category: 'attestations',
      severity: 'medium',
      title: 'No village official attestation yet',
      detail: 'Attestation by Talathi / Patwari / Gaon Burah is optional but strengthens dossier completeness.',
    });
  }
  if (dupFlags.length > 0) {
    inconsistencies.push({
      id: 'inc-device',
      severity: 'high',
      title: 'Same-device / duplicate attestation flag',
      detail: `${dupFlags.length} attestation(s) triggered an automated device-fingerprint similarity check.`,
    });
  }

  // 5. Farmer declaration & surviving documents (10)
  const docCount = claim.documents.length;
  const docsRaw = Math.min(weights.farmer_declaration_docs, 3 + docCount * 3.5);
  const roundedDocsRaw = Math.round(docsRaw);
  if (docCount > 0) {
    available_evidence.push({
      id: 'ev-docs',
      category: 'farmer_declaration_docs',
      title: 'Surviving / partial supporting documents',
      detail: `${docCount} supporting file(s) attached alongside signed farmer declaration.`,
      source: 'Farmer Upload',
    });
  } else {
    missing_evidence.push({
      id: 'ms-docs',
      category: 'farmer_declaration_docs',
      severity: 'medium',
      title: 'No surviving physical documents uploaded',
      detail: 'Expected in disaster-loss scenarios; satellite & attestation evidence carry primary weight.',
    });
  }

  // 6. Data consistency (5)
  const hasConflict = claim.attestations.some((a) => a.conflict_note) || claim.has_conflict;
  if (hasConflict) {
    inconsistencies.push({
      id: 'inc-crop-date',
      severity: 'high',
      title: 'Cross-source date or crop discrepancy',
      detail:
        claim.conflict_summary ||
        'Witness-reported crop/date range diverges from the declared record or pre-disaster NDVI profile.',
    });
  }
  const consistencyRaw = hasConflict ? 1 : dupFlags.length > 0 ? 2 : 5;

  const sub_scores = [
    {
      key: 'satellite_crop_history',
      label: 'Satellite crop history',
      score: satRaw,
      max_score: weights.satellite_crop_history,
      source: 'Sentinel-2 NDVI',
      reasoning: `${validMonths}/12 usable monthly observations; continuity index ${Math.round(claim.ndvi_continuity * 100)}%.`,
    },
    {
      key: 'disaster_impact',
      label: 'Disaster impact confirmation',
      score: impactRaw,
      max_score: weights.disaster_impact,
      source: claim.disaster_type === 'flood' ? 'Sentinel-1 SAR' : 'NASA FIRMS',
      reasoning: `Estimated ${claim.disaster_overlap_pct}% potential parcel overlap with detected ${claim.disaster_type} footprint.`,
    },
    {
      key: 'parcel_boundary',
      label: 'Parcel boundary match quality',
      score: boundaryRaw,
      max_score: weights.parcel_boundary,
      source: 'ISRO Bhuvan / GeoJSON',
      reasoning: `Boundary alignment quality assessed at ${Math.round(claim.boundary_quality * 100)}%.`,
    },
    {
      key: 'attestations',
      label: 'Multi-party attestations',
      score: attRaw,
      max_score: weights.attestations,
      source: 'Community + Official',
      reasoning: `${neighbours.length} neighbour witness(es), ${officials.length} official(s)${dupFlags.length ? `; ${dupFlags.length} flagged` : ''}.`,
    },
    {
      key: 'farmer_declaration_docs',
      label: 'Declaration & surviving documents',
      score: roundedDocsRaw,
      max_score: weights.farmer_declaration_docs,
      source: 'Farmer Declaration',
      reasoning: `Declaration present with ${docCount} attached surviving document(s).`,
    },
    {
      key: 'data_consistency',
      label: 'Data consistency',
      score: consistencyRaw,
      max_score: weights.data_consistency,
      source: 'Cross-source checks',
      reasoning: hasConflict
        ? 'Contradiction detected between declaration, witness dates, or NDVI crop pattern.'
        : dupFlags.length
          ? 'Device-reuse flag lowered consistency score.'
          : 'No material contradictions detected across available sources.',
    },
  ];

  const total_score = Math.max(0, Math.min(100, sub_scores.reduce((sum, s) => sum + s.score, 0)));

  return {
    claim_id: claim.id,
    total_score,
    confidence_label: getConfidenceLabel(total_score),
    weights: SCORING_WEIGHTS,
    sub_scores,
    available_evidence,
    missing_evidence,
    inconsistencies,
    uncertainties,
    computed_at: new Date().toISOString(),
    disclaimer:
      'Evidence completeness score indicates record strength for administrative review only. It does not determine legal ownership, eligibility, or claim approval.',
  };
}

export const INITIAL_CLAIMS = SEED_SPECS.map((spec, idx) => {
  const createdAt = `2026-${String(spec.monthIdx + 1).padStart(2, '0')}-${String(
    Math.min(28, Number(spec.date.slice(8, 10)) + 2)
  ).padStart(2, '0')}T08:${String((idx * 13) % 60).padStart(2, '0')}:00Z`;

  const attestations = spec.att.map((kind, aIdx) => {
    const isOfficial = kind === 'official';
    const isSameDevice = kind === 'same_device';
    const timestamp = addHours(createdAt, 4 + aIdx * 3);
    const id = `${spec.id}-ATT-${aIdx + 1}`;
    const name = isOfficial
      ? OFFICIAL_NAMES[idx % OFFICIAL_NAMES.length]
      : WITNESS_NAMES[(idx + aIdx) % WITNESS_NAMES.length];
    const role = isOfficial ? 'official' : 'witness';
    const observedCrop = spec.conflict && aIdx === 0 ? 'Different crop reported (Maize)' : spec.crop;
    const payload = {
      id,
      claim_id: spec.id,
      name,
      role,
      crop_observed: observedCrop,
      date_range: `${spec.date} ± 2 days`,
      timestamp,
    };
    return {
      id,
      claim_id: spec.id,
      name,
      role,
      relationship: isOfficial ? 'Village Revenue Official' : 'Adjacent Parcel Neighbour',
      phone_masked: isOfficial ? '+91-94***-**145' : `+91-98***-**${100 + ((idx * 7 + aIdx) % 899)}`,
      crop_observed: observedCrop,
      observation: isOfficial
        ? `Confirmed field visit note for survey ${spec.survey}; potential ${spec.disaster} impact observed.`
        : `Observed standing ${spec.crop} crop prior to ${spec.disaster} event on ${spec.date}.`,
      date_range: spec.conflict && aIdx === 0 ? '10 days prior to declared date' : `${spec.date} ± 2 days`,
      confidence: isOfficial ? 'High' : aIdx === 0 ? 'High' : 'Medium',
      geotag: { lat: Number((spec.lat + 0.0004 * (aIdx + 1)).toFixed(5)), lng: Number((spec.lng - 0.0003 * (aIdx + 1)).toFixed(5)) },
      timestamp,
      device_hash: isSameDevice ? 'dev-fp-repeat-991a' : `dev-fp-${idx}-${aIdx}`,
      flags: isSameDevice ? ['same_device_fingerprint'] : [],
      conflict_note: spec.conflict && aIdx === 0 ? 'Reported crop/date diverges from farmer declaration.' : null,
      record_hash: sha256Hex(canonicalStringify(payload)),
    };
  });

  const documents = spec.docs.map((title, dIdx) => ({
    id: `${spec.id}-DOC-${dIdx + 1}`,
    title,
    type: title.toLowerCase().includes('aadhaar') ? 'id_partial' : 'land_or_crop',
    uploaded_at: addHours(createdAt, 1),
    file_size_kb: 180 + dIdx * 95 + (idx % 40),
    condition: title.toLowerCase().includes('damaged') || title.toLowerCase().includes('charred') ? 'Partially damaged' : 'Readable',
    sha256: sha256Hex(`${spec.id}:${title}:${dIdx}`),
  }));

  const officer_remarks = spec.remarks.map((text, rIdx) => ({
    id: `${spec.id}-REM-${rIdx + 1}`,
    author: 'Ananya Verma, IAS',
    role: 'officer',
    text,
    timestamp: addHours(createdAt, 26 + rIdx * 5),
  }));

  const polygon = buildParcelPolygon(spec.lat, spec.lng, 0.0022 + (idx % 3) * 0.0006, 0.0004 * ((idx % 2) ? 1 : -1));
  const ndvi_series = buildNdviSeries(
    spec.monthIdx,
    spec.disaster,
    0.72 + (idx % 5) * 0.03,
    spec.sarOverlap > 70 ? 0.44 : 0.25,
    spec.cloudGap
  );

  const audit_chain = buildAuditChain(spec.id, createdAt, attestations, spec.status, officer_remarks);

  const claimBase = {
    id: spec.id,
    created_at: createdAt,
    updated_at: audit_chain[audit_chain.length - 1].timestamp,
    status: spec.status,
    disaster_type: spec.disaster,
    disaster_date: spec.date,
    season: spec.disaster === 'fire' ? 'Rabi / Zaid 2026' : 'Kharif 2026',
    farmer: {
      name: spec.farmer,
      phone: spec.phone,
      tenure_type: spec.tenure,
      village: spec.village,
      district: spec.district,
      state: spec.state,
    },
    parcel: {
      parcel_id: `PRC-${spec.id.slice(-6)}`,
      survey_number: spec.survey,
      area_ha: spec.area,
      estimated_affected_ha: Number(((spec.area * spec.sarOverlap) / 100).toFixed(2)),
      village: spec.village,
      district: spec.district,
      state: spec.state,
      center: [spec.lat, spec.lng],
      geometry: polygon,
      source: 'ISRO Bhuvan Cadastral (synthetic)',
    },
    declared_crops: [spec.crop],
    boundary_quality: spec.boundary,
    disaster_overlap_pct: spec.sarOverlap,
    ndvi_continuity: spec.ndviContinuity,
    has_conflict: spec.conflict,
    conflict_summary: spec.remarks.find((r) => r.toLowerCase().includes('conflict') || r.toLowerCase().includes('mismatch') || r.toLowerCase().includes('outside') || r.toLowerCase().includes('signature')) || null,
    ndvi_series,
    satellite_sources: [
      {
        provider: 'Copernicus Sentinel-2 L2A',
        acquisition_date: `2026-${String(spec.monthIdx + 1).padStart(2, '0')}-15`,
        metric: 'NDVI vegetation time-series (10m)',
        synthetic: true,
      },
      spec.disaster === 'flood'
        ? {
            provider: 'Copernicus Sentinel-1 GRD SAR',
            acquisition_date: spec.date,
            metric: 'VV/VH backscatter water-extent estimate',
            synthetic: true,
          }
        : {
            provider: 'NASA FIRMS VIIRS 375m',
            acquisition_date: spec.date,
            metric: 'Active thermal anomaly / FRP hotspot',
            synthetic: true,
          },
      {
        provider: 'ISRO Bhuvan',
        acquisition_date: '2026-01-10',
        metric: 'Synthetic parcel boundary reference layer',
        synthetic: true,
      },
    ],
    attestations,
    documents,
    officer_remarks,
    audit_chain,
    head_hash: audit_chain[audit_chain.length - 1].record_hash,
    is_synthetic: true,
  };

  const evidence = evaluateEvidenceClient(claimBase);
  return {
    ...claimBase,
    evidence_completeness_score: evidence.total_score,
    confidence_label: evidence.confidence_label,
    inconsistency_count: evidence.inconsistencies.length,
    uncertainty_count: evidence.uncertainties.length,
    missing_count: evidence.missing_evidence.length,
  };
});

export function buildParcelsGeoJson(claims = INITIAL_CLAIMS) {
  return {
    type: 'FeatureCollection',
    metadata: {
      source: 'BHOOMI-SHIELD synthetic parcel layer (ISRO Bhuvan schema placeholder)',
      is_synthetic: true,
      feature_count: claims.length,
    },
    features: claims.map((c) => ({
      type: 'Feature',
      properties: {
        claim_id: c.id,
        parcel_id: c.parcel.parcel_id,
        survey_number: c.parcel.survey_number,
        farmer_name: c.farmer.name,
        village: c.farmer.village,
        district: c.farmer.district,
        state: c.farmer.state,
        disaster_type: c.disaster_type,
        area_ha: c.parcel.area_ha,
        estimated_affected_ha: c.parcel.estimated_affected_ha,
        disaster_overlap_pct: c.disaster_overlap_pct,
        score: c.evidence_completeness_score,
        confidence_label: c.confidence_label,
        status: c.status,
      },
      geometry: c.parcel.geometry,
    })),
  };
}
