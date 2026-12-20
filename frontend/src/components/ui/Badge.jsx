import { cn } from '@/lib/cn';

const STYLES = {
  neutral:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-satellite-800 dark:text-slate-200 dark:border-satellite-700',
  forest:
    'bg-forest-100 text-forest-900 border-forest-200 dark:bg-forest-900/40 dark:text-forest-200 dark:border-forest-700',
  amber:
    'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-900/35 dark:text-amber-200 dark:border-amber-700',
  red:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-900/35 dark:text-red-200 dark:border-red-700',
  wheat:
    'bg-wheat-200 text-soil-900 border-wheat-400 dark:bg-amber-900/30 dark:text-wheat-200 dark:border-amber-700',
  satellite:
    'bg-satellite-100 text-satellite-900 border-satellite-200 dark:bg-satellite-800 dark:text-satellite-100 dark:border-satellite-600',
  soil:
    'bg-soil-100 text-soil-900 border-soil-200 dark:bg-soil-900/45 dark:text-soil-100 dark:border-soil-700',
};

export function Badge({ children, variant = 'neutral', className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        STYLES[variant] || STYLES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}
