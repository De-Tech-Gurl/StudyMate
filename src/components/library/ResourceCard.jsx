import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Paperclip, Pencil, Trash2 } from 'lucide-react';
import FolderCard from '../ui/FolderCard.jsx';
import MonoBadge from '../ui/MonoBadge.jsx';
import ProgressBar from '../ui/ProgressBar.jsx';
import { formatShortDate, getProgressStats } from '../../utils/progress.js';

const statusMeta = {
  active: { label: 'Active', tone: 'lavender', tabTone: 'lavender' },
  paused: { label: 'Paused', tone: 'outline', tabTone: 'pale' },
  completed: { label: 'Completed', tone: 'orange', tabTone: 'orange' },
  archived: { label: 'Archived', tone: 'outline', tabTone: 'pale' },
};

export default function ResourceCard({ resource, onEdit, onDelete }) {
  const [imgFailed, setImgFailed] = useState(false);
  const stats = getProgressStats(resource.currentUnit, resource.totalUnits);
  const meta = statusMeta[resource.status] ?? statusMeta.active;
  const unitLabel = resource.progressUnit === 'chapters' ? 'ch' : 'p';

  return (
    <FolderCard
      tabLabel={`${resource.type} · ${resource.subject || 'GENERAL'}`.slice(0, 26)}
      tabTone={meta.tabTone}
      className="h-full"
    >
      <div className="flex h-full flex-col gap-4">
        <div className="flex gap-3.5">
          <div className="relative h-24 w-[68px] shrink-0 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]">
            {resource.coverUrl && !imgFailed ? (
              <img
                src={resource.coverUrl}
                alt={`Cover of ${resource.title}`}
                loading="lazy"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-1.5 text-center">
                <BookOpen size={18} className="text-[var(--primary-purple)]" />
                <span className="font-mono mt-1 text-[9px] font-semibold uppercase text-[var(--primary-purple)]/80">
                  {resource.type.slice(0, 5)}
                </span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/library/${resource.id}`}
                className="line-clamp-2 text-sm font-bold leading-snug text-[var(--text-primary)] hover:text-[var(--primary-purple)]"
              >
                {resource.title}
              </Link>
              <MonoBadge tone={meta.tone}>{meta.label}</MonoBadge>
            </div>

            {resource.author && (
              <p className="mt-1 truncate text-xs text-[var(--text-primary)]/65">
                {resource.author}
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-primary)]/60">
              {resource.fileName && (
                <span className="inline-flex items-center gap-1 font-medium text-[var(--primary-purple)]">
                  <Paperclip size={11} />
                  File attached
                </span>
              )}
              {resource.targetDate && (
                <span className="font-mono text-[10px]">
                  Due {formatShortDate(resource.targetDate)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div>
          <ProgressBar
            value={stats.percentage}
            tone={stats.isCompleted ? 'orange' : 'purple'}
            height="h-2"
          />
          <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-[var(--text-primary)]/70">
            <span>
              {stats.current} / {stats.total} {unitLabel} ({stats.percentage}%)
            </span>
            <span>{stats.isCompleted ? 'Finished' : `${stats.remaining} ${unitLabel} left`}</span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[var(--border-color)] pt-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onEdit(resource)}
              aria-label={`Edit ${resource.title}`}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)]/75 hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(resource)}
              aria-label={`Delete ${resource.title}`}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)]/75 hover:border-[#9A5B09] hover:bg-[var(--accent-orange)]/15 hover:text-[#9A5B09]"
            >
              <Trash2 size={13} />
            </button>
          </div>

          <Link
            to={`/library/${resource.id}`}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--pale-lavender)] px-3 py-1.5 text-xs font-semibold text-[var(--primary-purple)] transition-colors hover:bg-[var(--primary-purple)] hover:text-white"
          >
            Open Details
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </FolderCard>
  );
}
