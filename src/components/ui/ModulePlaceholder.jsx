import ArchCard from './ArchCard.jsx';
import MonoBadge from './MonoBadge.jsx';
import SplitPillButton from './SplitPillButton.jsx';

export default function ModulePlaceholder({
  phase,
  heading,
  description,
  icon: Icon,
  highlights = [],
  actionLabel = 'Back to Dashboard',
  actionTo = '/dashboard',
}) {
  return (
    <ArchCard hairlines dotColor="var(--primary-purple)" className="p-6 sm:p-10">
      <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <MonoBadge tone="lavender" dot>
              {phase}
            </MonoBadge>
            <MonoBadge tone="outline">UI Shell Ready</MonoBadge>
          </div>
          <h2 className="mt-4 text-2xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)] sm:text-3xl">
            {heading}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]/70">
            {description}
          </p>
        </div>

        {Icon && (
          <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[var(--soft-lavender)] bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
            <Icon size={28} strokeWidth={1.8} />
          </span>
        )}
      </div>

      {highlights.length > 0 && (
        <ul className="mt-8 grid gap-3 border-t border-[var(--border-color)] pt-6 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2.5 rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/40 px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]/85"
            >
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-[var(--accent-orange)]" />
              {item}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8">
        <SplitPillButton label={actionLabel} to={actionTo} size="md" variant="soft" />
      </div>
    </ArchCard>
  );
}
