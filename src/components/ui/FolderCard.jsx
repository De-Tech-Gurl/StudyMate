export default function FolderCard({
  tabLabel = 'MODULE',
  tabTone = 'lavender',
  children,
  className = '',
  interactive = true,
}) {
  const tabClasses = {
    lavender: 'bg-[var(--soft-lavender)] text-[var(--text-primary)]',
    purple: 'bg-[var(--primary-purple)] text-white',
    orange: 'bg-[var(--accent-orange)] text-[var(--text-primary)]',
    pale: 'bg-[var(--pale-lavender)] text-[var(--primary-purple)] border-b-0',
  };

  return (
    <div className={`group relative pt-6 ${interactive ? 'arch-lift' : ''} ${className}`}>
      <div
        className={`font-mono-label absolute top-0 left-0 inline-flex h-7 items-center rounded-t-[12px] border border-b-0 border-[var(--border-color)] px-3.5 text-[10px] font-semibold transition-transform duration-300 ease-[var(--ease-spring)] group-hover:-translate-y-0.5 ${
          tabClasses[tabTone] ?? tabClasses.lavender
        }`}
      >
        {tabLabel}
      </div>
      <div className="relative rounded-[18px] rounded-tl-none border border-[var(--border-color)] bg-[var(--card-background)] p-5">
        {children}
      </div>
    </div>
  );
}
