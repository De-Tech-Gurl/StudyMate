import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarCheck2, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../hooks/useApp.js';
import { getLocalDateKey } from '../../utils/dateTime.js';
import { getTaskStatus, sortTasksByDeadline } from '../../utils/tasks.js';
import ArchCard from '../ui/ArchCard.jsx';
import MonoBadge from '../ui/MonoBadge.jsx';

function formatDueDate(dateKey) {
  if (!dateKey) return 'No due date';
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export default function UpcomingTasks() {
  const { tasks } = useApp();
  const today = getLocalDateKey();
  const openTasks = sortTasksByDeadline(tasks, today)
    .filter((task) => getTaskStatus(task, today) !== 'completed')
    .slice(0, 4);

  return (
    <ArchCard hairlines dotColor="var(--primary-purple)">
      <div className="flex items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
            <CalendarCheck2 size={17} />
          </span>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">Upcoming Tasks</h2>
            <p className="font-mono-label text-[10px] text-[var(--text-secondary)]">
              {tasks.filter((task) => getTaskStatus(task, today) !== 'completed').length} open
            </p>
          </div>
        </div>
        <Link
          to="/tasks"
          className="font-mono-label inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
        >
          All tasks <ArrowUpRight size={12} />
        </Link>
      </div>

      {openTasks.length === 0 ? (
        <div className="border-t border-[var(--border-color)] py-6 text-center">
          <CheckCircle2 size={20} className="mx-auto text-[var(--primary-purple)]" />
          <p className="mt-2 text-xs font-medium text-[var(--text-primary)]/70">
            {tasks.length ? 'All caught up. Your tasks are complete.' : 'No tasks yet.'}
          </p>
          <Link to="/tasks" className="font-mono-label mt-2 inline-block text-[10px] font-semibold text-[var(--primary-purple)] hover:underline">
            {tasks.length ? 'Review completed tasks' : 'Add a task →'}
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-color)] border-t border-[var(--border-color)]">
          {openTasks.map((task) => {
            const status = getTaskStatus(task, today);
            return (
              <li key={task.id} className="flex items-start justify-between gap-3 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{task.title}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                    <CalendarCheck2 size={12} />
                    {status === 'overdue' ? 'Overdue · ' : 'Due · '}
                    {formatDueDate(task.dueDate)}
                  </p>
                </div>
                <MonoBadge tone={status === 'overdue' || task.priority === 'high' ? 'orange' : 'lavender'}>
                  {status === 'overdue' ? 'Late' : task.priority}
                </MonoBadge>
              </li>
            );
          })}
        </ul>
      )}
    </ArchCard>
  );
}
