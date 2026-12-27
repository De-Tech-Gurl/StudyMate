import { Activity, Clock3, Eye } from 'lucide-react';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import PageLayout from '../components/layout/PageLayout.jsx';
import SummaryCard from '../components/dashboard/SummaryCard.jsx';
import { useApp } from '../hooks/useApp.js';
import {
  capOpenActiveIntervals,
  formatDuration,
  getActivityDurationInRange,
} from '../utils/activity.js';
import { getLocalDateKey } from '../utils/dateTime.js';

const PAUSE_LABELS = {
  manual: 'Paused by you',
  hidden: 'Paused while the tab was away',
  inactive: 'Paused after inactivity',
  recovered: 'Recovered after interruption',
  'app-closed': 'Paused when StudyMate closed',
  'tracking-disabled': 'Paused while tracking was disabled',
};

function getPeriodDates(now) {
  const today = getLocalDateKey(now);
  const weekStart = new Date(now);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(
    weekStart.getDate() + (weekStart.getDay() === 0 ? -6 : 1 - weekStart.getDay()),
  );
  return {
    today: [today, today],
    week: [getLocalDateKey(weekStart), today],
    month: [`${today.slice(0, 7)}-01`, today],
  };
}

function formatTimestamp(timestamp) {
  if (!timestamp) return 'In progress';
  return new Date(timestamp).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function describeEvent(event, resources) {
  const resource =
    resources.find((item) => item.id === event.resourceId)?.title ||
    event.metadata?.resourceTitle ||
    'a study resource';

  switch (event.eventType) {
    case 'app-session-started':
      return 'StudyMate opened';
    case 'app-session-ended':
      return `Application session ended (${event.metadata?.reason || 'closed'})`;
    case 'app-session-recovered':
      return 'Interrupted application session recovered without counting the offline gap';
    case 'page-hidden':
      return 'StudyMate tab hidden; active study time paused';
    case 'page-visible':
      return 'Returned to StudyMate';
    case 'resource-opened':
      return `Opened ${resource}`;
    case 'study-started':
      return `Started studying ${resource}`;
    case 'study-paused':
      return `Paused study session · ${
        PAUSE_LABELS[event.metadata?.reason] || event.metadata?.reason || 'paused'
      }`;
    case 'study-resumed':
      return `Resumed studying ${resource}`;
    case 'study-ended':
      return `Finished studying ${resource}`;
    case 'study-session-recovered':
      return 'Study session recovered as paused; time away was not counted';
    default:
      return event.eventType;
  }
}

export default function ActivityHistory() {
  const {
    resources,
    appSessions,
    studySessions,
    activityEvents,
    activeStudySession,
    activityPreferences,
    activityLoading,
    activityError,
  } = useApp();
  const now = new Date();
  const periods = getPeriodDates(now);
  const nowMs = now.getTime();
  const studySessionsForTotals = capOpenActiveIntervals(
    studySessions,
    activityPreferences.inactivityThresholdSeconds,
    nowMs,
  );

  function duration(sessions, field, period, mergeOverlaps = false) {
    return getActivityDurationInRange(
      sessions,
      field,
      periods[period][0],
      periods[period][1],
      nowMs,
      mergeOverlaps,
    );
  }

  const metrics = [
    {
      label: 'Today · Active Study',
      value: duration(studySessionsForTotals, 'activeIntervals', 'today', true),
      icon: Activity,
      accent: 'purple',
      subtext: 'Qualifying intervals',
    },
    {
      label: 'Today · App Presence',
      value: duration(appSessions, 'presenceIntervals', 'today', true),
      icon: Eye,
      accent: 'orange',
      subtext: 'Visible page time',
    },
    {
      label: 'This Week · Active Study',
      value: duration(studySessionsForTotals, 'activeIntervals', 'week', true),
      icon: Activity,
      accent: 'purple',
      subtext: 'Qualifying intervals',
    },
    {
      label: 'This Week · App Presence',
      value: duration(appSessions, 'presenceIntervals', 'week', true),
      icon: Eye,
      accent: 'orange',
      subtext: 'Visible page time',
    },
    {
      label: 'This Month · Active Study',
      value: duration(studySessionsForTotals, 'activeIntervals', 'month', true),
      icon: Activity,
      accent: 'purple',
      subtext: 'Qualifying intervals',
    },
    {
      label: 'This Month · App Presence',
      value: duration(appSessions, 'presenceIntervals', 'month', true),
      icon: Eye,
      accent: 'orange',
      subtext: 'Visible page time',
    },
  ];

  return (
    <PageLayout title="Activity History" eyebrow="Focus & Insights · Tracking">
      <div className="space-y-6">
        <ArchCard
          tone={activityPreferences.enabled ? 'lavender' : 'white'}
          hairlines
          dotColor="var(--primary-purple)"
          className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
        >
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Presence is not the same as study time
            </h2>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[var(--text-primary)]/70">
              Presence counts while this page is visible. Active study counts only during a session
              you explicitly start, while visible and within the configured inactivity threshold.
              These signals estimate engagement; they cannot prove attention.
            </p>
          </div>
          <MonoBadge tone={activityPreferences.enabled ? 'lavender' : 'orange'} dot>
            {activityPreferences.enabled ? 'Tracking enabled' : 'Tracking paused'}
          </MonoBadge>
        </ArchCard>

        {activityError && (
          <p
            role="alert"
            className="rounded-xl border border-[var(--accent-orange)]/50 bg-[var(--accent-orange)]/15 px-4 py-3 text-xs font-medium text-[#9A5B09]"
          >
            {activityError}
          </p>
        )}

        {activityLoading ? (
          <div className="animate-sm-skeleton h-48 rounded-[20px] border border-[var(--border-color)] bg-white" />
        ) : (
          <>
            <section aria-label="Activity totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {metrics.map((metric, index) => (
                <SummaryCard
                  key={metric.label}
                  index={`${String(index + 1).padStart(2, '0')}/06`}
                  label={metric.label}
                  value={formatDuration(metric.value)}
                  subtext={metric.subtext}
                  icon={metric.icon}
                  accent={metric.accent}
                />
              ))}
            </section>

            {activeStudySession && (
              <ArchCard className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono-label text-[10px] text-[var(--primary-purple)]">
                    Current Study Session
                  </p>
                  <p className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                    {resources.find((item) => item.id === activeStudySession.resourceId)?.title ||
                      activeStudySession.resourceTitle ||
                      'Study resource'}
                  </p>
                </div>
                <MonoBadge
                  tone={activeStudySession.status === 'active' ? 'orange' : 'lavender'}
                  dot
                >
                  {activeStudySession.status === 'active'
                    ? 'Active'
                    : PAUSE_LABELS[activeStudySession.pauseReason] || 'Paused'}
                </MonoBadge>
              </ArchCard>
            )}

            <div className="grid gap-6 xl:grid-cols-2">
              <ArchCard padded={false} className="overflow-hidden">
                <div className="border-b border-[var(--border-color)] px-5 py-4">
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    Recent Study Sessions
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Active time excludes hidden and inactive intervals.
                  </p>
                </div>
                {studySessions.length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-[var(--text-primary)]/65">
                    Start a session from the Reading Tracker to begin recording active study time.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-color)]">
                    {studySessions.slice(0, 12).map((session) => {
                      const resource = resources.find(
                        (item) => item.id === session.resourceId,
                      );
                      return (
                        <li
                          key={session.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                        >
                          <div>
                            <p className="text-xs font-bold text-[var(--text-primary)]">
                              {resource?.title || session.resourceTitle || 'Study resource'}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                              {formatTimestamp(session.startedAt)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono text-xs font-semibold text-[var(--primary-purple)]">
                              {formatDuration(session.activeDurationSeconds)}
                            </p>
                            <p className="text-[10px] text-[var(--text-secondary)]">
                              {session.status === 'completed'
                                ? 'Completed'
                                : session.status === 'active'
                                  ? 'In progress'
                                  : PAUSE_LABELS[session.pauseReason] || 'Paused'}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </ArchCard>

              <ArchCard padded={false} className="overflow-hidden">
                <div className="border-b border-[var(--border-color)] px-5 py-4">
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    Application Presence Sessions
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Presence totals deduplicate overlapping visible tabs.
                  </p>
                </div>
                {appSessions.length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-[var(--text-primary)]/65">
                    Application sessions will appear here while tracking is enabled.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-color)]">
                    {appSessions.slice(0, 12).map((session) => (
                      <li
                        key={session.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                      >
                        <div>
                          <p className="text-xs font-bold text-[var(--text-primary)]">
                            {formatTimestamp(session.startedAt)}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                            {session.endedAt
                              ? `Ended ${formatTimestamp(session.endedAt)}`
                              : 'Current session'}
                          </p>
                        </div>
                        <MonoBadge tone={session.endedAt ? 'outline' : 'lavender'}>
                          {formatDuration(session.presenceDurationSeconds)} visible
                        </MonoBadge>
                      </li>
                    ))}
                  </ul>
                )}
              </ArchCard>
            </div>

            <ArchCard padded={false} className="overflow-hidden">
              <div className="flex items-center gap-2 border-b border-[var(--border-color)] px-5 py-4">
                <Clock3 size={16} className="text-[var(--primary-purple)]" />
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    Activity Timeline
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Visibility, resource, session, and recovery events.
                  </p>
                </div>
              </div>
              {activityEvents.length === 0 ? (
                <p className="px-5 py-8 text-center text-xs text-[var(--text-primary)]/65">
                  Activity events will appear as you use StudyMate.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-color)]">
                  {activityEvents.slice(0, 40).map((event) => (
                    <li
                      key={event.id}
                      className="flex items-start justify-between gap-4 px-5 py-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-orange)]" />
                        <p className="text-xs font-medium text-[var(--text-primary)]">
                          {describeEvent(event, resources)}
                        </p>
                      </div>
                      <time
                        dateTime={event.timestamp}
                        className="shrink-0 font-mono text-[10px] text-[var(--text-secondary)]"
                      >
                        {formatTimestamp(event.timestamp)}
                      </time>
                    </li>
                  ))}
                </ul>
              )}
            </ArchCard>
          </>
        )}
      </div>
    </PageLayout>
  );
}
