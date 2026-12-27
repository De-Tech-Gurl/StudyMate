export default function StudyMateLogo({ size = 32, showWordmark = true, subtitle = '' }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="16" fill="var(--primary-purple)" />
        <rect x="14" y="16" width="16" height="32" rx="8" fill="var(--pale-lavender)" />
        <path
          d="M34 16H42C46.4183 16 50 19.5817 50 24V48L42 41.5L34 48V16Z"
          fill="var(--accent-orange)"
        />
        <circle cx="22" cy="28" r="4" fill="var(--primary-purple)" />
      </svg>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="text-[17px] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
            Study<span className="text-[var(--primary-purple)]">Mate</span>
          </span>
          {subtitle && (
            <span className="font-mono-label mt-0.5 text-[10px] text-[var(--text-secondary)]">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
