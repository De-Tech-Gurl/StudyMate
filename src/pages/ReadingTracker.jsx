import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Archive, BookOpen, CheckCircle2, Library, PauseCircle, PlayCircle, TrendingUp } from 'lucide-react';
import PageLayout from '../components/layout/PageLayout.jsx';
import ReadingLogForm from '../components/tracker/ReadingLogForm.jsx';
import ReadingHistoryList from '../components/tracker/ReadingHistoryList.jsx';
import StudyLookupPanel from '../components/tracker/StudyLookupPanel.jsx';
import StudySessionControls from '../components/activity/StudySessionControls.jsx';
import SummaryCard from '../components/dashboard/SummaryCard.jsx';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import SplitPillButton from '../components/ui/SplitPillButton.jsx';
import { useApp } from '../hooks/useApp.js';
import { getProgressStats } from '../utils/progress.js';

export default function ReadingTracker() {
  const {
    resources,
    readingLogs,
    activeStudySession,
    isLibraryLoading,
    activityLoading,
    logReadingSession,
    removeReadingLog,
    setResourceStatus,
  } = useApp();

  const [searchParams] = useSearchParams();
  const preselectedId = searchParams.get('resource') || '';
  const [historyFilter, setHistoryFilter] = useState('all');
  const [selectedResourceId, setSelectedResourceId] = useState('');
  const focusedLookupResourceId =
    (activeStudySession?.status === 'active' && activeStudySession.resourceId) ||
    selectedResourceId ||
    preselectedId;

  const totalUnitsLogged = useMemo(
    () => readingLogs.reduce((sum, log) => sum + (Number(log.unitsCompleted) || 0), 0),
    [readingLogs],
  );
  const completedCount = resources.filter((item) => item.status === 'completed').length;
  const activeResources = resources.filter((item) => item.status === 'active' || item.status === 'paused');

  const filteredLogs = useMemo(() => {
    if (historyFilter === 'all') return readingLogs;
    return readingLogs.filter((log) => log.resourceId === historyFilter);
  }, [readingLogs, historyFilter]);

  return (
    <PageLayout title="Reading Tracker" eyebrow="Workspace · Progress">
      <div className="space-y-6">
        {/* KPI summary row */}
        <section aria-label="Reading tracker totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            index="01/04"
            label="Units Logged"
            value={String(totalUnitsLogged)}
            subtext="Total pages & chapters read"
            icon={TrendingUp}
            accent="purple"
          />
          <SummaryCard
            index="02/04"
            label="Sessions"
            value={String(readingLogs.length)}
            subtext="Saved locally · syncs to your account"
            icon={BookOpen}
            accent="orange"
          />
          <SummaryCard
            index="03/04"
            label="In Progress"
            value={String(activeResources.length)}
            subtext="Active & paused resources"
            icon={Library}
            accent="ink"
          />
          <SummaryCard
            index="04/04"
            label="Completed"
            value={String(completedCount)}
            subtext="Finished at 100%"
            icon={CheckCircle2}
            accent="purple"
          />
        </section>

        <StudySessionControls
          resources={resources}
          defaultResourceId={preselectedId}
          activityLoading={activityLoading}
          onResourceSelectionChange={setSelectedResourceId}
        />

        {isLibraryLoading ? (
          <div className="animate-sm-skeleton h-64 rounded-[20px] border border-[var(--border-color)] bg-white" />
        ) : resources.length === 0 ? (
          <ArchCard hairlines dotColor="var(--primary-purple)" className="px-6 py-12 text-center">
            <p className="font-hand text-2xl font-semibold text-[var(--primary-purple)]">
              nothing to track yet
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">
              Add a book or PDF to your Library first
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[var(--text-primary)]/70">
              Once a resource is in your shelf, come back here to log pages/chapters, save notes, and track completion milestones.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <SplitPillButton label="Open Library" to="/library" variant="purple" size="md" />
              <SplitPillButton label="Discover Books" to="/library?tab=discover" variant="soft" size="md" />
            </div>
          </ArchCard>
        ) : (
          <div className="grid gap-6 xl:grid-cols-12">
            {/* Left column: Logging form + Active Resource quick actions */}
            <div className="space-y-6 xl:col-span-7">
              <ReadingLogForm
                resources={resources}
                defaultResourceId={preselectedId}
                onLogSaved={logReadingSession}
                onResourceSelectionChange={setSelectedResourceId}
              />

              <ArchCard className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                      Resource Progress &amp; Quick Status
                    </h2>
                    <p className="font-mono-label text-[10px] text-[var(--text-secondary)]">
                      Pause, resume, complete or archive anytime
                    </p>
                  </div>
                  <MonoBadge tone="lavender">{resources.length} total</MonoBadge>
                </div>

                <ul className="divide-y divide-[var(--border-color)] border-t border-[var(--border-color)]">
                  {resources.map((res) => {
                    const stats = getProgressStats(res.currentUnit, res.totalUnits);
                    const unitAbbr = res.progressUnit === 'chapters' ? 'ch' : 'p';

                    return (
                      <li key={res.id} className="space-y-3 py-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              to={`/library/${res.id}`}
                              className="truncate text-sm font-bold text-[var(--text-primary)] hover:text-[var(--primary-purple)]"
                            >
                              {res.title}
                            </Link>
                            <p className="mt-0.5 font-mono text-[11px] text-[var(--text-primary)]/65">
                              {stats.current} / {stats.total} {unitAbbr} ({stats.percentage}%) ·{' '}
                              {stats.isCompleted
                                ? 'Finished'
                                : `Continue from ${unitAbbr}. ${stats.current + 1}`}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {res.status !== 'completed' && (
                              <button
                                type="button"
                                onClick={() => setResourceStatus(res.id, 'completed')}
                                title="Mark completed"
                                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-color)] bg-white px-2.5 text-[11px] font-semibold text-[var(--text-primary)]/75 hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]"
                              >
                                <CheckCircle2 size={12} />
                                Complete
                              </button>
                            )}
                            {res.status === 'active' ? (
                              <button
                                type="button"
                                onClick={() => setResourceStatus(res.id, 'paused')}
                                title="Pause reading"
                                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-color)] bg-white px-2.5 text-[11px] font-semibold text-[var(--text-primary)]/75 hover:border-[var(--accent-orange)] hover:text-[#9A5B09]"
                              >
                                <PauseCircle size={12} />
                                Pause
                              </button>
                            ) : (
                              res.status !== 'completed' && (
                                <button
                                  type="button"
                                  onClick={() => setResourceStatus(res.id, 'active')}
                                  title="Resume reading"
                                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--pale-lavender)] px-2.5 text-[11px] font-semibold text-[var(--primary-purple)] hover:bg-[var(--primary-purple)] hover:text-white"
                                >
                                  <PlayCircle size={12} />
                                  Resume
                                </button>
                              )
                            )}
                            {res.status !== 'archived' && (
                              <button
                                type="button"
                                onClick={() => setResourceStatus(res.id, 'archived')}
                                title="Archive resource"
                                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)]/60 hover:bg-[var(--pale-lavender)] hover:text-[var(--text-primary)]"
                              >
                                <Archive size={12} />
                              </button>
                            )}
                          </div>
                        </div>

                        <ProgressBar
                          value={stats.percentage}
                          tone={stats.isCompleted ? 'orange' : 'purple'}
                          height="h-2"
                        />
                      </li>
                    );
                  })}
                </ul>
              </ArchCard>
            </div>

            {/* Right column: Reading History */}
            <div className="space-y-4 xl:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-hand text-xl leading-none font-semibold text-[var(--primary-purple)]">
                    every sitting recorded
                  </p>
                  <h2 className="mt-1 text-base font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                    Reading History
                  </h2>
                </div>

                <select
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                  aria-label="Filter reading history by resource"
                  className="h-9 rounded-full border border-[var(--border-color)] bg-white px-3 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:outline-none"
                >
                  <option value="all">All resources</option>
                  {resources.map((res) => (
                    <option key={res.id} value={res.id}>
                      {res.title}
                    </option>
                  ))}
                </select>
              </div>

              <ReadingHistoryList
                logs={filteredLogs}
                resources={resources}
                onDeleteLog={removeReadingLog}
              />
            </div>
          </div>
        )}

        {/* Phase 3 Study Companion remains right here for active readers */}
        <StudyLookupPanel
          resources={resources}
          readingLogs={readingLogs}
          focusedResourceId={focusedLookupResourceId}
        />
      </div>
    </PageLayout>
  );
}
