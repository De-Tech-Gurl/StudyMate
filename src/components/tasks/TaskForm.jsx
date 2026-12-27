import { useState } from 'react';
import ArchCard from '../ui/ArchCard.jsx';

const PRIORITIES = ['low', 'medium', 'high'];

export default function TaskForm({ task = null, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    category: task?.category || 'General',
    priority: task?.priority || 'medium',
    dueDate: task?.dueDate || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.title.trim()) {
      setError('Enter a task title.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        ...form,
        category: form.category.trim() || 'General',
      });
    } catch (saveError) {
      setError(saveError.message || 'Could not save this task.');
      setSaving(false);
    }
  }

  return (
    <ArchCard hairlines dotColor="var(--primary-purple)" className="p-5 sm:p-6">
      <div className="mb-5">
        <p className="font-mono-label text-[10px] font-medium text-[var(--primary-purple)]">
          {task ? 'Update task' : 'New task'}
        </p>
        <h2 className="mt-1 text-lg font-extrabold text-[var(--text-primary)]">
          {task ? 'Edit assignment' : 'Add an academic task'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="task-title" className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70">
            Task title *
          </label>
          <input
            id="task-title"
            autoFocus
            maxLength={120}
            value={form.title}
            onChange={(event) => updateField('title', event.target.value)}
            placeholder="e.g., Finish biology lab report"
            required
            className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="task-due-date" className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70">
              Due date
            </label>
            <input
              id="task-due-date"
              type="date"
              value={form.dueDate}
              onChange={(event) => updateField('dueDate', event.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3 text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="task-priority" className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70">
              Priority
            </label>
            <select
              id="task-priority"
              value={form.priority}
              onChange={(event) => updateField('priority', event.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3 text-sm capitalize text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-category" className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70">
              Category
            </label>
            <input
              id="task-category"
              maxLength={40}
              value={form.category}
              onChange={(event) => updateField('category', event.target.value)}
              placeholder="Coursework"
              className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="task-description" className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70">
            Details
          </label>
          <textarea
            id="task-description"
            rows={3}
            maxLength={1000}
            value={form.description}
            onChange={(event) => updateField('description', event.target.value)}
            placeholder="Add instructions, subtasks, or notes..."
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
          />
        </div>

        {error && <p role="alert" className="text-xs font-medium text-[#9A5B09]">{error}</p>}

        <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--border-color)] pt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="h-10 cursor-pointer rounded-full border border-[var(--border-color)] bg-white px-5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--pale-lavender)] disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-10 cursor-pointer rounded-full bg-[var(--primary-purple)] px-5 text-xs font-semibold text-white hover:bg-[var(--text-primary)] disabled:opacity-60"
          >
            {saving ? 'Saving…' : task ? 'Save changes' : 'Add task'}
          </button>
        </div>
      </form>
    </ArchCard>
  );
}
