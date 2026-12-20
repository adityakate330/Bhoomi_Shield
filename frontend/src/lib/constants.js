export const ROLES = {
  FARMER: 'farmer',
  WITNESS: 'witness',
  OFFICIAL: 'official',
  OFFICER: 'officer',
};

export const ROLE_META = {
  farmer: {
    id: 'farmer',
    homePath: '/farmer',
    accent: 'forest',
    badgeClass:
      'bg-forest-100 text-forest-900 border-forest-200 dark:bg-forest-900/40 dark:text-forest-200 dark:border-forest-800',
  },
  witness: {
    id: 'witness',
    homePath: '/witness',
    accent: 'soil',
    badgeClass:
      'bg-soil-100 text-soil-900 border-soil-200 dark:bg-soil-900/40 dark:text-soil-200 dark:border-soil-700',
  },
  official: {
    id: 'official',
    homePath: '/witness',
    accent: 'wheat',
    badgeClass:
      'bg-wheat-200 text-soil-900 border-wheat-400 dark:bg-amber-900/30 dark:text-wheat-200 dark:border-amber-700',
  },
  officer: {
    id: 'officer',
    homePath: '/officer',
    accent: 'satellite',
    badgeClass:
      'bg-satellite-100 text-satellite-900 border-satellite-200 dark:bg-satellite-800 dark:text-satellite-100 dark:border-satellite-700',
  },
};

export const DISASTER_TYPES = {
  FLOOD: 'flood',
  FIRE: 'fire',
};

// Carefully worded non-decisional statuses (never "approved" / "eligible" / "rejected")
export const CLAIM_STATUSES = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  NEEDS_EVIDENCE: 'needs_evidence',
  FORWARDED_FOR_DECISION: 'forwarded_for_decision',
};

// Mirrors backend/app/services/scoring.py weights exactly (sum = 100)
export const SCORING_WEIGHTS = [
  {
    key: 'satellite_crop_history',
    weight: 25,
    source: 'Sentinel-2 NDVI',
    label: 'Satellite crop history',
  },
  {
    key: 'disaster_impact',
    weight: 25,
    source: 'Sentinel-1 SAR / NASA FIRMS',
    label: 'Disaster impact confirmation',
  },
  {
    key: 'parcel_boundary',
    weight: 15,
    source: 'ISRO Bhuvan / GeoJSON',
    label: 'Parcel boundary match quality',
  },
  {
    key: 'attestations',
    weight: 20,
    source: 'Community + Village Official',
    label: 'Multi-party attestations',
  },
  {
    key: 'farmer_declaration_docs',
    weight: 10,
    source: 'Farmer Declaration',
    label: 'Declaration & surviving documents',
  },
  {
    key: 'data_consistency',
    weight: 5,
    source: 'Cross-source checks',
    label: 'Data consistency',
  },
];

export const DISTRICTS = [
  { name: 'Kolhapur', state: 'Maharashtra', code: 'MH', primaryDisaster: 'flood', center: [16.705, 74.2433] },
  { name: 'Dhemaji', state: 'Assam', code: 'AS', primaryDisaster: 'flood', center: [27.4796, 94.5579] },
  { name: 'Nagaon', state: 'Assam', code: 'AS', primaryDisaster: 'flood', center: [26.3464, 92.684] },
  { name: 'Mayurbhanj', state: 'Odisha', code: 'OD', primaryDisaster: 'fire', center: [21.9287, 86.7351] },
  { name: 'Nainital', state: 'Uttarakhand', code: 'UK', primaryDisaster: 'fire', center: [29.2183, 79.4636] },
];

export const DECISION_SUPPORT_DISCLAIMER =
  'Decision-support only: BHOOMI-SHIELD reconstructs supporting evidence and highlights uncertainty. It does not establish legal ownership, determine compensation eligibility, or approve/reject claims.';

export const SYNTHETIC_DATA_NOTICE =
  'Synthetic demo data — parcels, satellite observations, and records shown are simulated for demonstration.';
