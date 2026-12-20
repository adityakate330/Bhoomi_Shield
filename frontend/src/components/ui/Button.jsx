import { forwardRef } from 'react';
import { cn } from '@/lib/cn';

const VARIANTS = {
  primary:
    'bg-forest-900 text-wheat-50 hover:bg-forest-800 active:bg-forest-950 shadow-earth-sm border border-forest-900 dark:bg-forest-600 dark:hover:bg-forest-500 dark:border-forest-500',
  secondary:
    'bg-white text-forest-900 border border-soil-300 hover:bg-soil-50 dark:bg-satellite-800 dark:text-slate-100 dark:border-satellite-600 dark:hover:bg-satellite-700',
  satellite:
    'bg-satellite-900 text-wheat-100 hover:bg-satellite-800 border border-satellite-700 dark:bg-satellite-700 dark:hover:bg-satellite-600',
  wheat:
    'bg-wheat-200 text-soil-900 hover:bg-wheat-300 border border-wheat-400',
  ghost:
    'bg-transparent text-slate-700 hover:bg-soil-100/70 dark:text-slate-200 dark:hover:bg-satellite-800',
  danger:
    'bg-red-600 text-white hover:bg-red-700 border border-red-700',
  amber:
    'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 dark:bg-amber-900/35 dark:text-amber-200 dark:border-amber-700',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5 min-h-[34px]',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2 min-h-[42px]',
  lg: 'px-6 py-3 text-base rounded-xl gap-2.5 min-h-[48px]',
  icon: 'p-2.5 rounded-xl min-h-[40px] min-w-[40px]',
};

export const Button = forwardRef(function Button(
  { className, variant = 'primary', size = 'md', type = 'button', disabled = false, children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:focus-visible:ring-offset-satellite-950',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});
