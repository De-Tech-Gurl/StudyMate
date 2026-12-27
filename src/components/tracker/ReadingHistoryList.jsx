import { Link } from 'react-router-dom';
import { Clock, Trash2 } from 'lucide-react';
import ArchCard from '../ui/ArchCard.jsx';
import MonoBadge from '../ui/MonoBadge.jsx';
import { formatShortDate } from '../../utils/progress.js';

export default function ReadingHistoryList({
  logs = [],
  resources = [],
  showResourceTitle = true,
  onDeleteLog,
}) {
  const resourceMap = new Map(resources.map((item) => [item.id, item]));

  if (logs.length === 0) {
    return (
      <ArchCard className="py-10 text-center">
        <p className="font-hand text-xl font-semibold text-[var(--primary-purple)]">
          no sessions logged yet
        </p>
        <p className="mt-1 text-xs text-[var(--text-primary)]/65">
          Your completed reading intervals, notes, and unit milestones will show up right here.
        </p>
      </ArchCard>
    );
  }

  return (
    <ArchCard padded={false} className="overflow-hidden">
      <ul className="divide-y divide-[var(--border-color)]">
        {logs.map((log) => {
          const resource = resourceMap.get(log.resourceId);
          const unitAbbr = resource?.progressUnit === 'chapters' ? 'ch' : 'p';

          return (
            <li key={log.id} className="p-4 transition-colors hover:bg-[var(--pale-lavender)]/25 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <MonoBadge tone="lavender">
                      +{log.unitsCompleted} {unitAbbr}
                    </MonoBadge>
                    <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                      {unitAbbr}. {log.startUnit} → {log.endUnit}
                    </span>
                    {log.durationMinutes > 0 && (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-primary)]/60">
                        <Clock size={11} />
                        {log.durationMinutes}m
                      </span>
                    )}
                  </div>

                  {showResourceTitle && resource && (
                    <Link
                      to={`/library/${resource.id}`}
                      className="block truncate text-sm font-bold text-[var(--text-primary)] hover:text-[var(--primary-purple)]"
                    >
                      {resource.title}
                    </Link>
                  )}

                  {log.notes && (
                    <p className="text-xs leading-relaxed text-[var(--text-primary)]/75">
                      {log.notes}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                    {formatShortDate(log.date)}
                  </span>
                  {onDeleteLog && (
                    <button
                      type="button"
                      onClick={() => onDeleteLog(log.id)}
                      aria-label="Delete reading log"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)]/60 hover:border-[#9A5B09] hover:bg-[var(--accent-orange)]/15 hover:text-[#9A5B09]"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </ArchCard>
  );
}
