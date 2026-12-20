import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, Check, CheckCircle2, AlertTriangle, Users, FileText } from 'lucide-react';
import { api } from '@/api';
import { useToast } from '@/context/ToastContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import { ScoreGauge } from '@/components/ui/ScoreGauge';
import { HashBadge } from '@/components/ui/HashBadge';
import { Skeleton } from '@/components/ui/Skeleton';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';
import { formatArea, formatDate } from '@/lib/formatters';

export default function FarmerClaimDetailPage() {
  const { claimId } = useParams();
  const { toast } = useToast();
  const [claim, setClaim] = useState(null);
  const [evidence, setEvidence] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([api.getClaim(claimId), api.getEvidence(claimId)])
      .then(([c, e]) => {
        setClaim(c);
        setEvidence(e);
      })
      .finally(() => setLoading(false));
  }, [claimId]);

  if (loading) return <Skeleton className="h-80 w-full" />;
  if (!claim || !evidence) return <p className="text-sm text-red-600">Claim not found.</p>;

  const inviteUrl = `${window.location.origin}/witness?claimId=${claim.id}`;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      toast.info('Witness invite link copied');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge={<StatusPill status={claim.status} />}
        title={claim.id}
        subtitle={`${claim.farmer.village}, ${claim.farmer.district} • Survey ${claim.parcel.survey_number} • ${formatArea(claim.parcel.area_ha)}`}
        actions={
          <Link to="/farmer">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to My Claims
            </Button>
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center p-6 text-center">
          <ScoreGauge score={evidence.total_score} />
          <div className="mt-4">
            <HashBadge hash={claim.head_hash} />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Estimated potential impact: {claim.disaster_overlap_pct}% ({claim.parcel.estimated_affected_ha} ha)
          </p>
          <div className="mt-5 w-full rounded-xl border border-soil-200 bg-soil-50/70 p-3 text-left dark:border-satellite-700 dark:bg-satellite-800/50">
            <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              Invite another witness / official
            </p>
            <button
              type="button"
              onClick={copyLink}
              className="mt-1.5 flex w-full items-center justify-between gap-2 rounded-lg border border-soil-200 bg-white px-2.5 py-1.5 text-[11px] font-mono text-forest-800 hover:bg-forest-50 dark:border-satellite-700 dark:bg-satellite-900 dark:text-wheat-200"
            >
              <span className="truncate">{inviteUrl}</span>
              {copied ? <Check className="h-3.5 w-3.5 shrink-0" /> : <Copy className="h-3.5 w-3.5 shrink-0" />}
            </button>
          </div>
        </Card>

        <Card className="space-y-4 p-5 lg:col-span-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Evidence Checklist
          </h2>
          <div className="space-y-2.5">
            {evidence.available_evidence.map((ev) => (
              <div
                key={ev.id}
                className="flex items-start gap-3 rounded-xl border border-forest-200 bg-forest-50/70 p-3 text-sm dark:border-forest-800 dark:bg-forest-900/25"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700 dark:text-forest-400" />
                <div>
                  <p className="font-semibold text-forest-950 dark:text-forest-100">{ev.title}</p>
                  <p className="text-xs text-forest-900/80 dark:text-forest-200/80">{ev.detail}</p>
                </div>
              </div>
            ))}
            {evidence.missing_evidence.map((ms) => (
              <div
                key={ms.id}
                className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50/80 p-3 text-sm dark:border-amber-800 dark:bg-amber-950/30"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                <div>
                  <p className="font-semibold text-amber-950 dark:text-amber-100">
                    Missing: {ms.title}
                  </p>
                  <p className="text-xs text-amber-900/80 dark:text-amber-200/80">{ms.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 border-t border-soil-100 pt-4 sm:grid-cols-2 dark:border-satellite-800">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Users className="h-3.5 w-3.5" /> Attestations ({claim.attestations.length})
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs">
                {claim.attestations.length === 0 ? (
                  <li className="text-slate-500">None submitted yet.</li>
                ) : (
                  claim.attestations.map((a) => (
                    <li key={a.id} className="rounded-lg bg-soil-50 px-2.5 py-1.5 dark:bg-satellite-800">
                      <span className="font-semibold">{a.name}</span> ({a.role}) — {a.confidence}
                    </li>
                  ))
                )}
              </ul>
            </div>
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <FileText className="h-3.5 w-3.5" /> Documents ({claim.documents.length})
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs">
                {claim.documents.length === 0 ? (
                  <li className="text-slate-500">No surviving docs uploaded.</li>
                ) : (
                  claim.documents.map((d) => (
                    <li key={d.id} className="rounded-lg bg-soil-50 px-2.5 py-1.5 dark:bg-satellite-800">
                      <span className="font-semibold">{d.title}</span> — {d.condition} ({formatDate(d.uploaded_at)})
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </Card>
      </div>

      <DisclaimerBanner />
    </div>
  );
}
