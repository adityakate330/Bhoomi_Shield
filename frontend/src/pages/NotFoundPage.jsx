import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-sm font-semibold text-forest-700 dark:text-forest-400">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
        The requested BHOOMI-SHIELD route does not exist.
      </p>
      <Link to="/" className="mt-6">
        <Button variant="primary">Return Home</Button>
      </Link>
    </div>
  );
}
