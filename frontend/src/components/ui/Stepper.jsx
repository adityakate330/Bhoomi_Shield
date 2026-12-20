import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Stepper({ steps, currentStep, onStepClick, className }) {
  return (
    <nav aria-label="Registration progress" className={cn('w-full', className)}>
      <ol className="flex items-center justify-between gap-1 overflow-x-auto pb-2 sm:gap-2">
        {steps.map((step, idx) => {
          const completed = idx < currentStep;
          const active = idx === currentStep;
          const clickable = onStepClick && idx <= currentStep;
          return (
            <li key={step.id || idx} className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onStepClick(idx)}
                aria-current={active ? 'step' : undefined}
                className={cn(
                  'group flex flex-col items-center gap-1.5 text-center transition-opacity sm:flex-row sm:text-left',
                  clickable ? 'cursor-pointer' : 'cursor-default'
                )}
              >
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-all',
                    completed
                      ? 'border-forest-700 bg-forest-700 text-white dark:border-forest-500 dark:bg-forest-600'
                      : active
                        ? 'border-forest-900 bg-wheat-200 text-forest-950 ring-4 ring-forest-500/20 dark:border-forest-400 dark:bg-forest-900 dark:text-wheat-100'
                        : 'border-soil-300 bg-white text-slate-400 dark:border-satellite-700 dark:bg-satellite-900 dark:text-slate-500'
                  )}
                >
                  {completed ? <Check className="h-4 w-4" aria-hidden="true" /> : idx + 1}
                </span>
                <span
                  className={cn(
                    'hidden text-xs font-medium leading-tight lg:block',
                    active
                      ? 'font-semibold text-forest-950 dark:text-wheat-50'
                      : completed
                        ? 'text-forest-800 dark:text-forest-300'
                        : 'text-slate-500 dark:text-slate-400'
                  )}
                >
                  {step.label}
                </span>
              </button>
              {idx < steps.length - 1 && (
                <div
                  className={cn(
                    'hidden h-0.5 flex-1 rounded-full sm:block',
                    completed ? 'bg-forest-600 dark:bg-forest-500' : 'bg-soil-200 dark:bg-satellite-800'
                  )}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-1 text-center text-xs font-medium text-forest-900 dark:text-wheat-200 lg:hidden">
        Step {currentStep + 1} of {steps.length}: <strong>{steps[currentStep]?.label}</strong>
      </p>
    </nav>
  );
}
