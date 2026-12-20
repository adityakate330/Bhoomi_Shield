import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Waves,
  Flame,
  Plus,
  Trash2,
  Check,
} from 'lucide-react';
import { api } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { DISTRICTS } from '@/lib/constants';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Stepper } from '@/components/ui/Stepper';
import { FileDropzone } from '@/components/ui/FileDropzone';
import { HashBadge } from '@/components/ui/HashBadge';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';
import { ParcelPickerMap } from '@/components/map/ParcelPickerMap';

const WIZARD_STEPS = [
  { id: 'farmer', label: 'Farmer Details' },
  { id: 'disaster', label: 'Disaster Info' },
  { id: 'parcel', label: 'Select Parcel' },
  { id: 'crops', label: 'Crops & Season' },
  { id: 'docs', label: 'Documents' },
  { id: 'witness', label: 'Invite Witnesses' },
  { id: 'review', label: 'Review & Submit' },
];

const CROP_OPTIONS = [
  'Paddy (Sali)',
  'Paddy (Ahu)',
  'Sugarcane',
  'Soybean',
  'Cotton',
  'Wheat',
  'Mustard',
  'Jute',
  'Groundnut',
  'Turmeric',
  'Cashew',
  'Maize',
  'Orchard (Apple)',
  'Vegetables',
];

