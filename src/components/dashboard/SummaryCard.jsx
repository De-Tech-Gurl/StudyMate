import ArchCard from '../ui/ArchCard.jsx';

export default function SummaryCard({
  index,
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'purple',
}) {
  const iconTone =
    accent === 'orange'
      ? 'bg-[var(--accent-orange)]/20 text-[#9A5B09]'
      : accent === 'ink'
        ? 'bg-[var(--text-primary)] text-white'
        : 'bg-[var(--pale-lavender)] text-[var(--primary-purple)]';

  return (
    <ArchCard interactive className="flex flex-col justify-between gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono-label text-[10px] font-medium text-[var(--text-secondary)]">
            {index} · {label}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-[-0.04em] text-[var(--text-primary)] tabular-nums sm:text-4xl">
            {value}
          </p>
        </div>

        {Icon && (
          <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${iconTone}`}>
            <Icon size={18} strokeWidth={2} />
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-[var(--border-color)] pt-3 text-xs text-[var(--text-primary)]/70">
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 ${
            accent === 'orange' ? 'bg-[var(--accent-orange)]' : 'bg-[var(--primary-purple)]'
          }`}
        />
        <span className="truncate">{subtext}</span>
      </div>
    </ArchCard>
  );
}
