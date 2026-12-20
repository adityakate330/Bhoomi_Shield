import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, ArrowRight, Search, Waves, Flame, Users, FileText } from 'lucide-react';
import { api } from '@/api';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import { HashBadge } from '@/components/ui/HashBadge';
import { Skeleton } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';
import { formatDate, formatArea } from '@/lib/formatters';
import { getScorePalette } from '@/lib/scoreUtils';

const TIMELINE_ORDER = ['draft', 'submitted', 'under_review', 'forwarded_for_decision'];

export default function FarmerPortalPage() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .listClaims({ search, page_size: 12 })
      .then((res) => setClaims(res.items || []))
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<Badge variant="forest">Farmer Portal</Badge>}
        title="My Disaster Claims"
        subtitle="Track evidence completeness, satellite corroboration, and community attestations for your claim dossiers."
        actions={
          <Link to="/farmer/new-claim">
            <Button variant="primary">
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              Register New Claim
            </Button>
          </Link>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by claim ID, village, or survey number..."
          aria-label="Search my claims"
          className="w-full rounded-xl border border-soil-200 bg-white py-2.5 pl-10 pr-4 text-sm dark:border-satellite-700 dark:bg-satellite-900"
        />
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <EmptyState
          title="No matching claims found"
          description="Try clearing your search or register a new disaster claim draft."
          action={
            <Link to="/farmer/new-claim">
              <Button variant="primary">Register New Claim</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {claims.map((claim) => {
            const pal = getScorePalette(claim.evidence_completeness_score);
            const activeIdx =
              claim.status === 'needs_evidence'
                ? 2
                : Math.max(0, TIMELINE_ORDER.indexOf(claim.status));
            return (
              <Card key={claim.id} className="flex flex-col justify-between p-5 hover:shadow-earth-md">
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-semibold text-forest-800 dark:text-forest-400">
                        {claim.id}
                      </p>
                      <h2 className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-white">
                        {claim.farmer.village}, {claim.farmer.district}
                      </h2>
                    </div>
                    <StatusPill status={claim.status} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1 capitalize font-medium">
                      {claim.disaster_type === 'flood' ? (
                        <Waves className="h-3.5 w-3.5 text-sky-600" />
                      ) : (
                        <Flame className="h-3.5 w-3.5 text-orange-600" />
                      )}
                      {claim.disaster_type} • {formatDate(claim.disaster_date)}
                    </span>
                    <span>{formatArea(claim.parcel.area_ha)}</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {claim.attestations.length}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" /> {claim.documents.length}
                    </span>
                  </div>

                  {/* Mini status timeline */}
                  <div className="mt-4 flex items-center gap-1.5" aria-label="Claim timeline">
                    {TIMELINE_ORDER.map((step, idx) => (
                      <div key={step} className="flex flex-1 flex-col gap-1">
                        <div
                          className={`h-1.5 rounded-full ${
                            idx <= activeIdx
                              ? claim.status === 'needs_evidence' && idx === 2
                                ? 'bg-amber-500'
                                : 'bg-forest-600 dark:bg-forest-500'
                              : 'bg-soil-200 dark:bg-satellite-800'
                          }`}
                        />
                        <span className="hidden text-[9px] capitalize text-slate-500 sm:block">
                          {step.replace(/_/g, ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-soil-100 pt-3 dark:border-satellite-800">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${pal.bg} ${pal.border} ${pal.text}`}
                    >
                      {claim.evidence_completeness_score}/100
                    </span>
                    <HashBadge hash={claim.head_hash} head={6} tail={4} />
                  </div>
                  <Link to={`/farmer/claims/${claim.id}`}>
                    <Button variant="ghost" size="sm">
                      View Detail
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <DisclaimerBanner />
    </div>
  );
}
