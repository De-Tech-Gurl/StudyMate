import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  ClipboardList,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../hooks/useApp.js';
import { getLocalDateKey } from '../utils/dateTime.js';
import { getTaskStatus, sortTasksByDeadline } from '../utils/tasks.js';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import PageLayout from '../components/layout/PageLayout.jsx';
import SummaryCard from '../components/dashboard/SummaryCard.jsx';
import TaskForm from '../components/tasks/TaskForm.jsx';
import JsonPlaceholderDemo from '../components/tasks/JsonPlaceholderDemo.jsx';

const STATUS_FILTERS = [
  { value: 'open', label: 'Open' },
  { value: 'all', label: 'All tasks' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
];

function formatDueDate(dateKey) {
  if (!dateKey) return 'No due date';
  const date = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  }).format(date);
}

function TaskDeleteDialog({ task, onCancel, onConfirm, deleting }) {
  if (!task) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--text-primary)]/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-task-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-color)] bg-white p-6 shadow-xl">
        <p className="font-mono-label text-[10px] font-semibold text-[#9A5B09]">Remove task</p>
        <h2 id="delete-task-title" className="mt-2 text-lg font-extrabold text-[var(--text-primary)]">
          Delete “{task.title}”?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          This permanently removes the task from this browser.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="h-10 cursor-pointer rounded-full border border-[var(--border-color)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--pale-lavender)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="h-10 cursor-pointer rounded-full bg-[#9A5B09] px-4 text-xs font-semibold text-white hover:bg-[var(--text-primary)] disabled:opacity-60"
          >
            {deleting ? 'Deleting…' : 'Delete task'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Tasks() {
  const { tasks, isLibraryLoading, addTask, updateTask, setTaskCompleted, removeTask } = useApp();
  const today = getLocalDateKey();
  const [filter, setFilter] = useState('open');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [editingTask, setEditingTask] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionError, setActionError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const orderedTasks = useMemo(() => sortTasksByDeadline(tasks, today), [tasks, today]);
  const openCount = tasks.filter((task) => getTaskStatus(task, today) !== 'completed').length;
  const overdueCount = tasks.filter((task) => getTaskStatus(task, today) === 'overdue').length;
  const completedCount = tasks.length - openCount;
  const filteredTasks = orderedTasks.filter((task) => {
    const status = getTaskStatus(task, today);
    if (filter === 'open' && status === 'completed') return false;
    if (filter !== 'all' && filter !== 'open' && status !== filter) return false;
    return priorityFilter === 'all' || task.priority === priorityFilter;
  });

  async function saveTask(data) {
    if (editingTask) {
      await updateTask(editingTask.id, data);
    } else {
      await addTask(data);
    }
    setEditingTask(null);
    setFormOpen(false);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError('');
    try {
      await removeTask(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      setActionError(error.message || 'Could not delete the task.');
    } finally {
      setDeleting(false);
    }
  }

  function beginEdit(task) {
    setEditingTask(task);
    setFormOpen(true);
    setActionError('');
  }

  return (
    <PageLayout title="Tasks" eyebrow="Workspace · Assignments">
      <div className="space-y-6">
        <ArchCard tone="lavender" hairlines dotColor="var(--primary-purple)" className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-hand text-2xl font-semibold text-[var(--primary-purple)]">Make room for focused work</p>
            <h2 className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">Your academic task list</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--text-primary)]/70">
              Keep coursework, deadlines, and priorities organized. Tasks are saved locally in this browser.
            </p>
          </div>
          {!formOpen && (
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setFormOpen(true);
              }}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--primary-purple)] px-5 text-xs font-semibold text-white hover:bg-[var(--text-primary)]"
            >
              <Plus size={15} />
              Add task
            </button>
          )}
        </ArchCard>

        <section aria-label="Task summary" className="grid gap-4 sm:grid-cols-3">
          <SummaryCard index="01/03" label="Open Tasks" value={String(openCount)} subtext="Pending and overdue" icon={ClipboardList} accent="purple" />
          <SummaryCard index="02/03" label="Overdue" value={String(overdueCount)} subtext="Needs attention" icon={AlertTriangle} accent="orange" />
          <SummaryCard index="03/03" label="Completed" value={String(completedCount)} subtext="Finished tasks" icon={CheckCircle2} accent="ink" />
        </section>

        {formOpen && (
          <TaskForm
            key={editingTask?.id || 'new-task'}
            task={editingTask}
            onSave={saveTask}
            onCancel={() => {
              setEditingTask(null);
              setFormOpen(false);
            }}
          />
        )}

        <ArchCard className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-color)] pb-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Assignments &amp; coursework</h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {filteredTasks.length} task{filteredTasks.length === 1 ? '' : 's'} shown
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="task-status-filter">Filter tasks by status</label>
              <select
                id="task-status-filter"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                className="h-9 rounded-full border border-[var(--border-color)] bg-white px-3 text-xs text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:outline-none"
              >
                {STATUS_FILTERS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
              <label className="sr-only" htmlFor="task-priority-filter">Filter tasks by priority</label>
              <select
                id="task-priority-filter"
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}
                className="h-9 rounded-full border border-[var(--border-color)] bg-white px-3 text-xs capitalize text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:outline-none"
              >
                <option value="all">All priorities</option>
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
            </div>
          </div>

          {actionError && <p role="alert" className="text-xs font-medium text-[#9A5B09]">{actionError}</p>}

          {isLibraryLoading ? (
            <div className="animate-sm-skeleton h-32 rounded-xl bg-[var(--pale-lavender)]" />
          ) : filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-color)] bg-[var(--pale-lavender)]/30 px-5 py-12 text-center">
              <ClipboardList size={25} className="mx-auto text-[var(--primary-purple)]" />
              <h3 className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                {tasks.length === 0 ? 'No tasks yet' : 'No tasks match these filters'}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {tasks.length === 0 ? 'Add an assignment or study goal to get started.' : 'Try a different status or priority filter.'}
              </p>
              {tasks.length === 0 && !formOpen && (
                <button
                  type="button"
                  onClick={() => setFormOpen(true)}
                  className="mt-4 inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[var(--primary-purple)] px-4 text-xs font-semibold text-white hover:bg-[var(--text-primary)]"
                >
                  <Plus size={14} /> Create your first task
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-color)]">
              {filteredTasks.map((task) => {
                const status = getTaskStatus(task, today);
                const completed = status === 'completed';
                return (
                  <li key={task.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
                    <button
                      type="button"
                      onClick={() => setTaskCompleted(task.id, !completed).catch((error) => setActionError(error.message || 'Could not update task status.'))}
                      aria-label={completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
                      className={`mt-0.5 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                        completed
                          ? 'border-[var(--primary-purple)] bg-[var(--primary-purple)] text-white'
                          : 'border-[var(--border-color)] bg-white text-transparent hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]'
                      }`}
                    >
                      {completed ? <Check size={14} /> : <Circle size={14} />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`text-sm font-bold ${completed ? 'text-[var(--text-secondary)] line-through' : 'text-[var(--text-primary)]'}`}>
                          {task.title}
                        </h3>
                        <MonoBadge tone={status === 'overdue' ? 'orange' : task.priority === 'high' ? 'orange' : 'lavender'}>
                          {status === 'overdue' ? 'Overdue' : `${task.priority} priority`}
                        </MonoBadge>
                      </div>
                      {task.description && (
                        <p className="mt-1 max-w-3xl whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-primary)]/70">
                          {task.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={12} />
                          {task.dueDate ? `${status === 'overdue' ? 'Was due' : 'Due'} ${formatDueDate(task.dueDate)}` : 'No due date'}
                        </span>
                        <span>{task.category || 'General'}</span>
                        {completed && task.completedAt && (
                          <span>Completed {formatDueDate(getLocalDateKey(new Date(task.completedAt)))}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 pl-9 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => beginEdit(task)}
                        aria-label={`Edit ${task.title}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] text-[var(--text-primary)]/70 hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(task)}
                        aria-label={`Delete ${task.title}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] text-[var(--text-primary)]/70 hover:border-[#9A5B09] hover:text-[#9A5B09]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </ArchCard>

        <JsonPlaceholderDemo />
      </div>

      <TaskDeleteDialog
        task={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        deleting={deleting}
      />
    </PageLayout>
  );
}
