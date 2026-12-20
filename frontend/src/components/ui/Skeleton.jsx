import { cn } from '@/lib/cn';

export function Skeleton({ className }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-soil-200/60 dark:bg-satellite-800/80',
        className
      )}
      aria-hidden="true"
    />
  );
}
