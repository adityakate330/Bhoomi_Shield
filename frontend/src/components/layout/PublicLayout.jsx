import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { DisclaimerBanner } from '@/components/ui/DisclaimerBanner';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-soil-50 dark:bg-satellite-950">
      <DisclaimerBanner compact />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-soil-200/80 bg-white px-4 py-8 text-sm text-slate-600 dark:border-satellite-800 dark:bg-satellite-950 dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display font-semibold text-forest-900 dark:text-wheat-100">
              BHOOMI-SHIELD
            </p>
            <p className="mt-0.5 text-xs">
              Decision-support evidence reconstruction only. Ownership & compensation decisions remain with authorized officials.
            </p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Satellite layers & parcel datasets shown in demo mode are synthetic.
          </p>
        </div>
      </footer>
    </div>
  );
}
