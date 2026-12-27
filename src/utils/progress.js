export function getProgressStats(currentUnit = 0, totalUnits = 0) {
  const total = Math.max(0, Number(totalUnits) || 0);
  const current = Math.max(0, Math.min(total || Infinity, Number(currentUnit) || 0));

  if (total === 0) {
    return {
      current,
      total,
      remaining: 0,
      percentage: 0,
      isCompleted: false,
    };
  }

  const percentage = Math.min(100, Math.round((current / total) * 100));
  const remaining = Math.max(0, total - current);

  return {
    current,
    total,
    remaining,
    percentage,
    isCompleted: current >= total,
  };
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
