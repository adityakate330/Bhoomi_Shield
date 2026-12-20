import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  AlertTriangle,
  FileText,
  Send,
  MessageSquarePlus,
  HelpCircle,
  CheckCircle2,
  QrCode,
} from 'lucide-react';
import { api, USE_MOCK } from '@/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { StatusPill } from '@/components/ui/StatusPill';
import { ScoreGauge } from '@/components/ui/ScoreGauge';
import { HashBadge } from '@/components/ui/HashBadge';
import { Skeleton } from '@/components/ui/Skeleton';
import { ConfirmModal } from '@/components/ui/Modal';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';
import { ClaimDetailMap } from '@/components/map/ClaimDetailMap';
import { NDVIChart } from '@/components/charts/NDVIChart';
import { AttestationCard, TimelineAudit, EvidenceChecklist } from '@/components/evidence/EvidencePanels';
import { formatArea, formatDate, formatDateTime } from '@/lib/formatters';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'satellite', label: 'Satellite Evidence' },
  { id: 'attestations', label: 'Attestations' },
  { id: 'documents', label: 'Documents' },
  { id: 'missing', label: 'Missing & Uncertain' },
  { id: 'audit', label: 'Audit Trail' },
  { id: 'packet', label: 'Claim Packet' },
];

export default function ClaimReviewPage() {
  const { claimId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const [claim, setClaim] = useState(null);
  const [evidence, setEvidence] = useState(null);
  const [firmsPoints, setFirmsPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [remark, setRemark] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmForward, setConfirmForward] = useState(false);

  const loadData = useCallback(async () => {
    const [c, e, geo] = await Promise.all([
      api.getClaim(claimId),
      api.getEvidence(claimId),
      api.getParcelsGeoJson(),
    ]);
    setClaim(c);
    setEvidence(e);
    setFirmsPoints(geo?.firms_fire || []);
  }, [claimId]);

  useEffect(() => {
    setLoading(true);
    loadData().finally(() => setLoading(false));
  }, [loadData]);

  const handleStatusChange = async (newStatus, successMsg) => {
    setActionBusy(true);
    try {
      await api.updateClaim(claimId, {
        status: newStatus,
        actor_name: user?.name || 'Ananya Verma, IAS',
        actor_role: 'officer',
      });
      await loadData();
      toast.success(successMsg);
    } catch (err) {
      toast.error('Action failed', err.message);
    } finally {
      setActionBusy(false);
      setConfirmForward(false);
    }
  };

  const handleAddRemark = async (e) => {
    e.preventDefault();
    if (!remark.trim()) return;
    setActionBusy(true);
    try {
      await api.updateClaim(claimId, {
        remark: remark.trim(),
        actor_name: user?.name || 'Ananya Verma, IAS',
        actor_role: 'officer',
      });
      setRemark('');
      await loadData();
      toast.success('Review remark logged to SHA-256 audit chain');
    } catch (err) {
      toast.error('Failed to log remark', err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleDownloadPacket = async () => {
    try {
      const blob = await api.downloadPacketPdf(claimId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = USE_MOCK ? `${claimId}-packet-preview.txt` : `${claimId}-packet.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(
        USE_MOCK ? 'Mock dossier preview downloaded' : 'QR-verifiable PDF packet downloaded',
        USE_MOCK ? 'Connect FastAPI backend (VITE_USE_MOCK=false) for ReportLab PDF.' : undefined
      );
    } catch (err) {
      toast.error('Download failed', err.message);
    }
  };

  if (loading) return <Skeleton className="h-[520px] w-full" />;
  if (!claim || !evidence) return <p className="text-sm text-red-600">Claim not found.</p>;

  const shortHash = claim.head_hash.slice(0, 8);
  const verifyLink = `/verify/${claim.id}?h=${shortHash}`;

  return (
    <div className="space-y-5">
      <PageHeader
        badge={<StatusPill status={claim.status} />}
        title={`${claim.id} — ${claim.farmer.name}`}
        subtitle={`${claim.farmer.village}, ${claim.farmer.district}, ${claim.farmer.state} • Survey ${claim.parcel.survey_number} • ${claim.disaster_type.toUpperCase()} on ${formatDate(claim.disaster_date)}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/officer">
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-4 w-4" /> Dashboard
              </Button>
            </Link>
            <Button variant="satellite" size="sm" onClick={handleDownloadPacket}>
              <Download className="h-4 w-4" /> Download Claim Packet
            </Button>
          </div>
        }
      />

      {/* Officer decision-support action strip (NO approve/reject buttons) */}
      <Card className="flex flex-wrap items-center justify-between gap-3 bg-soil-50/80 p-3.5 dark:bg-satellite-900">
        <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
          <HashBadge hash={claim.head_hash} />
          <span className="hidden sm:inline text-slate-500">
            Decision-support actions only (no approval/eligibility determination).
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="amber"
            size="sm"
            disabled={actionBusy}
            onClick={() => handleStatusChange('needs_evidence', 'Marked: More evidence requested')}
          >
            <HelpCircle className="h-3.5 w-3.5" /> Request More Evidence
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={actionBusy}
            onClick={() => handleStatusChange('under_review', 'Marked as under review')}
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Mark Reviewed
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={actionBusy}
            onClick={() => setConfirmForward(true)}
          >
            <Send className="h-3.5 w-3.5" /> Forward for Official Decision
          </Button>
        </div>
      </Card>

      {/* Split Hero Layout: Left = Interactive Map, Right = Tabbed Evidence Intelligence */}
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="xl:col-span-5 min-h-[460px]">
          <ClaimDetailMap claim={claim} firmsPoints={firmsPoints} />
        </div>

        <div className="xl:col-span-7 flex flex-col gap-4">
          {/* Tabs */}
          <div
            className="flex gap-1.5 overflow-x-auto rounded-2xl border border-soil-200 bg-white p-1.5 dark:border-satellite-800 dark:bg-satellite-900"
            role="tablist"
            aria-label="Claim evidence sections"
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-forest-900 text-wheat-50 dark:bg-forest-600'
                    : 'text-slate-600 hover:bg-soil-100 dark:text-slate-300 dark:hover:bg-satellite-800'
                }`}
              >
                {tab.label}
                {tab.id === 'missing' && (evidence.missing_evidence.length + evidence.uncertainties.length + evidence.inconsistencies.length) > 0 && (
                  <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                    {evidence.missing_evidence.length + evidence.uncertainties.length + evidence.inconsistencies.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tab Panel Content */}
          <Card className="flex-1 p-5">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <ScoreGauge score={evidence.total_score} size={142} />
                  <div className="flex-1 space-y-2.5">
                    {evidence.sub_scores.map((s) => (
                      <div key={s.key}>
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{s.label}</span>
                          <span className="font-mono">
                            {s.score}/{s.max_score}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-soil-100 dark:bg-satellite-800">
                          <div
                            className="h-full rounded-full bg-forest-700 transition-all dark:bg-forest-500"
                            style={{ width: `${(s.score / s.max_score) * 100}%` }}
                          />
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {s.reasoning}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Parcel & Farmer summary */}
                <dl className="grid gap-3 rounded-xl border border-soil-200 bg-soil-50/70 p-4 text-xs sm:grid-cols-3 dark:border-satellite-700 dark:bg-satellite-800/40">
                  <div>
                    <dt className="text-slate-500">Tenure Type</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">{claim.farmer.tenure_type}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Parcel Area</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">{formatArea(claim.parcel.area_ha)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Est. Potential Affected</dt>
                    <dd className="font-semibold text-amber-800 dark:text-amber-300">
                      {claim.parcel.estimated_affected_ha} ha ({claim.disaster_overlap_pct}%)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Declared Crop(s)</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">{claim.declared_crops.join(', ')}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Season</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">{claim.season}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Boundary Source</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white">{claim.parcel.source}</dd>
                  </div>
                </dl>

                {/* Officer remarks log */}
                <div>
                  <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                    <MessageSquarePlus className="h-4 w-4 text-forest-700" />
                    Officer Review Remarks
                  </h3>
                  <form onSubmit={handleAddRemark} className="mt-2 flex gap-2">
                    <input
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                      placeholder="Add an observation or field-verification note..."
                      className="flex-1 rounded-xl border border-soil-300 bg-white px-3 py-2 text-sm dark:border-satellite-700 dark:bg-satellite-950"
                    />
                    <Button type="submit" variant="primary" size="sm" disabled={actionBusy || !remark.trim()}>
                      Log Remark
                    </Button>
                  </form>
                  {claim.officer_remarks.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {claim.officer_remarks.map((r) => (
                        <li
                          key={r.id}
                          className="rounded-xl border border-soil-200 bg-white px-3 py-2 text-xs dark:border-satellite-700 dark:bg-satellite-800"
                        >
                          <p className="text-slate-800 dark:text-slate-100">{r.text}</p>
                          <p className="mt-1 text-[10px] text-slate-500">
                            {r.author} • {formatDateTime(r.timestamp)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'satellite' && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Sentinel-2 NDVI Time-Series (Pre / Post Disaster)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Marked disaster event date: {formatDate(claim.disaster_date)}
                  </p>
                </div>
                <NDVIChart series={claim.ndvi_series} disasterDate={claim.disaster_date} />
                <div className="grid gap-3 pt-2 sm:grid-cols-3">
                  {claim.satellite_sources.map((src) => (
                    <div
                      key={src.provider}
                      className="rounded-xl border border-soil-200 bg-soil-50/70 p-3 text-xs dark:border-satellite-700 dark:bg-satellite-800/50"
                    >
                      <p className="font-semibold text-slate-900 dark:text-white">{src.provider}</p>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-300">{src.metric}</p>
                      <p className="mt-1 font-mono text-[10px] text-slate-500">
                        Acq: {src.acquisition_date}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'attestations' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold">
                    Multi-Party Attestations ({claim.attestations.length})
                  </h3>
                  <Link to={`/witness?claimId=${claim.id}`}>
                    <Button variant="secondary" size="sm">+ Add Attestation</Button>
                  </Link>
                </div>
                {claim.attestations.length === 0 ? (
                  <p className="text-sm text-slate-500">No witness or village official attestations submitted yet.</p>
                ) : (
                  claim.attestations.map((att) => <AttestationCard key={att.id} attestation={att} />)
                )}
              </div>
            )}

            {activeTab === 'documents' && (
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold">
                  Surviving Documents ({claim.documents.length})
                </h3>
                {claim.documents.length === 0 ? (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
                    No surviving physical documents were attached. Satellite imagery and attestations serve as primary supporting evidence.
                  </div>
                ) : (
                  claim.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-soil-200 bg-soil-50/70 p-3.5 text-sm dark:border-satellite-700 dark:bg-satellite-800/50"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-forest-700 dark:text-forest-400" />
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{doc.title}</p>
                          <p className="text-xs text-slate-500">
                            {doc.condition} • {doc.file_size_kb} KB • {formatDate(doc.uploaded_at)}
                          </p>
                        </div>
                      </div>
                      <HashBadge hash={doc.sha256} head={6} tail={4} />
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'missing' && (
              <div className="space-y-5">
                {evidence.inconsistencies.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-display text-sm font-bold text-red-700 dark:text-red-400">
                      Flagged Inconsistencies ({evidence.inconsistencies.length})
                    </h3>
                    {evidence.inconsistencies.map((inc) => (
                      <div
                        key={inc.id}
                        className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-950 dark:border-red-800 dark:bg-red-950/35 dark:text-red-100"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-semibold">{inc.title}</p>
                          <p className="text-xs opacity-90">{inc.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="font-display text-sm font-bold text-amber-800 dark:text-amber-300">
                    Uncertainty Disclosure ({evidence.uncertainties.length})
                  </h3>
                  {evidence.uncertainties.length === 0 ? (
                    <p className="text-xs text-slate-500">No major satellite or boundary uncertainties flagged.</p>
                  ) : (
                    evidence.uncertainties.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <p className="font-semibold">{u.title}</p>
                          <p className="text-xs opacity-90">{u.detail}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div>
                  <h3 className="mb-2 font-display text-sm font-bold text-slate-900 dark:text-white">
                    Complete Evidence Checklist
                  </h3>
                  <EvidenceChecklist
                    available={evidence.available_evidence}
                    missing={evidence.missing_evidence}
                  />
                </div>
              </div>
            )}

            {activeTab === 'audit' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold">
                    Timestamped SHA-256 Hash Chain ({claim.audit_chain.length} events)
                  </h3>
                  <Badge variant="forest">Tamper-Evident</Badge>
                </div>
                <TimelineAudit chain={claim.audit_chain} />
              </div>
            )}

            {activeTab === 'packet' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-satellite-200 bg-satellite-50 p-5 dark:border-satellite-700 dark:bg-satellite-800/50">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <Badge variant="forest">QR-Verifiable Claim Dossier</Badge>
                      <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                        {claim.id} Packet
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        Includes cover summary, disclaimer, NDVI chart, SAR/FIRMS snapshot, attestations,
                        completeness breakdown, missing info, uncertainty disclosures, source citations, and audit chain.
                      </p>
                    </div>
                    <QrCode className="h-12 w-12 text-satellite-900 dark:text-wheat-200" />
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <Button variant="primary" onClick={handleDownloadPacket}>
                      <Download className="h-4 w-4" /> Download Claim Packet
                    </Button>
                    <Link to={verifyLink}>
                      <Button variant="secondary">Open Public QR Verify Page</Button>
                    </Link>
                  </div>
                </div>
                <DisclaimerBanner />
              </div>
            )}
          </Card>
        </div>
      </div>

      <ConfirmModal
        open={confirmForward}
        title="Forward dossier for official decision?"
        description="This marks the evidence packet as forwarded to the designated government authority. It does NOT approve compensation or establish legal ownership."
        confirmLabel="Forward for Official Decision"
        onConfirm={() =>
          handleStatusChange('forwarded_for_decision', 'Dossier forwarded for official decision')
        }
        onClose={() => setConfirmForward(false)}
      />
    </div>
  );
}
