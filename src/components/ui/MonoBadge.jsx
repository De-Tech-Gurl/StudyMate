const toneClasses = {
  lavender: 'bg-[var(--pale-lavender)] text-[var(--primary-purple)] border-[var(--soft-lavender)]',
  purple: 'bg-[var(--primary-purple)] text-white border-[var(--primary-purple)]',
  orange: 'bg-[var(--accent-orange)]/20 text-[#9A5B09] border-[var(--accent-orange)]/50',
  ink: 'bg-[var(--text-primary)] text-white border-[var(--text-primary)]',
  outline: 'bg-white text-[var(--text-primary)] border-[var(--border-color)]',
};

export default function MonoBadge({ children, tone = 'lavender', dot = false, className = '' }) {
  return (
    <span
      className={`font-mono-label inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium leading-none ${
        toneClasses[tone] ?? toneClasses.lavender
      } ${className}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${
            tone === 'orange'
              ? 'bg-[var(--accent-orange)]'
              : tone === 'purple' || tone === 'ink'
                ? 'bg-white'
                : 'bg-[var(--primary-purple)]'
          }`}
        />
      )}
      {children}
    </span>
  );
}
