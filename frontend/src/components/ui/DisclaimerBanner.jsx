import { AlertTriangle, Database } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { USE_MOCK } from '@/api';
import { cn } from '@/lib/cn';

export function DisclaimerBanner({ compact = false, className }) {
  const { t } = useTranslation();

  if (compact) {
    return (
      <div
        role="note"
        aria-label="Decision-support disclaimer"
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 border-b border-amber-300/70 bg-wheat-100 px-4 py-1.5 text-xs text-soil-900 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-wheat-100',
          className
        )}
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <span className="font-medium">{t('disclaimer.short')}</span>
        </div>
        {USE_MOCK && (
          <span className="inline-flex items-center gap-1 rounded-full border border-soil-300 bg-white/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-soil-800 dark:border-satellite-700 dark:bg-satellite-900 dark:text-wheat-200">
            <Database className="h-2.5 w-2.5" aria-hidden="true" />
            {t('app.mockBadge')}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      role="note"
      aria-label="Decision-support disclaimer"
      className={cn(
        'flex items-start gap-3 rounded-xl border border-amber-300/80 bg-wheat-100/90 p-3.5 text-sm text-soil-900 dark:border-amber-700/60 dark:bg-amber-950/35 dark:text-wheat-100',
        className
      )}
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
      <p className="leading-relaxed">
        <strong className="font-semibold">Decision-Support Only:</strong> {t('disclaimer.full')}
      </p>
    </div>
  );
}
