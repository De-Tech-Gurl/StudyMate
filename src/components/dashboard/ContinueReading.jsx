import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import FolderCard from '../ui/FolderCard.jsx';
import MonoBadge from '../ui/MonoBadge.jsx';
import ProgressBar from '../ui/ProgressBar.jsx';
import ArchCard from '../ui/ArchCard.jsx';
import { useApp } from '../../hooks/useApp.js';
import { getProgressStats } from '../../utils/progress.js';

export default function ContinueReading() {
  const { resources, isLibraryLoading } = useApp();

  const activeBooks = resources
    .filter((item) => item.status === 'active')
    .slice(0, 2);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-hand text-xl leading-none font-semibold text-[var(--primary-purple)]">
            pick up where you left off
          </p>
          <h2 className="mt-1 text-base font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Continue Reading
          </h2>
        </div>
        <Link
          to="/library"
          className="font-mono-label inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
        >
          My Library
          <ArrowUpRight size={12} />
        </Link>
      </div>

      {isLibraryLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="animate-sm-skeleton h-44 rounded-[20px] border border-[var(--border-color)] bg-white" />
          <div className="animate-sm-skeleton h-44 rounded-[20px] border border-[var(--border-color)] bg-white" />
        </div>
      ) : activeBooks.length === 0 ? (
        <ArchCard className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
              <BookOpen size={18} />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                No active reading resources yet
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-primary)]/70">
                Add a custom PDF/book or import one from Open Library to see live progress here.
              </p>
            </div>
          </div>
          <Link
            to="/library?tab=discover"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--primary-purple)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--text-primary)]"
          >
            Discover Books
            <ArrowUpRight size={13} />
          </Link>
        </ArchCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {activeBooks.map((book, idx) => {
            const stats = getProgressStats(book.currentUnit, book.totalUnits);
            const isOrange = idx % 2 === 1;
            const unitLabel = book.progressUnit === 'chapters' ? 'ch' : 'p';

            return (
              <FolderCard
                key={book.id}
                tabLabel={`${book.subject || book.type}`.slice(0, 22)}
                tabTone={isOrange ? 'orange' : 'lavender'}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="line-clamp-1 text-base font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                      {book.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-primary)]/60">
                      {book.author || book.type}
                    </p>
                  </div>
                  <MonoBadge tone={isOrange ? 'orange' : 'lavender'}>
                    {stats.percentage}%
                  </MonoBadge>
                </div>

                <div className="mt-4">
                  <ProgressBar
                    value={stats.percentage}
                    tone={isOrange ? 'orange' : 'purple'}
                    height="h-2.5"
                  />
                  <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-[var(--text-primary)]/70">
                    <span>
                      {stats.current} / {stats.total} {unitLabel}
                    </span>
                    <span>
                      {stats.isCompleted ? 'Done' : `${stats.remaining} ${unitLabel} left`}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-color)] pt-3">
                  <span className="text-xs font-medium text-[var(--text-primary)]/70">
                    Resume from {unitLabel}. {stats.current + 1}
                  </span>
                  <Link
                    to={`/tracker?resource=${book.id}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--pale-lavender)] text-[var(--primary-purple)] transition-all duration-200 ease-[var(--ease-spring)] hover:scale-105 hover:bg-[var(--primary-purple)] hover:text-white"
                    aria-label={`Continue reading ${book.title}`}
                  >
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
              </FolderCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
