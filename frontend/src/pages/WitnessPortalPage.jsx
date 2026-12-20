import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, MapPin, ShieldCheck, ArrowRight } from 'lucide-react';
import { api } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ROLES } from '@/lib/constants';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { HashBadge } from '@/components/ui/HashBadge';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';

export default function WitnessPortalPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const isOfficial = user?.role === ROLES.OFFICIAL;

  const [claims, setClaims] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const [form, setForm] = useState({
    claim_id: searchParams.get('claimId') || 'BS-2026-MH-003',
    name: user?.name || (isOfficial ? 'Prakash Kulkarni' : 'Savita Deshmukh'),
    phone: user?.phone || '+91-98231-55210',
    role: isOfficial ? 'official' : 'witness',
    relationship: isOfficial ? 'Village Talathi / Patwari' : 'Adjacent Parcel Neighbour',
    crop_observed: 'Paddy',
    date_range: '2026-07-23 to 2026-07-26',
    confidence: 'High',
    observation: '',
    include_geotag: true,
    lat: 16.7315,
    lng: 74.6018,
  });

  useEffect(() => {
    api.listClaims({ page_size: 40 }).then((res) => {
      setClaims(res.items || []);
    });
  }, []);

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.observation.trim()) {
      toast.warning('Observation required', 'Please briefly describe what you observed on the parcel.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createAttestation(form.claim_id, {
        name: form.name,
        phone: form.phone,
        role: form.role,
        relationship: form.relationship,
        crop_observed: form.crop_observed,
        date_range: form.date_range,
        confidence: form.confidence,
        observation: form.observation.trim(),
        geotag: form.include_geotag ? { lat: Number(form.lat), lng: Number(form.lng) } : null,
      });
      setReceipt(res);
      toast.success(
        'Attestation recorded with SHA-256 receipt',
        `Updated score for ${form.claim_id}: ${res.updated_score}/100`
      );
    } catch (err) {
      toast.error('Submission failed', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-100 text-forest-800 dark:bg-forest-900/45 dark:text-forest-300">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Attestation Recorded & Chained
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Your statement has been timestamped and linked to claim <strong>{form.claim_id}</strong> with a tamper-evident SHA-256 hash.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <HashBadge hash={receipt.attestation.record_hash} />
            <Badge variant="forest">
              Updated Completeness: {receipt.updated_score}/100 ({receipt.confidence_label})
            </Badge>
          </div>
          {receipt.attestation.conflict_note && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              Note: {receipt.attestation.conflict_note} Officers will review this discrepancy transparently.
            </div>
          )}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button variant="primary" onClick={() => setReceipt(null)}>
              Submit Another Attestation
            </Button>
            <Link to={`/verify/${form.claim_id}`}>
              <Button variant="secondary">
                Verify Claim Hash <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Card>
        <DisclaimerBanner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        badge={
          <Badge variant={isOfficial ? 'wheat' : 'soil'}>
            {isOfficial ? 'Village Official Portal (Higher Weight)' : 'Neighbour Witness Portal'}
          </Badge>
        }
        title="Submit Community Attestation"
        subtitle="Provide a truthful supporting observation when physical land/crop documents were damaged or lost. Each statement generates a SHA-256 receipt."
      />

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Select Claim ID *</label>
              <select
                value={form.claim_id}
                onChange={(e) => update({ claim_id: e.target.value })}
                className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm font-mono dark:border-satellite-700 dark:bg-satellite-950"
              >
                {claims.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.farmer.name} ({c.farmer.village}, {c.farmer.district}) [{c.disaster_type}]
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Your Name *</label>
              <input
                value={form.name}
                onChange={(e) => update({ name: e.target.value })}
                required
                className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Relationship to Farmer *</label>
              <select
                value={form.relationship}
                onChange={(e) => update({ relationship: e.target.value })}
                className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
              >
                <option value="Adjacent Parcel Neighbour">Adjacent Parcel Neighbour</option>
                <option value="Same Village Farmer">Same Village Farmer</option>
                <option value="Village Talathi / Patwari">Village Talathi / Patwari</option>
                <option value="Gram Panchayat / Gaon Burah">Gram Panchayat / Gaon Burah</option>
                <option value="Agricultural Cooperative Member">Agricultural Cooperative Member</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Observed Crop Grown *</label>
              <input
                value={form.crop_observed}
                onChange={(e) => update({ crop_observed: e.target.value })}
                placeholder="e.g. Sugarcane, Soybean, Paddy"
                required
                className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Date Range Observed *</label>
              <input
                value={form.date_range}
                onChange={(e) => update({ date_range: e.target.value })}
                placeholder="e.g. 2026-07-22 to 2026-07-25"
                required
                className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">What did you observe? *</label>
              <textarea
                rows={4}
                value={form.observation}
                onChange={(e) => update({ observation: e.target.value })}
                placeholder="Describe the standing crop before the disaster and potential visible damage after the flood/fire..."
                required
                className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-950"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Confidence Level</label>
              <div className="flex gap-2">
                {['High', 'Medium', 'Low'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => update({ confidence: lvl })}
                    className={`flex-1 rounded-xl border py-2 text-xs font-semibold transition-colors ${
                      form.confidence === lvl
                        ? 'border-forest-800 bg-forest-900 text-wheat-50 dark:bg-forest-600'
                        : 'border-soil-200 bg-soil-50 dark:border-satellite-700 dark:bg-satellite-800'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-end">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-soil-200 bg-soil-50/70 px-3.5 py-2.5 text-xs font-medium dark:border-satellite-700 dark:bg-satellite-800/50">
                <input
                  type="checkbox"
                  checked={form.include_geotag}
                  onChange={(e) => update({ include_geotag: e.target.checked })}
                  className="accent-forest-700"
                />
                <MapPin className="h-3.5 w-3.5 text-forest-700" />
                Attach optional geotag ({form.lat}, {form.lng})
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-soil-100 pt-4 dark:border-satellite-800">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-forest-600" />
              Signed with UTC timestamp & SHA-256
            </span>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Signing Receipt…' : 'Submit Attestation'}
            </Button>
          </div>
        </form>
      </Card>

      <DisclaimerBanner />
    </div>
  );
}
