import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, Search, QrCode } from 'lucide-react';
import { api } from '@/api';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { HashBadge } from '@/components/ui/HashBadge';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';
import { formatDateTime } from '@/lib/formatters';

export default function VerifyPage() {
  const { claimId: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const [claimId, setClaimId] = useState(paramId || 'BS-2026-MH-001');
  const [shortHash, setShortHash] = useState(searchParams.get('h') || '');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runVerify = async (id, h) => {
    if (!id.trim()) return;
    setLoading(true);
    try {
      const res = await api.verifyClaim(id.trim(), h.trim());
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramId) {
      runVerify(paramId, searchParams.get('h') || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    runVerify(claimId, shortHash);
  };

  return (
    <div className="bg-topo min-h-[calc(100vh-10rem)] py-10">
      <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6">
        <PageHeader
          badge={
            <Badge variant="forest">
              <QrCode className="h-3.5 w-3.5" /> Public Integrity Check • Zero Personal Data
            </Badge>
          }
          title="Verify Claim Packet QR / SHA-256 Hash"
          subtitle="Recomputes the claim SHA-256 audit chain and compares against the provided short hash. Farmer name, phone, and personal documents are never exposed."
        />

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label htmlFor="verify-id" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Claim ID
              </label>
              <input
                id="verify-id"
                value={claimId}
                onChange={(e) => setClaimId(e.target.value)}
                placeholder="BS-2026-MH-001"
                className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 font-mono text-sm dark:border-satellite-700 dark:bg-satellite-950"
              />
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="verify-hash" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Short Hash (optional)
              </label>
              <input
                id="verify-hash"
                value={shortHash}
                onChange={(e) => setShortHash(e.target.value)}
                placeholder="e.g. a94f92e1"
                className="w-full rounded-xl border border-soil-300 bg-white px-3.5 py-2.5 font-mono text-sm dark:border-satellite-700 dark:bg-satellite-950"
              />
            </div>
            <div className="flex items-end sm:col-span-2">
              <Button type="submit" variant="primary" className="w-full" disabled={loading}>
                <Search className="h-4 w-4" aria-hidden="true" />
                {loading ? '...' : 'Verify'}
              </Button>
            </div>
          </form>

          <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
            <span>Try:</span>
            <button
              type="button"
              onClick={() => {
                setClaimId('BS-2026-MH-001');
                setShortHash('');
                runVerify('BS-2026-MH-001', '');
              }}
              className="font-mono font-semibold text-forest-800 underline dark:text-forest-400"
            >
              Valid check
            </button>
            <button
              type="button"
              onClick={() => {
                setClaimId('BS-2026-MH-001');
                setShortHash('deadbeef');
                runVerify('BS-2026-MH-001', 'deadbeef');
              }}
              className="font-mono font-semibold text-red-700 underline dark:text-red-400"
            >
              Simulate tampered hash
            </button>
          </div>

          {result && (
            <div
              className={`mt-6 rounded-2xl border p-5 ${
                result.status === 'VALID'
                  ? 'border-forest-300 bg-forest-50/70 dark:border-forest-700 dark:bg-forest-950/30'
                  : 'border-red-300 bg-red-50/80 dark:border-red-800 dark:bg-red-950/30'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {result.status === 'VALID' ? (
                    <ShieldCheck className="h-7 w-7 text-forest-700 dark:text-forest-400" />
                  ) : (
                    <ShieldAlert className="h-7 w-7 text-red-700 dark:text-red-400" />
                  )}
                  <div>
                    <p className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      {result.status}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {result.status === 'VALID'
                        ? 'SHA-256 chain intact and digest matches.'
                        : result.status === 'NOT_FOUND'
                          ? 'No claim record found for that ID.'
                          : 'Hash mismatch detected — packet may have been altered.'}
                    </p>
                  </div>
                </div>
                {result.head_hash && <HashBadge hash={result.head_hash} />}
              </div>

              {result.status !== 'NOT_FOUND' && (
                <dl className="mt-4 grid gap-3 border-t border-black/10 pt-4 text-xs sm:grid-cols-3 dark:border-white/10">
                  <div>
                    <dt className="text-slate-500">District / State</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">
                      {result.district}, {result.state}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Disaster Type</dt>
                    <dd className="font-semibold capitalize text-slate-900 dark:text-white">
                      {result.disaster_type}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Completeness Score</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">
                      {result.evidence_completeness_score}/100 ({result.confidence_label})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Chain Records</dt>
                    <dd className="font-mono font-semibold">{result.record_count}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Expected Short Hash</dt>
                    <dd className="font-mono font-semibold">{result.computed_short_hash}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Last Updated</dt>
                    <dd className="font-semibold">{formatDateTime(result.last_updated_utc)}</dd>
                  </div>
                </dl>
              )}
            </div>
          )}
        </Card>

        <DisclaimerBanner />
      </div>
    </div>
  );
}
