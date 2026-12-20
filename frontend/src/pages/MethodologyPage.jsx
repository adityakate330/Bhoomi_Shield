import { Satellite, Waves, Flame, ShieldCheck, AlertTriangle } from 'lucide-react';
import { SCORING_WEIGHTS } from '@/lib/constants';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
      <PageHeader
        badge={<Badge variant="forest">Transparent Scoring & Limits</Badge>}
        title="Methodology & Evidence Model"
        subtitle="How BHOOMI-SHIELD combines multi-temporal Earth observation, parcel boundaries, and community attestations — and what remains strictly under human authority."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <Satellite className="h-5 w-5 text-forest-700 dark:text-forest-400" />
          <h2 className="mt-3 font-display text-base font-bold">Sentinel-2 NDVI</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Normalized Difference Vegetation Index tracks photosynthetic vigor at 10 m resolution across 12 months to reveal active cultivation and post-disaster drops. Affected by heavy clouds.
          </p>
        </Card>
        <Card className="p-5">
          <Waves className="h-5 w-5 text-sky-600" />
          <h2 className="mt-3 font-display text-base font-bold">Sentinel-1 SAR</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            C-band Synthetic Aperture Radar penetrates monsoon cloud cover. Low backscatter areas overlapping parcel polygons indicate potential surface water / inundation.
          </p>
        </Card>
        <Card className="p-5">
          <Flame className="h-5 w-5 text-orange-600" />
          <h2 className="mt-3 font-display text-base font-bold">NASA FIRMS VIIRS</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Near-real-time thermal anomalies (375 m) help corroborate agricultural or forest-edge fire events. Resolution limits mean small fires may fall outside pixel centers.
          </p>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Evidence Completeness Scoring Weights (Total = 100)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Configured transparently in <code>backend/app/services/scoring.py</code> and mirrored in the frontend mock engine.
        </p>
        <div className="mt-4 divide-y divide-soil-100 dark:divide-satellite-800">
          {SCORING_WEIGHTS.map((w) => (
            <div key={w.key} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">{w.label}</p>
                <p className="text-xs text-slate-500">{w.source}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden h-2 w-28 overflow-hidden rounded-full bg-soil-100 sm:block dark:bg-satellite-800">
                  <div className="h-full rounded-full bg-forest-700" style={{ width: `${(w.weight / 25) * 100}%` }} />
                </div>
                <Badge variant="wheat">{w.weight} pts</Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2 text-forest-800 dark:text-forest-400">
            <ShieldCheck className="h-5 w-5" />
            <h3 className="font-display text-sm font-bold">Cryptographic Integrity</h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Each claim event, upload, attestation, and officer remark is serialized as canonical JSON, hashed using SHA-256, and linked to the previous record hash. Any retrospective edit breaks verification on the public QR check page.
          </p>
        </Card>
        <Card className="border-amber-300 bg-amber-50/70 p-5 dark:border-amber-800 dark:bg-amber-950/25">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-5 w-5" />
            <h3 className="font-display text-sm font-bold">Known Limitations</h3>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
            <li>Cloud cover can block optical NDVI during peak monsoon weeks.</li>
            <li>Satellite pixels cannot confirm legal land ownership or tenancy rights.</li>
            <li>Demo mode uses synthetic parcels, NDVI series, and SAR/FIRMS layers.</li>
          </ul>
        </Card>
      </div>

      <DisclaimerBanner />
    </div>
  );
}
