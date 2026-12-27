export default function ProgressBar({ value = 0, tone = 'purple', height = 'h-2', label = '' }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const fillColor =
    tone === 'orange' ? 'bg-[var(--accent-orange)]' : 'bg-[var(--primary-purple)]';

  return (
    <div className="w-full">
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--text-primary)]/75">{label}</span>
          <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
            {clamped}%
          </span>
        </div>
      )}
      <div
        className={`w-full overflow-hidden rounded-full bg-[var(--pale-lavender)] ${height}`}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-700 ease-[var(--ease-smooth)] ${fillColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
