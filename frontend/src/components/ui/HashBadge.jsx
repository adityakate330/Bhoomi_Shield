import { useState } from 'react';
import { Check, Copy, ShieldCheck } from 'lucide-react';
import { truncateHash } from '@/lib/formatters';
import { cn } from '@/lib/cn';

export function HashBadge({ hash, head = 8, tail = 6, className, showIcon = true }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e.stopPropagation();
    if (!hash) return;
    try {
      await navigator.clipboard.writeText(hash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard fallback ignored
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={hash ? `SHA-256: ${hash} (click to copy)` : 'No hash available'}
      aria-label={copied ? 'SHA-256 hash copied' : 'Copy SHA-256 hash'}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border border-satellite-200 bg-satellite-50 px-2.5 py-1 font-mono text-[11px] font-medium text-satellite-800 transition-colors hover:bg-satellite-100 dark:border-satellite-700 dark:bg-satellite-800/80 dark:text-wheat-200 dark:hover:bg-satellite-700',
        className
      )}
    >
      {showIcon && <ShieldCheck className="h-3.5 w-3.5 text-forest-600 dark:text-forest-400" aria-hidden="true" />}
      <span>{truncateHash(hash, head, tail)}</span>
      {copied ? (
        <Check className="h-3 w-3 text-forest-600 dark:text-forest-400" aria-hidden="true" />
      ) : (
        <Copy className="h-3 w-3 opacity-65" aria-hidden="true" />
      )}
    </button>
  );
}
