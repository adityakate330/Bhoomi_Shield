import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useAuth } from '@/context/AuthContext';

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen bg-soil-50 dark:bg-satellite-950">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <DisclaimerBanner compact />
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-soil-200/70 bg-white/90 px-4 backdrop-blur-md dark:border-satellite-800 dark:bg-satellite-950/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-soil-200 bg-white text-slate-700 lg:hidden dark:border-satellite-700 dark:bg-satellite-900 dark:text-slate-200"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-xs font-medium text-soil-700 dark:text-satellite-200 sm:text-sm">
              {user ? `${user.district}, ${user.state}` : 'BHOOMI-SHIELD Workspace'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
