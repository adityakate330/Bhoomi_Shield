import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  QrCode,
  BookOpen,
  UserCheck,
  LogOut,
  Repeat2,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { ROLES, ROLE_META } from '@/lib/constants';
import { cn } from '@/lib/cn';

export function Sidebar({ open, onClose }) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const role = user?.role || ROLES.FARMER;

  const navItems = [
    ...(role === ROLES.FARMER
      ? [
          { to: '/farmer', label: t('nav.farmerPortal'), icon: FolderKanban, end: true },
          { to: '/farmer/new-claim', label: t('nav.newClaim'), icon: FilePlus2 },
        ]
      : []),
    ...(role === ROLES.WITNESS || role === ROLES.OFFICIAL
      ? [{ to: '/witness', label: t('nav.witnessPortal'), icon: UserCheck, end: true }]
      : []),
    ...(role === ROLES.OFFICER
      ? [{ to: '/officer', label: t('nav.officerDashboard'), icon: LayoutDashboard, end: true }]
      : []),
    // Quick cross-role links so evaluators can inspect every workflow smoothly
    { to: '/verify', label: t('nav.verify'), icon: QrCode, section: 'Public Tools' },
    { to: '/methodology', label: t('nav.methodology'), icon: BookOpen, section: 'Public Tools' },
  ];

  const primaryItems = navItems.filter((i) => !i.section);
  const publicItems = navItems.filter((i) => i.section);

  const handleLogout = () => {
    logout();
    navigate('/');
    onClose?.();
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-satellite-950/55 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-satellite-900 text-slate-100 border-r border-satellite-800 transition-transform duration-200 lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Sidebar navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-satellite-800 px-4">
          <BrandLogo dark />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-satellite-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          {user && (
            <div className="mb-5 rounded-xl border border-satellite-700/80 bg-satellite-800/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-wheat-50">{user.name}</p>
              </div>
              <p className="mt-0.5 text-xs text-satellite-200">{user.designation}</p>
              <span
                className={cn(
                  'mt-2 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                  ROLE_META[role]?.badgeClass
                )}
              >
                {t(`roles.${role}`)}
              </span>
            </div>
          )}

          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-satellite-300/70">
            Workspace
          </p>
          <nav className="space-y-1">
            {primaryItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-forest-800 text-wheat-50 shadow-sm'
                        : 'text-slate-300 hover:bg-satellite-800 hover:text-white'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-satellite-300/70">
            Public Verification
          </p>
          <nav className="space-y-1">
            {publicItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-forest-800 text-wheat-50'
                        : 'text-slate-300 hover:bg-satellite-800 hover:text-white'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1.5 border-t border-satellite-800 p-3">
          <NavLink
            to="/login"
            onClick={onClose}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-wheat-200 hover:bg-satellite-800"
          >
            <Repeat2 className="h-4 w-4" aria-hidden="true" />
            <span>{t('nav.switchRole')}</span>
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 hover:bg-red-950/60 hover:text-red-200"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
