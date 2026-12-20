import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Landmark,
  User,
  MapPin,
  Clock,
  Link2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { HashBadge } from '@/components/ui/HashBadge';
import { formatDateTime } from '@/lib/formatters';

export function AttestationCard({ attestation }) {
  const isOfficial = attestation.role === 'official';
  const hasFlags = (attestation.flags || []).length > 0 || Boolean(attestation.conflict_note);

  return (
    <div
      className={`rounded-2xl border p-4 ${
        hasFlags
          ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/25'
          : isOfficial
            ? 'border-forest-300 bg-forest-50/60 dark:border-forest-800 dark:bg-forest-950/25'
            : 'border-soil-200 bg-white dark:border-satellite-700 dark:bg-satellite-900'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isOfficial
                ? 'bg-forest-900 text-wheat-100'
                : 'bg-soil-100 text-soil-800 dark:bg-satellite-800 dark:text-wheat-200'
            }`}
          >
            {isOfficial ? <Landmark className="h-4 w-4" /> : <User className="h-4 w-4" />}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">{attestation.name}</p>
            <p className="text-xs text-slate-500">{attestation.relationship}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant={isOfficial ? 'forest' : 'soil'}>
            {isOfficial ? 'Village Official (higher weight)' : 'Neighbour Witness'}
          </Badge>
          <Badge variant="neutral">{attestation.confidence} confidence</Badge>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
        {attestation.observation}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
        <span>Crop: <strong>{attestation.crop_observed}</strong></span>
        <span>Range: {attestation.date_range}</span>
        {attestation.geotag && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" /> {attestation.geotag.lat}, {attestation.geotag.lng}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" /> {formatDateTime(attestation.timestamp)}
        </span>
      </div>

      {hasFlags && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-100/80 px-3 py-2 text-xs text-amber-950 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-100">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <div>
            {attestation.conflict_note && <p>{attestation.conflict_note}</p>}
            {attestation.flags?.includes('same_device_fingerprint') && (
              <p>Flagged: submission shares a device fingerprint with another entry.</p>
            )}
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-soil-100 pt-2.5 dark:border-satellite-800">
        <span className="text-[11px] font-medium text-slate-500">Receipt SHA-256</span>
        <HashBadge hash={attestation.record_hash} />
      </div>
    </div>
  );
}

export function TimelineAudit({ chain = [] }) {
  if (!chain.length) {
    return <p className="text-sm text-slate-500">No audit records yet.</p>;
  }
  return (
    <ol className="relative space-y-4 border-l-2 border-forest-200 pl-5 dark:border-satellite-700">
      {chain.map((entry, idx) => (
        <li key={entry.id} className="relative">
          <span
            className="absolute -left-[27px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-forest-700 ring-4 ring-white dark:bg-forest-500 dark:ring-satellite-900"
            aria-hidden="true"
          >
            <ShieldCheck className="h-2.5 w-2.5 text-white" />
          </span>
          <div className="rounded-xl border border-soil-200 bg-white p-3.5 dark:border-satellite-700 dark:bg-satellite-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase text-forest-800 dark:text-forest-400">
                  #{idx + 1} {entry.event_type.replace(/_/g, ' ')}
                </span>
                <Badge variant="neutral">{entry.actor_role}</Badge>
              </div>
              <span className="text-[11px] text-slate-500">{formatDateTime(entry.timestamp)}</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-800 dark:text-slate-100">{entry.summary}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                <Link2 className="h-3 w-3" /> prev: {entry.prev_hash === 'GENESIS' ? 'GENESIS' : entry.prev_hash.slice(0, 8)}
              </span>
              <HashBadge hash={entry.record_hash} head={8} tail={6} />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function EvidenceChecklist({ available = [], missing = [] }) {
  return (
    <div className="space-y-3">
      {available.map((item) => (
        <div
          key={item.id}
          className="flex items-start gap-3 rounded-xl border border-forest-200 bg-forest-50/70 p-3 dark:border-forest-800 dark:bg-forest-950/30"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700 dark:text-forest-400" />
          <div className="text-sm">
            <p className="font-semibold text-forest-950 dark:text-forest-100">{item.title}</p>
            <p className="text-xs text-forest-900/80 dark:text-forest-200/80">{item.detail}</p>
          </div>
        </div>
      ))}
      {missing.map((item) => (
        <div
          key={item.id}
          className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50/80 p-3 dark:border-amber-800 dark:bg-amber-950/30"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
          <div className="text-sm">
            <p className="font-semibold text-amber-950 dark:text-amber-100">Missing: {item.title}</p>
            <p className="text-xs text-amber-900/80 dark:text-amber-200/80">{item.detail}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
