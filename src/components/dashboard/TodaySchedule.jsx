import { Link } from 'react-router-dom';
import { CalendarDays, ArrowUpRight } from 'lucide-react';
import ArchCard from '../ui/ArchCard.jsx';
import MonoBadge from '../ui/MonoBadge.jsx';
import { useApp } from '../../hooks/useApp.js';
import {
  formatTimeLabel,
  isScheduleActiveOnDate,
  timeToMinutes,
} from '../../utils/dateTime.js';

export default function TodaySchedule() {
  const { schedules, resources } = useApp();
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const resourceMap = new Map(resources.map((r) => [r.id, r]));

  const todaySessions = schedules.filter((sch) => isScheduleActiveOnDate(sch, now));

  return (
    <ArchCard hairlines dotColor="var(--primary-purple)" className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
            <CalendarDays size={17} />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Today&apos;s Schedule
            </h2>
            <p className="font-mono-label text-[10px] text-[var(--text-secondary)]">
              {todaySessions.length} session{todaySessions.length === 1 ? '' : 's'} planned today
            </p>
          </div>
        </div>

        <Link
          to="/schedule"
          className="font-mono-label inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
        >
          Schedule
          <ArrowUpRight size={12} />
        </Link>
      </div>

      {todaySessions.length === 0 ? (
        <div className="border-t border-[var(--border-color)] py-6 text-center">
          <p className="text-xs font-medium text-[var(--text-primary)]/70">
            No study sessions scheduled for today.
          </p>
          <Link
            to="/schedule"
            className="font-mono-label mt-2 inline-block text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
          >
            Plan a session →
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-color)] border-t border-[var(--border-color)]">
          {todaySessions.map((session) => {
            const resource = resourceMap.get(session.resourceId);
            const startM = timeToMinutes(session.startTime);
            const endM = timeToMinutes(session.endTime);
            const isNow = nowMinutes >= startM && nowMinutes <= endM;
            const isPast = nowMinutes > endM;
            const unitLabel = resource?.progressUnit === 'chapters' ? 'chapters' : 'pages';

            return (
              <li
                key={session.id}
                className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-2 h-1.5 w-1.5 shrink-0 ${
                      isNow ? 'bg-[var(--accent-orange)]' : 'bg-[var(--text-primary)]'
                    }`}
                  />
                  <div>
                    <p className="font-mono text-[11px] font-semibold text-[var(--primary-purple)]">
                      {formatTimeLabel(session.startTime)} – {formatTimeLabel(session.endTime)}
                    </p>
                    <Link
                      to={resource ? `/tracker?resource=${resource.id}` : '/schedule'}
                      className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--primary-purple)]"
                    >
                      {resource?.title || 'Study Resource'}
                    </Link>
                    <p className="text-xs text-[var(--text-primary)]/65">
                      Target: {session.targetUnits} {unitLabel}
                    </p>
                  </div>
                </div>

                <div className="pl-4 sm:pl-0">
                  <MonoBadge tone={isNow ? 'orange' : isPast ? 'outline' : 'lavender'}>
                    {isNow ? 'Due Now' : isPast ? 'Earlier' : 'Upcoming'}
                  </MonoBadge>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </ArchCard>
  );
}
