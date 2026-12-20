import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

export function BrandLogo({ to = '/', dark = false, className }) {
  return (
    <Link to={to} className={cn('inline-flex items-center gap-2.5 group', className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-900 shadow-earth-sm ring-1 ring-wheat-200/40 transition-transform group-hover:scale-105">
        <svg viewBox="0 0 64 64" fill="none" className="h-6 w-6" aria-hidden="true">
          <path
            d="M32 8L52 17V32C52 44.5 43.4 53.8 32 57C20.6 53.8 12 44.5 12 32V17L32 8Z"
            fill="#0b1b2b"
            stroke="#f5e9c8"
            strokeWidth="3"
          />
          <path
            d="M20 35C25.5 27.5 32 27.5 37.5 22C39.5 27.5 42.5 31 44 35C38.5 40.5 27.5 42.5 20 35Z"
            fill="#22c55e"
          />
          <path d="M21 40.5C27.5 36.5 36.5 36.5 43 40.5" stroke="#f5e9c8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="44" cy="21" r="3.5" fill="#f5e9c8" />
        </svg>
      </div>
      <div className="leading-tight">
        <span
          className={cn(
            'block font-display text-sm font-bold tracking-wide sm:text-base',
            dark ? 'text-wheat-50' : 'text-forest-950 dark:text-wheat-50'
          )}
        >
          BHOOMI-SHIELD
        </span>
        <span
          className={cn(
            'hidden text-[10px] font-medium tracking-wide sm:block',
            dark ? 'text-wheat-200/80' : 'text-soil-600 dark:text-satellite-200'
          )}
        >
          Geospatial Claim Evidence
        </span>
      </div>
    </Link>
  );
}
