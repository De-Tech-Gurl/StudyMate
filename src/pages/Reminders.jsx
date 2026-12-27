import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CalendarClock,
  CheckCheck,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import PageLayout from '../components/layout/PageLayout.jsx';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import { useApp } from '../hooks/useApp.js';
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
} from '../services/reminderService.js';
import { formatShortDate } from '../utils/progress.js';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'due', label: 'Due Now' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'milestone', label: 'Milestones' },
  { value: 'dismissed', label: 'Dismissed' },
];

const typeMeta = {
  upcoming: { label: 'Upcoming', tone: 'lavender', icon: CalendarClock },
  due: { label: 'Due Now', tone: 'purple', icon: BellRing },
  overdue: { label: 'Overdue', tone: 'orange', icon: AlertTriangle },
  milestone: { label: 'Milestone', tone: 'lavender', icon: Sparkles },
};

export default function Reminders() {
  const {
    notifications,
    runReminderCheck,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    removeNotification,
  } = useApp();

  const [filter, setFilter] = useState('all');
  const [permission, setPermission] = useState(getBrowserNotificationPermission);
  const [checkFeedback, setCheckFeedback] = useState('');

  const filtered = notifications.filter((item) => {
    if (filter === 'dismissed') return item.dismissed;
    if (filter === 'all') return !item.dismissed;
    return !item.dismissed && item.type === filter;
  });

  const unreadCount = notifications.filter((n) => !n.readAt && !n.dismissed).length;

  async function handleRequestPermission() {
    const result = await requestBrowserNotificationPermission();
    setPermission(result);
  }

  async function handleRunCheck() {
    const created = await runReminderCheck();
    setCheckFeedback(
      created > 0
        ? `Generated ${created} new reminder${created === 1 ? '' : 's'}.`
        : 'All caught up — no new reminders due right now.',
    );
    window.setTimeout(() => setCheckFeedback(''), 3500);
  }

  return (
    <PageLayout title="Reminders" eyebrow="Focus & Insights · Alerts">
      <div className="space-y-6">
        {/* Browser notification opt-in card */}
        <ArchCard tone="lavender" hairlines dotColor="var(--primary-purple)" className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[var(--primary-purple)]">
              <Bell size={20} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Smart In-App &amp; Browser Reminders
                </h2>
                <MonoBadge tone={permission === 'granted' ? 'orange' : 'outline'}>
                  Browser: {permission}
                </MonoBadge>
              </div>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--text-primary)]/70">
                StudyMate checks active schedules while the app is open (every 30 seconds) and flags overdue target dates. Reminders while the browser is fully closed require a backend push server.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {permission === 'default' && (
              <button
                type="button"
                onClick={handleRequestPermission}
                className="h-9 cursor-pointer rounded-full bg-[var(--primary-purple)] px-4 text-xs font-semibold text-white hover:bg-[var(--text-primary)]"
              >
                Enable Browser Alerts
              </button>
            )}
            <button
              type="button"
              onClick={handleRunCheck}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--soft-lavender)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--pale-lavender)]"
            >
              <RefreshCw size={13} />
              Check Now
            </button>
          </div>
        </ArchCard>

        {checkFeedback && (
          <div role="status" className="inline-flex items-center gap-2 rounded-full bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-white">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-orange)]" />
            {checkFeedback}
          </div>
        )}

        {/* Filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setFilter(f.value)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  filter === f.value
                    ? 'border-[var(--primary-purple)] bg-[var(--primary-purple)] text-white'
                    : 'border-[var(--border-color)] bg-white text-[var(--text-primary)]/75 hover:border-[var(--soft-lavender)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--primary-purple)] hover:underline"
            >
              <CheckCheck size={14} />
              Mark all read ({unreadCount})
            </button>
          )}
        </div>

        {/* Notifications list */}
        {filtered.length === 0 ? (
          <ArchCard className="py-12 text-center">
            <p className="font-hand text-2xl font-semibold text-[var(--primary-purple)]">
              quiet &amp; clear
            </p>
            <p className="mt-1 text-xs text-[var(--text-primary)]/65">
              No reminders in this view right now. Add a recurring schedule to start receiving session nudges.
            </p>
            <Link
              to="/schedule"
              className="font-mono-label mt-4 inline-block text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
            >
              Go to Study Schedule →
            </Link>
          </ArchCard>
        ) : (
          <ArchCard padded={false} className="overflow-hidden">
            <ul className="divide-y divide-[var(--border-color)]">
              {filtered.map((item) => {
                const meta = typeMeta[item.type] ?? typeMeta.upcoming;
                const Icon = meta.icon;
                const unread = !item.readAt && !item.dismissed;

                return (
                  <li
                    key={item.id}
                    className={`flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5 ${
                      unread ? 'bg-[var(--pale-lavender)]/45' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                          item.type === 'overdue'
                            ? 'bg-[var(--accent-orange)]/20 text-[#9A5B09]'
                            : item.type === 'due'
                              ? 'bg-[var(--primary-purple)] text-white'
                              : 'bg-[var(--pale-lavender)] text-[var(--primary-purple)]'
                        }`}
                      >
                        <Icon size={17} />
                      </span>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <MonoBadge tone={meta.tone} dot={unread}>
                            {meta.label}
                          </MonoBadge>
                          <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                            {formatShortDate(item.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[var(--text-primary)]">{item.title}</p>
                        <p className="text-xs text-[var(--text-primary)]/70">{item.message}</p>
                        {item.resourceId && (
                          <Link
                            to={`/tracker?resource=${item.resourceId}`}
                            className="font-mono-label inline-block pt-0.5 text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
                          >
                            Open in Reading Tracker →
                          </Link>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 pl-13 sm:pl-0">
                      {unread && (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(item.id)}
                          className="h-8 cursor-pointer rounded-full border border-[var(--border-color)] bg-white px-3 text-[11px] font-semibold text-[var(--primary-purple)] hover:bg-[var(--pale-lavender)]"
                        >
                          Mark read
                        </button>
                      )}
                      {!item.dismissed && (
                        <button
                          type="button"
                          onClick={() => dismissNotification(item.id)}
                          title="Dismiss reminder"
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)]/70 hover:bg-[var(--pale-lavender)]"
                        >
                          <X size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeNotification(item.id)}
                        title="Delete reminder"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)]/60 hover:border-[#9A5B09] hover:bg-[var(--accent-orange)]/15 hover:text-[#9A5B09]"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </ArchCard>
        )}
      </div>
    </PageLayout>
  );
}
