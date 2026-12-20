import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { cn } from '@/lib/cn';

const LANGS = [
  { code: 'en', label: 'EN', full: 'English' },
  { code: 'hi', label: 'हिं', full: 'हिन्दी' },
  { code: 'mr', label: 'मरा', full: 'मराठी' },
];

export function LanguageSwitcher({ className }) {
  const { i18n } = useTranslation();
  const current = i18n.language?.slice(0, 2) || 'en';

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-xl border border-soil-200 bg-white p-0.5 dark:border-satellite-700 dark:bg-satellite-900',
        className
      )}
      role="group"
      aria-label="Language selector"
    >
      <span className="hidden pl-2 pr-1 text-slate-400 sm:inline-flex" aria-hidden="true">
        <Globe className="h-3.5 w-3.5" />
      </span>
      {LANGS.map((lang) => {
        const active = current === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => i18n.changeLanguage(lang.code)}
            aria-label={`Switch language to ${lang.full}`}
            aria-pressed={active}
            className={cn(
              'min-h-[30px] rounded-lg px-2 py-1 text-xs font-semibold transition-colors',
              active
                ? 'bg-forest-900 text-wheat-50 dark:bg-forest-600'
                : 'text-slate-600 hover:bg-soil-100 dark:text-slate-300 dark:hover:bg-satellite-800'
            )}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
}
