export function getConfidenceLabel(score) {
  if (score >= 75) return 'High';
  if (score >= 50) return 'Medium';
  return 'Low';
}

export function getScorePalette(score) {
  if (score >= 75) {
    return {
      stroke: '#16a34a',
      fill: '#14532d',
      text: 'text-forest-700 dark:text-forest-400',
      bg: 'bg-forest-100 dark:bg-forest-900/40',
      border: 'border-forest-300 dark:border-forest-700',
      bar: 'bg-forest-600 dark:bg-forest-500',
      hex: '#16a34a',
      label: 'High',
    };
  }
  if (score >= 50) {
    return {
      stroke: '#d97706',
      fill: '#92400e',
      text: 'text-amber-700 dark:text-amber-400',
      bg: 'bg-amber-100 dark:bg-amber-900/35',
      border: 'border-amber-300 dark:border-amber-700',
      bar: 'bg-amber-500',
      hex: '#d97706',
      label: 'Medium',
    };
  }
  return {
    stroke: '#dc2626',
    fill: '#991b1b',
    text: 'text-red-700 dark:text-red-400',
    bg: 'bg-red-100 dark:bg-red-900/35',
    border: 'border-red-300 dark:border-red-700',
    bar: 'bg-red-500',
    hex: '#dc2626',
    label: 'Low',
  };
}

export function getStatusMeta(status) {
  switch (status) {
    case 'forwarded_for_decision':
      return {
        labelKey: 'status.forwarded_for_decision',
        fallback: 'Forwarded for official decision',
        className:
          'bg-forest-100 text-forest-900 border-forest-300 dark:bg-forest-900/45 dark:text-forest-200 dark:border-forest-700',
        dot: 'bg-forest-600',
      };
    case 'under_review':
      return {
        labelKey: 'status.under_review',
        fallback: 'Under review',
        className:
          'bg-satellite-100 text-satellite-900 border-satellite-300 dark:bg-satellite-800 dark:text-satellite-100 dark:border-satellite-600',
        dot: 'bg-satellite-500',
      };
    case 'needs_evidence':
      return {
        labelKey: 'status.needs_evidence',
        fallback: 'More evidence requested',
        className:
          'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-900/35 dark:text-amber-200 dark:border-amber-700',
        dot: 'bg-amber-500',
      };
    case 'submitted':
      return {
        labelKey: 'status.submitted',
        fallback: 'Submitted',
        className:
          'bg-wheat-200 text-soil-900 border-wheat-400 dark:bg-soil-900/50 dark:text-wheat-200 dark:border-soil-600',
        dot: 'bg-soil-500',
      };
    case 'draft':
    default:
      return {
        labelKey: 'status.draft',
        fallback: 'Draft',
        className:
          'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600',
        dot: 'bg-slate-400',
      };
  }
}
