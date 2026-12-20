import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, X, LogOut, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { ROLE_META } from '@/lib/constants';
import { cn } from '@/lib/cn';

export function Navbar() {
  const { t } = useTranslation();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const links = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/verify', label: t('nav.verify') },
    { to: '/methodology', label: t('nav.methodology') },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-soil-200/70 bg-white/85 backdrop-blur-md dark:border-satellite-800 dark:bg-satellite-950/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLogo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  'rounded-xl px-3.5 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-forest-100 text-forest-900 dark:bg-forest-900/40 dark:text-forest-200'
                    : 'text-slate-600 hover:bg-soil-100/70 hover:text-forest-900 dark:text-slate-300 dark:hover:bg-satellite-800'
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <LanguageSwitcher />
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              <Link
                to={ROLE_META[user.role]?.homePath || '/farmer'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-forest-200 bg-forest-50 px-3 py-2 text-xs font-semibold text-forest-900 hover:bg-forest-100 dark:border-forest-800 dark:bg-forest-900/40 dark:text-forest-200"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t(`roles.${user.role}`)}
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout} aria-label={t('nav.logout')}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </Button>
            </>
          ) : (
            <Link to="/login">
              <Button variant="primary" size="sm">
                {t('nav.login')}
              </Button>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-soil-200 bg-white text-slate-700 dark:border-satellite-700 dark:bg-satellite-900 dark:text-slate-100"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-soil-200 bg-white px-4 pb-5 pt-3 dark:border-satellite-800 dark:bg-satellite-950 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'rounded-xl px-4 py-2.5 text-sm font-medium',
                    isActive
                      ? 'bg-forest-100 text-forest-900 dark:bg-forest-900/40 dark:text-forest-200'
                      : 'text-slate-700 hover:bg-soil-100 dark:text-slate-200 dark:hover:bg-satellite-800'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-soil-100 pt-4 dark:border-satellite-800">
            <LanguageSwitcher />
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <Link
                  to={ROLE_META[user.role]?.homePath || '/farmer'}
                  onClick={() => setMobileOpen(false)}
                >
                  <Button variant="primary" size="sm">
                    {t(`roles.${user.role}`)}
                  </Button>
                </Link>
                <Button variant="secondary" size="sm" onClick={handleLogout}>
                  {t('nav.logout')}
                </Button>
              </div>
            ) : (
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" size="sm">
                  {t('nav.login')}
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
