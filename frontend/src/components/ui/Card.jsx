import { cn } from '@/lib/cn';

export function Card({ className, children, glass = false, darkPanel = false, ...props }) {
  return (
    <div
      className={cn(
        'rounded-2xl transition-shadow',
        darkPanel
          ? 'bg-satellite-900 text-slate-100 border border-satellite-700/80 shadow-earth-md'
          : glass
            ? 'glass-panel'
            : 'earth-card',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }) {
  return (
    <div className={cn('px-5 py-4 border-b border-soil-100 dark:border-satellite-800', className)}>
      {children}
    </div>
  );
}

export function CardContent({ className, children }) {
  return <div className={cn('p-5', className)}>{children}</div>;
}