export default function NewClaimWizardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [createdClaim, setCreatedClaim] = useState(null);
  const [errors, setErrors] = useState({});
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [form, setForm] = useState({
    farmer_name: user?.name || 'Ramesh Patil',
    farmer_phone: user?.phone || '+91-98230-41102',
    tenure_type: 'Smallholder',
    village: user?.village || 'Shirol',
    district: user?.district || 'Kolhapur',
    state: user?.state || 'Maharashtra',
    state_code: 'MH',
    disaster_type: 'flood',
    disaster_date: '2026-07-24',
    survey_number: '142/5B',
    area_ha: 1.4,
    lat: 16.705,
    lng: 74.2433,
    geometry: null,
    season: 'Kharif 2026',
    declared_crops: ['Sugarcane'],
    documents: [],
    witness_phones: ['+91-98231-55210'],
    witness_input: '',
  });

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const handleDistrictChange = (districtName) => {
    const match = DISTRICTS.find((d) => d.name === districtName);
    if (match) {
      update({
        district: match.name,
        state: match.state,
        state_code: match.code,
        disaster_type: match.primaryDisaster,
        lat: match.center[0],
        lng: match.center[1],
      });
    }
  };

  const validateStep = (idx) => {
    const nextErr = {};
    if (idx === 0) {
      if (!form.farmer_name.trim()) nextErr.farmer_name = 'Farmer name is required';
      if (!form.farmer_phone.trim()) nextErr.farmer_phone = 'Phone number is required';
      if (!form.village.trim()) nextErr.village = 'Village name is required';
    } else if (idx === 1) {
      if (!form.disaster_date) nextErr.disaster_date = 'Please select the approximate disaster date';
    } else if (idx === 2) {
      if (!form.survey_number.trim() && !form.geometry) {
        nextErr.survey_number = 'Enter a survey number or outline your parcel on the map';
      }
      if (!form.area_ha || Number(form.area_ha) <= 0) {
        nextErr.area_ha = 'Enter a valid area in hectares';
      }
    } else if (idx === 3) {
      if (!form.declared_crops.length) nextErr.declared_crops = 'Select at least one crop';
    }
    setErrors(nextErr);
    return Object.keys(nextErr).length === 0;
  };

  const next = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(WIZARD_STEPS.length - 1, s + 1));
    }
  };

  const prev = () => setStep((s) => Math.max(0, s - 1));

  const toggleCrop = (crop) => {
    update({
      declared_crops: form.declared_crops.includes(crop)
        ? form.declared_crops.filter((c) => c !== crop)
        : [...form.declared_crops, crop],
    });
  };

  const addWitnessPhone = () => {
    const val = form.witness_input.trim();
    if (!val) return;
    if (!form.witness_phones.includes(val)) {
      update({ witness_phones: [...form.witness_phones, val], witness_input: '' });
    } else {
      update({ witness_input: '' });
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const claim = await api.createClaim({
        farmer_name: form.farmer_name,
        farmer_phone: form.farmer_phone,
        tenure_type: form.tenure_type,
        village: form.village,
        district: form.district,
        state: form.state,
        state_code: form.state_code,
        disaster_type: form.disaster_type,
        disaster_date: form.disaster_date,
        survey_number: form.survey_number,
        area_ha: Number(form.area_ha),
        lat: form.lat,
        lng: form.lng,
        geometry: form.geometry,
        season: form.season,
        declared_crops: form.declared_crops,
        documents: form.documents,
      });
      setCreatedClaim(claim);
      toast.success('Draft Claim Packet Created', `ID: ${claim.id} (SHA-256 genesis logged)`);
    } catch (err) {
      toast.error('Could not submit claim', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const inviteLink = createdClaim
    ? `${window.location.origin}/witness?claimId=${createdClaim.id}`
    : `${window.location.origin}/witness`;

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopiedInvite(true);
      toast.info('Witness invite link copied');
      window.setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      // ignore
    }
  };

  if (createdClaim) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-100 text-forest-800 dark:bg-forest-900/45 dark:text-forest-300">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Draft Claim Packet Registered
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Your evidence packet has been assigned a unique ID and tamper-evident SHA-256 genesis record.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Badge variant="forest" className="font-mono text-sm px-3 py-1">
              {createdClaim.id}
            </Badge>
            <HashBadge hash={createdClaim.head_hash} />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Initial Evidence Completeness Score: <strong>{createdClaim.evidence_completeness_score}/100</strong> ({createdClaim.confidence_label})
          </p>

          <div className="mt-6 rounded-xl border border-soil-200 bg-soil-50/70 p-4 text-left dark:border-satellite-700 dark:bg-satellite-800/50">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Share this invite link with neighbouring witnesses or village official:
            </p>
            <div className="mt-2 flex items-center gap-2">
              <input
                readOnly
                value={inviteLink}
                className="flex-1 rounded-lg border border-soil-200 bg-white px-3 py-2 font-mono text-xs dark:border-satellite-700 dark:bg-satellite-900"
              />
              <Button variant="secondary" size="sm" onClick={copyInvite}>
                {copiedInvite ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button variant="primary" onClick={() => navigate(`/farmer/claims/${createdClaim.id}`)}>
              View Claim Checklist
            </Button>
            <Button variant="secondary" onClick={() => navigate('/farmer')}>
              Back to My Claims
            </Button>
          </div>
        </Card>
        <DisclaimerBanner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        badge={<Badge variant="wheat">7-Step Registration Wizard</Badge>}
        title="Register Disaster Claim Draft"
        subtitle="Provide available information. Surviving physical documents are optional — satellite & witness evidence will supplement missing records."
        actions={
          <Link to="/farmer">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>
          </Link>
        }
      />

      <Card className="p-5 sm:p-6">
        <Stepper steps={WIZARD_STEPS} currentStep={step} onStepClick={setStep} />
      </Card>

      <Card className="p-5 sm:p-7">
        {/* Step 0: Farmer Details */}
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              1. Farmer Details
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Full Name *</label>
                <input
                  value={form.farmer_name}
                  onChange={(e) => update({ farmer_name: e.target.value })}
                  className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
                />
                {errors.farmer_name && <p className="mt-1 text-xs text-red-600">{errors.farmer_name}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Mobile Number *</label>
                <input
                  value={form.farmer_phone}
                  onChange={(e) => update({ farmer_phone: e.target.value })}
                  className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
                />
                {errors.farmer_phone && <p className="mt-1 text-xs text-red-600">{errors.farmer_phone}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">District</label>
                <select
                  value={form.district}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
                >
                  {DISTRICTS.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name} ({d.state})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Village *</label>
                <input
                  value={form.village}
                  onChange={(e) => update({ village: e.target.value })}
                  className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
                />
                {errors.village && <p className="mt-1 text-xs text-red-600">{errors.village}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">Cultivation / Tenure Type</label>
                <div className="flex flex-wrap gap-2">
                  {['Smallholder', 'Tenant Farmer', 'Sharecropper', 'Marginal Owner'].map((tType) => (
                    <button
                      key={tType}
                      type="button"
                      onClick={() => update({ tenure_type: tType })}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                        form.tenure_type === tType
                          ? 'border-forest-800 bg-forest-900 text-wheat-50 dark:bg-forest-600'
                          : 'border-soil-200 bg-soil-50 text-slate-700 hover:bg-soil-100 dark:border-satellite-700 dark:bg-satellite-800 dark:text-slate-200'
                      }`}
                    >
                      {tType}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 1: Disaster Type & Date */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              2. Disaster Type & Approximate Date
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { type: 'flood', label: 'Flood / Inundation', icon: Waves, desc: 'Uses Sentinel-1 SAR radar + NDVI pre/post analysis.' },
                { type: 'fire', label: 'Agricultural / Forest Fire', icon: Flame, desc: 'Uses NASA FIRMS thermal hotspots + NDVI drop.' },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = form.disaster_type === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => update({ disaster_type: opt.type })}
                    className={`rounded-2xl border p-5 text-left transition-all ${
                      active
                        ? 'border-forest-700 bg-forest-50 ring-2 ring-forest-500/20 dark:border-forest-500 dark:bg-forest-950/35'
                        : 'border-soil-200 bg-white hover:border-soil-300 dark:border-satellite-700 dark:bg-satellite-900'
                    }`}
                  >
                    <Icon className={`h-6 w-6 ${opt.type === 'flood' ? 'text-sky-600' : 'text-orange-600'}`} />
                    <p className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                      {opt.label}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
            <div className="max-w-xs">
              <label className="mb-1 block text-xs font-semibold">Approximate Disaster Date *</label>
              <input
                type="date"
                value={form.disaster_date}
                onChange={(e) => update({ disaster_date: e.target.value })}
                className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
              />
              {errors.disaster_date && <p className="mt-1 text-xs text-red-600">{errors.disaster_date}</p>}
            </div>
          </div>
        )}

        {/* Step 2: Parcel Selection */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              3. Parcel Selection & Boundary
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Survey / Gat / Plot Number</label>
                <input
                  value={form.survey_number}
                  onChange={(e) => update({ survey_number: e.target.value })}
                  placeholder="e.g. 142/2A"
                  className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm font-mono dark:border-satellite-700 dark:bg-satellite-950"
                />
                {errors.survey_number && <p className="mt-1 text-xs text-red-600">{errors.survey_number}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Estimated Parcel Area (ha) *</label>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  value={form.area_ha}
                  onChange={(e) => update({ area_ha: e.target.value })}
                  className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm font-mono dark:border-satellite-700 dark:bg-satellite-950"
                />
                {errors.area_ha && <p className="mt-1 text-xs text-red-600">{errors.area_ha}</p>}
              </div>
            </div>
            <ParcelPickerMap
              center={[form.lat, form.lng]}
              value={form.geometry}
              onChange={({ geometry, center, area_ha }) =>
                update({
                  geometry,
                  lat: center[0],
                  lng: center[1],
                  ...(area_ha > 0 ? { area_ha } : {}),
                })
              }
            />
          </div>
        )}

        {/* Step 3: Crops & Season */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              4. Declared Crops & Agricultural Season
            </h2>
            <div className="max-w-xs">
              <label className="mb-1 block text-xs font-semibold">Season</label>
              <select
                value={form.season}
                onChange={(e) => update({ season: e.target.value })}
                className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
              >
                <option value="Kharif 2026">Kharif 2026 (Monsoon)</option>
                <option value="Rabi 2025-26">Rabi 2025-26 (Winter)</option>
                <option value="Zaid 2026">Zaid 2026 (Summer)</option>
                <option value="Perennial / Orchard">Perennial / Orchard</option>
              </select>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold">Select crop(s) grown at the time of disaster *</p>
              <div className="flex flex-wrap gap-2">
                {CROP_OPTIONS.map((crop) => {
                  const selected = form.declared_crops.includes(crop);
                  return (
                    <button
                      key={crop}
                      type="button"
                      onClick={() => toggleCrop(crop)}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                        selected
                          ? 'border-forest-800 bg-forest-900 text-wheat-50 dark:bg-forest-600'
                          : 'border-soil-200 bg-white text-slate-700 hover:bg-soil-50 dark:border-satellite-700 dark:bg-satellite-800 dark:text-slate-200'
                      }`}
                    >
                      {crop}
                    </button>
                  );
                })}
              </div>
              {errors.declared_crops && <p className="mt-2 text-xs text-red-600">{errors.declared_crops}</p>}
            </div>
          </div>
        )}

        {/* Step 4: Surviving Documents */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              5. Upload Any Surviving Documents (Optional)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              If your documents were destroyed, you can skip this step safely. Partial, water-stained, or charred photos are also helpful.
            </p>
            <FileDropzone
              files={form.documents}
              onFilesChange={(documents) => update({ documents })}
            />
          </div>
        )}

        {/* Step 5: Invite Witnesses */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              6. Invite Neighbours & Village Official
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Protocol recommends at least <strong>2 independent neighbours</strong> plus an optional village official (Talathi / Patwari / Gaon Burah).
            </p>
            <div className="flex gap-2">
              <input
                value={form.witness_input}
                onChange={(e) => update({ witness_input: e.target.value })}
                placeholder="+91-98XXX-XXXXX"
                className="flex-1 rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
              />
              <Button type="button" variant="secondary" onClick={addWitnessPhone}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </div>
            <ul className="space-y-2">
              {form.witness_phones.map((phone) => (
                <li
                  key={phone}
                  className="flex items-center justify-between rounded-xl border border-soil-200 bg-soil-50 px-3.5 py-2 text-sm dark:border-satellite-700 dark:bg-satellite-800"
                >
                  <span className="font-mono">{phone}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${phone}`}
                    onClick={() =>
                      update({ witness_phones: form.witness_phones.filter((p) => p !== phone) })
                    }
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-xs text-slate-500">
              A shareable QR/link invite will be generated immediately after you submit the claim draft.
            </p>
          </div>
        )}

        {/* Step 6: Review & Submit */}
        {step === 6 && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              7. Review & Submit Claim Draft
            </h2>
            <dl className="grid gap-4 rounded-2xl border border-soil-200 bg-soil-50/70 p-4 text-sm sm:grid-cols-2 dark:border-satellite-700 dark:bg-satellite-800/50">
              <div>
                <dt className="text-xs text-slate-500">Farmer</dt>
                <dd className="font-semibold">{form.farmer_name} ({form.tenure_type})</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Location</dt>
                <dd className="font-semibold">{form.village}, {form.district}, {form.state}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Disaster</dt>
                <dd className="font-semibold capitalize">{form.disaster_type} on {form.disaster_date}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Parcel & Area</dt>
                <dd className="font-semibold">
                  Survey {form.survey_number || 'Drawn'} • {form.area_ha} ha
                  {form.geometry ? ' (polygon attached)' : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Declared Crops</dt>
                <dd className="font-semibold">{form.declared_crops.join(', ')}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Surviving Docs / Witnesses</dt>
                <dd className="font-semibold">
                  {form.documents.length} file(s) • {form.witness_phones.length} invite(s)
                </dd>
              </div>
            </dl>
            <DisclaimerBanner />
          </div>
        )}

        {/* Navigation buttons */}
        <div className="mt-7 flex items-center justify-between border-t border-soil-100 pt-5 dark:border-satellite-800">
          <Button variant="secondary" onClick={prev} disabled={step === 0}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </Button>
          {step < WIZARD_STEPS.length - 1 ? (
            <Button variant="primary" onClick={next}>
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Generating Hash Packet…' : 'Submit Claim Draft'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
