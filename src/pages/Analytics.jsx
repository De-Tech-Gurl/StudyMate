import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  BookOpenCheck,
  CheckSquare,
  Clock3,
  Eye,
  Library,
} from 'lucide-react';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import PageLayout from '../components/layout/PageLayout.jsx';
import SummaryCard from '../components/dashboard/SummaryCard.jsx';
import { useApp } from '../hooks/useApp.js';
import { buildAnalytics } from '../utils/analytics.js';
import { formatDuration } from '../utils/activity.js';

function formatMinutes(minutes) {
  return formatDuration(Math.round(Number(minutes) * 60));
}

export default function Analytics() {
  const {
    appSessions,
    studySessions,
    readingLogs,
    resources,
    tasks,
    activityPreferences,
    activityLoading,
  } = useApp();

  const analytics = buildAnalytics({
    appSessions,
    studySessions,
    readingLogs,
    resources,
    tasks,
    inactivityThresholdSeconds: activityPreferences.inactivityThresholdSeconds,
  });
  const chartData = analytics.chartData.map((item) => ({
    ...item,
    studyMinutes: item.studySeconds / 60,
    presenceMinutes: item.presenceSeconds / 60,
  }));
  const periodCards = [
    { index: '01/06', label: 'Today · Active Study', seconds: analytics.periods.today.studySeconds, icon: Activity, accent: 'purple' },
    { index: '02/06', label: 'Today · App Presence', seconds: analytics.periods.today.presenceSeconds, icon: Eye, accent: 'orange' },
    { index: '03/06', label: 'This Week · Active Study', seconds: analytics.periods.week.studySeconds, icon: Activity, accent: 'purple' },
    { index: '04/06', label: 'This Week · App Presence', seconds: analytics.periods.week.presenceSeconds, icon: Eye, accent: 'orange' },
    { index: '05/06', label: 'This Month · Active Study', seconds: analytics.periods.month.studySeconds, icon: Activity, accent: 'purple' },
    { index: '06/06', label: 'This Month · App Presence', seconds: analytics.periods.month.presenceSeconds, icon: Eye, accent: 'orange' },
  ];

  return (
    <PageLayout title="Analytics" eyebrow="Focus & Insights · Reports">
      <div className="space-y-6">
        <ArchCard tone="lavender" hairlines dotColor="var(--primary-purple)" className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-hand text-2xl font-semibold text-[var(--primary-purple)]">See your steady progress</p>
            <h2 className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">Study patterns, made clear</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--text-primary)]/70">
              Active study time is shown separately from visible app presence. Totals come from locally stored activity and reading records.
            </p>
          </div>
          <Link
            to="/activity"
            className="inline-flex h-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-color)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]"
          >
            View activity history
          </Link>
        </ArchCard>

        <section aria-label="Daily, weekly, and monthly study totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {periodCards.map((card) => (
            <SummaryCard
              key={card.index}
              index={card.index}
              label={card.label}
              value={formatDuration(card.seconds)}
              subtext={card.accent === 'orange' ? 'Visible app time' : 'Qualifying study intervals'}
              icon={card.icon}
              accent={card.accent}
            />
          ))}
        </section>

        <ArchCard hairlines dotColor="var(--primary-purple)" className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Study time over the last 7 days</h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Compare time in explicitly started study sessions with visible app presence.
              </p>
            </div>
            <MonoBadge tone="lavender">Local time</MonoBadge>
          </div>

          {activityLoading ? (
            <div className="animate-sm-skeleton h-72 rounded-xl bg-[var(--pale-lavender)]" />
          ) : (
            <div className="h-72 w-full" role="img" aria-label="Bar chart comparing daily active study and application presence for the last seven days">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 4 }} barGap={5}>
                  <CartesianGrid stroke="var(--border-color)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={58}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                    tickFormatter={formatMinutes}
                  />
                  <Tooltip
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.date || ''}
                    formatter={(value, name) => [formatMinutes(value), name]}
                    contentStyle={{
                      borderRadius: 12,
                      borderColor: 'var(--border-color)',
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                  <Bar dataKey="studyMinutes" name="Active study" fill="var(--primary-purple)" radius={[5, 5, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="presenceMinutes" name="App presence" fill="var(--accent-orange)" radius={[5, 5, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {analytics.periods.week.studySeconds === 0 && analytics.periods.week.presenceSeconds === 0 && (
            <p className="text-center text-xs text-[var(--text-secondary)]">
              Activity will appear here as you use StudyMate.
            </p>
          )}
        </ArchCard>

        <section aria-label="Reading, sessions, and goals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            index="01/04"
            label="Pages Read"
            value={String(analytics.reading.pageCount)}
            subtext="From saved reading logs"
            icon={BookOpenCheck}
            accent="purple"
          />
          <SummaryCard
            index="02/04"
            label="Chapters Read"
            value={String(analytics.reading.chapterCount)}
            subtext="From saved reading logs"
            icon={BookOpenCheck}
            accent="orange"
          />
          <SummaryCard
            index="03/04"
            label="Average Study Session"
            value={formatDuration(analytics.sessions.averageSeconds)}
            subtext={`${analytics.sessions.count} recorded session${analytics.sessions.count === 1 ? '' : 's'}`}
            icon={Clock3}
            accent="purple"
          />
          <SummaryCard
            index="04/04"
            label="Longest Study Session"
            value={formatDuration(analytics.sessions.longestSeconds)}
            subtext="Qualifying active intervals"
            icon={Activity}
            accent="ink"
          />
        </section>

        <section aria-label="Task and library progress" className="grid gap-4 md:grid-cols-2">
          <ArchCard className="flex items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
                <CheckSquare size={18} />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)]">Tasks completed</h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">Completed tasks out of all saved tasks</p>
              </div>
            </div>
            <p className="shrink-0 text-xl font-extrabold tabular-nums text-[var(--text-primary)]">
              {analytics.tasks.completed}<span className="text-sm font-semibold text-[var(--text-secondary)]"> / {analytics.tasks.total}</span>
            </p>
          </ArchCard>

          <ArchCard className="flex items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
                <Library size={18} />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)]">Average library progress</h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {analytics.library.completedResources} of {analytics.library.totalResources} resources completed
                </p>
              </div>
            </div>
            <p className="shrink-0 text-xl font-extrabold tabular-nums text-[var(--text-primary)]">
              {Math.round(analytics.library.averageProgressPercent)}%
            </p>
          </ArchCard>
        </section>
      </div>
    </PageLayout>
  );
}
