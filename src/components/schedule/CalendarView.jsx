import { Link } from 'react-router-dom';
import ArchCard from '../ui/ArchCard.jsx';
import {
  formatTimeLabel,
  getCurrentWeekDays,
  isScheduleActiveOnDate,
} from '../../utils/dateTime.js';

export default function CalendarView({ schedules = [], resources = [] }) {
  const weekDays = getCurrentWeekDays(new Date());
  const resourceMap = new Map(resources.map((r) => [r.id, r]));

  return (
    <ArchCard padded={false} className="overflow-hidden">
      <div className="overflow-x-auto">
        <div className="grid min-w-[780px] grid-cols-7 divide-x divide-[var(--border-color)]">
          {weekDays.map((day) => {
            const daySchedules = schedules.filter((sch) =>
              isScheduleActiveOnDate(sch, day.date),
            );

            return (
              <div
                key={day.dateKey}
                className={`flex min-h-[260px] flex-col ${
                  day.isToday ? 'bg-[var(--pale-lavender)]/45' : 'bg-white'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[var(--border-color)] px-3 py-3">
                  <span className="font-mono-label text-[10px] font-semibold text-[var(--text-primary)]/70">
                    {day.short}
                  </span>
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-bold ${
                      day.isToday
                        ? 'bg-[var(--primary-purple)] text-white'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {day.dayNumber}
                  </span>
                </div>

                <div className="flex-1 space-y-2 p-2.5">
                  {daySchedules.length === 0 ? (
                    <p className="pt-4 text-center font-mono text-[10px] text-[var(--text-secondary)]">
                      Open
                    </p>
                  ) : (
                    daySchedules.map((sch, idx) => {
                      const resource = resourceMap.get(sch.resourceId);
                      const unitAbbr = resource?.progressUnit === 'chapters' ? 'ch' : 'p';
                      const isAccent = idx % 2 === 1;

                      return (
                        <Link
                          key={sch.id}
                          to={resource ? `/tracker?resource=${resource.id}` : '/tracker'}
                          className={`block rounded-xl border p-2.5 transition-transform duration-200 ease-[var(--ease-spring)] hover:-translate-y-0.5 ${
                            isAccent
                              ? 'border-[var(--accent-orange)]/45 bg-[var(--accent-orange)]/15'
                              : 'border-[var(--soft-lavender)] bg-[var(--pale-lavender)]'
                          }`}
                        >
                          <p className="font-mono text-[10px] font-semibold text-[var(--primary-purple)]">
                            {formatTimeLabel(sch.startTime)}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs font-bold leading-snug text-[var(--text-primary)]">
                            {resource?.title || 'Study Resource'}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-[var(--text-primary)]/65">
                            {sch.targetUnits} {unitAbbr}
                          </p>
                        </Link>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ArchCard>
  );
}
