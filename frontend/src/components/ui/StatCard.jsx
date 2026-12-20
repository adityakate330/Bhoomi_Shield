import { cn } from '@/lib/cn';

const ACCENTS = {
  forest: 'bg-forest-100 text-forest-800 dark:bg-forest-900/45 dark:text-forest-300',
  satellite: 'bg-satellite-100 text-satellite-800 dark:bg-satellite-800 dark:text-satellite-200',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-900/35 dark:text-amber-300',
  red: 'bg-red-100 text-red-800 dark:bg-red-900/35 dark:text-red-300',
  soil: 'bg-soil-100 text-soil-800 dark:bg-soil-900/45 dark:text-soil-200',
  wheat: 'bg-wheat-200 text-soil-900 dark:bg-amber-900/30 dark:text-wheat-200',
};

export function StatCard({ label, value, helper, icon: Icon, accent = 'forest', className }) {
  return (
    <div
      className={cn(
        'earth-card flex flex-col justify-between p-4 transition-shadow hover:shadow-earth-md',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</p>
        {Icon && (
          <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', ACCENTS[accent])}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="mt-2.5">
        <p className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {value}
        </p>
        {helper && (
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{helper}</p>
        )}
      </div>
    </div>
  );
}
