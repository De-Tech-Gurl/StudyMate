import { Activity, BookOpen, CheckCircle2, Clock, Library, Sparkles } from 'lucide-react';
import PageLayout from '../components/layout/PageLayout.jsx';
import SummaryCard from '../components/dashboard/SummaryCard.jsx';
import TodaySchedule from '../components/dashboard/TodaySchedule.jsx';
import ContinueReading from '../components/dashboard/ContinueReading.jsx';
import UpcomingTasks from '../components/dashboard/UpcomingTasks.jsx';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import SplitPillButton from '../components/ui/SplitPillButton.jsx';
import { useApp } from '../hooks/useApp.js';
import { formatDuration } from '../utils/activity.js';

function padCount(num) {
  return String(num).padStart(2, '0');
}

export default function Dashboard() {
  const {
    resources,
    readingLogs,
    activeStudySession,
    currentAppSession,
    activityPreferences,
  } = useApp();

  const totalCount = resources.length;
  const activeCount = resources.filter((item) => item.status === 'active').length;
  const completedCount = resources.filter((item) => item.status === 'completed').length;
  const unitsRead = readingLogs.reduce((sum, log) => sum + (Number(log.unitsCompleted) || 0), 0);

  return (
    <PageLayout title="Dashboard" eyebrow="Workspace · Overview">
      <div className="space-y-6">
        {/* Welcome banner card */}
        <ArchCard
          tone="lavender"
          hairlines
          dotColor="var(--primary-purple)"
          className="flex flex-col justify-between gap-5 md:flex-row md:items-center"
        >
          <div>
            <p className="font-hand text-2xl leading-none font-semibold text-[var(--primary-purple)]">
              good study energy today
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)] sm:text-3xl">
              Your StudyMate hub is live.
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-[var(--text-primary)]/70">
              Your Study Library, reading logs, schedules, activity history, tasks, and analytics connect your study workflow with data stored locally in this browser.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <SplitPillButton label="Open Library" to="/library" variant="purple" size="md" />
          </div>
        </ArchCard>

        {/* KPI Summary Grid */}
        <section aria-label="Study summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            index="01/04"
            label="Total Resources"
            value={padCount(totalCount)}
            subtext={totalCount > 0 ? 'Live from IndexedDB' : 'Add your first resource'}
            icon={Library}
            accent="purple"
          />
          <SummaryCard
            index="02/04"
            label="Active Reading"
            value={padCount(activeCount)}
            subtext={activeCount > 0 ? 'In progress on your shelf' : 'Nothing active yet'}
            icon={BookOpen}
            accent="orange"
          />
          <SummaryCard
            index="03/04"
            label="Completed"
            value={padCount(completedCount)}
            subtext="Resources finished"
            icon={CheckCircle2}
            accent="ink"
          />
          <SummaryCard
            index="04/04"
            label="Units Read"
            value={padCount(unitsRead)}
            subtext={`${readingLogs.length} reading session${readingLogs.length === 1 ? '' : 's'} logged`}
            icon={Clock}
            accent="purple"
          />
        </section>

        {/* Main 2-column architectural grid */}
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-7">
            <ContinueReading />
            <ArchCard className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-orange)]/20 text-[#9A5B09]">
                  <Activity size={18} />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Active Study vs. Application Presence
                    </h3>
                    <MonoBadge tone={activityPreferences.enabled ? 'lavender' : 'orange'}>
                      {activityPreferences.enabled ? 'Tracking on' : 'Tracking paused'}
                    </MonoBadge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]/70">
                    {activeStudySession
                      ? `${formatDuration(activeStudySession.activeDurationSeconds)} active study · ${
                          activeStudySession.status === 'active'
                            ? 'session running'
                            : 'session paused'
                        }`
                      : 'Start a study session in the Reading Tracker to count active study time.'}
                    {' · '}
                    {formatDuration(currentAppSession?.presenceDurationSeconds)} visible app
                    presence.
                  </p>
                </div>
              </div>
              <SplitPillButton label="View Activity" to="/activity" size="sm" variant="soft" />
            </ArchCard>
          </div>

          <div className="space-y-6 xl:col-span-5">
            <TodaySchedule />
            <UpcomingTasks />

            <ArchCard tone="white">
              <div className="flex items-center justify-between gap-2 pb-3">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <Sparkles size={15} className="text-[var(--accent-orange)]" />
                  Build Roadmap Snapshot
                </span>
                <MonoBadge tone="lavender">Phase 8 of 9</MonoBadge>
              </div>
              <ul className="divide-y divide-[var(--border-color)] border-t border-[var(--border-color)] text-xs">
                <li className="flex items-center justify-between py-2.5">
                  <span className="inline-flex items-center gap-2 text-[var(--text-primary)]/80">
                    <span className="h-1.5 w-1.5 bg-[var(--primary-purple)]" />
                    Phases 1–5 · Library, APIs &amp; Tracker
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-[var(--primary-purple)]">
                    DONE
                  </span>
                </li>
                <li className="flex items-center justify-between py-2.5">
                  <span className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                    <span className="h-1.5 w-1.5 bg-[var(--accent-orange)]" />
                    Phase 6 · Scheduling &amp; Smart Reminders
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-[var(--primary-purple)]">
                    DONE
                  </span>
                </li>
                <li className="flex items-center justify-between py-2.5">
                  <span className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                    <span className="h-1.5 w-1.5 bg-[var(--accent-orange)]" />
                    Phase 7 · Automatic Activity Tracking
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-[var(--primary-purple)]">
                    DONE
                  </span>
                </li>
                <li className="flex items-center justify-between py-2.5">
                  <span className="inline-flex items-center gap-2 text-[var(--text-primary)]/60">
                    <span className="h-1.5 w-1.5 bg-[var(--soft-lavender)]" />
                    Phase 8 · Analytics &amp; Tasks
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-[var(--primary-purple)]">
                    DONE
                  </span>
                </li>
                <li className="flex items-center justify-between py-2.5">
                  <span className="inline-flex items-center gap-2 text-[var(--text-primary)]/60">
                    <span className="h-1.5 w-1.5 bg-[var(--soft-lavender)]" />
                    Phase 9 · Testing &amp; Documentation
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                    NEXT
                  </span>
                </li>
              </ul>
            </ArchCard>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
