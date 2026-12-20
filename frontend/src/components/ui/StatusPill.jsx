import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { getStatusMeta } from '@/lib/scoreUtils';

export function StatusPill({ status, className }) {
  const { t } = useTranslation();
  const meta = getStatusMeta(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        meta.className,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} aria-hidden="true" />
      {t(meta.labelKey, { defaultValue: meta.fallback })}
    </span>
  );
}
