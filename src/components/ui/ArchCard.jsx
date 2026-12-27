export default function ArchCard({
  children,
  className = '',
  hairlines = false,
  dotColor = 'var(--text-primary)',
  interactive = false,
  tone = 'white',
  padded = true,
}) {
  const toneClasses = {
    white: 'bg-[var(--card-background)] border-[var(--border-color)]',
    lavender: 'bg-[var(--pale-lavender)] border-[var(--soft-lavender)]',
    soft: 'bg-[var(--soft-lavender)]/45 border-[var(--soft-lavender)]',
  };

  return (
    <div
      className={`relative rounded-[20px] border ${toneClasses[tone] ?? toneClasses.white} ${
        interactive ? 'arch-lift' : ''
      } ${padded ? 'p-5 sm:p-6' : ''} ${className}`}
    >
      {hairlines && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px]">
          <span className="absolute inset-y-0 left-3 w-px bg-[var(--border-color)] sm:left-4" />
          <span className="absolute inset-y-0 right-3 w-px bg-[var(--border-color)] sm:right-4" />
          <span className="absolute inset-x-0 top-3 h-px bg-[var(--border-color)] sm:top-4" />
          <span className="absolute inset-x-0 bottom-3 h-px bg-[var(--border-color)] sm:bottom-4" />

          <span
            className="absolute top-[10.5px] left-[10.5px] h-1 w-1 sm:top-[14.5px] sm:left-[14.5px]"
            style={{ backgroundColor: dotColor }}
          />
          <span
            className="absolute top-[10.5px] right-[10.5px] h-1 w-1 sm:top-[14.5px] sm:right-[14.5px]"
            style={{ backgroundColor: dotColor }}
          />
          <span
            className="absolute bottom-[10.5px] left-[10.5px] h-1 w-1 sm:bottom-[14.5px] sm:left-[14.5px]"
            style={{ backgroundColor: dotColor }}
          />
          <span
            className="absolute right-[10.5px] bottom-[10.5px] h-1 w-1 sm:right-[14.5px] sm:bottom-[14.5px]"
            style={{ backgroundColor: dotColor }}
          />
        </div>
      )}
      <div className={hairlines ? 'relative z-[1]' : ''}>{children}</div>
    </div>
  );
}
