import { useRef, useState } from 'react';
import { UploadCloud, FileText, Trash2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export function FileDropzone({
  files = [],
  onFilesChange,
  accept = '.pdf,.jpg,.jpeg,.png',
  maxFiles = 5,
  className,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const appendFiles = (fileList) => {
    const incoming = Array.from(fileList || []).slice(0, Math.max(0, maxFiles - files.length));
    const mapped = incoming.map((f) => ({
      name: f.name,
      size: f.size,
      type: f.type,
      condition: 'Readable',
      addedAt: new Date().toISOString(),
    }));
    onFilesChange([...files, ...mapped]);
  };

  const handleRemove = (index) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  const handleConditionChange = (index, condition) => {
    onFilesChange(files.map((f, i) => (i === index ? { ...f, condition } : f)));
  };

  return (
    <div className={cn('space-y-3', className)}>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload surviving documents"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          appendFiles(e.dataTransfer.files);
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors',
          dragging
            ? 'border-forest-600 bg-forest-50 dark:border-forest-400 dark:bg-forest-950/40'
            : 'border-soil-300 bg-soil-50/60 hover:border-forest-500 hover:bg-forest-50/40 dark:border-satellite-700 dark:bg-satellite-900/50 dark:hover:border-forest-500'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple
          className="hidden"
          onChange={(e) => {
            appendFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-100 text-forest-800 dark:bg-forest-900/40 dark:text-forest-300">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Drop surviving documents here or click to browse
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Optional — damaged or partial 7/12 extracts, sowing receipts, or ID scans (PDF/JPG/PNG, max {maxFiles})
        </p>
      </div>

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-soil-200 bg-white px-3.5 py-2.5 text-sm dark:border-satellite-700 dark:bg-satellite-900"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-forest-700 dark:text-forest-400" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900 dark:text-white">{file.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {Math.max(1, Math.round((file.size || 1024) / 1024))} KB
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={file.condition || 'Readable'}
                  onChange={(e) => handleConditionChange(idx, e.target.value)}
                  aria-label={`Condition for ${file.name}`}
                  className="rounded-lg border border-soil-200 bg-soil-50 px-2 py-1 text-xs font-medium dark:border-satellite-700 dark:bg-satellite-800 dark:text-slate-100"
                >
                  <option value="Readable">Readable</option>
                  <option value="Partially damaged">Partially damaged</option>
                  <option value="Water-stained / charred">Water-stained / charred</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label={`Remove ${file.name}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
