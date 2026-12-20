import { motion } from 'framer-motion';
import { getScorePalette } from '@/lib/scoreUtils';
import { cn } from '@/lib/cn';

export function ScoreGauge({ score = 0, size = 136, strokeWidth = 12, label = 'Evidence Completeness', className }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const palette = getScorePalette(clamped);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={cn('inline-flex flex-col items-center', className)}
      role="img"
      aria-label={`${label}: ${clamped} out of 100, ${palette.label} confidence`}
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-soil-200/70 dark:text-satellite-800"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={palette.hex}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-bold leading-none text-slate-900 dark:text-white">
            {clamped}
          </span>
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            / 100
          </span>
        </div>
      </div>
      <span
        className={cn(
          'mt-2 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
          palette.bg,
          palette.border,
          palette.text
        )}
      >
        {palette.label} confidence
      </span>
    </div>
  );
}
