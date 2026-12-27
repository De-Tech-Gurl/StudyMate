import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { WEEKDAYS, timeToMinutes } from '../../utils/dateTime.js';

const PRESETS = [
  { label: 'Daily', days: [1, 2, 3, 4, 5, 6, 0] },
  { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  { label: 'Mon / Wed / Fri', days: [1, 3, 5] },
  { label: 'Tue / Thu', days: [2, 4] },
];

export default function ScheduleForm({
  resources = [],
  initialSchedule = null,
  defaultResourceId = '',
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(initialSchedule?.id);
  const firstResourceId =
    initialSchedule?.resourceId ||
    (defaultResourceId && resources.some((r) => r.id === defaultResourceId)
      ? defaultResourceId
      : resources[0]?.id || '');

  const [form, setForm] = useState({
    resourceId: firstResourceId,
    title: initialSchedule?.title || '',
    weekdays: initialSchedule?.weekdays || [1, 3, 5],
    startTime: initialSchedule?.startTime || '19:00',
    endTime: initialSchedule?.endTime || '20:00',
    targetUnits: initialSchedule?.targetUnits ?? 20,
    reminderMinutesBefore: initialSchedule?.reminderMinutesBefore ?? 10,
    completionDate: initialSchedule?.completionDate || '',
    active: initialSchedule?.active !== undefined ? initialSchedule.active : true,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    function handleEsc(event) {
      if (event.key === 'Escape') onCancel();
    }
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [onCancel]);

  const selectedResource = resources.find((r) => r.id === form.resourceId);
  const unitLabel = selectedResource?.progressUnit === 'chapters' ? 'chapters' : 'pages';

  function toggleDay(dayValue) {
    setForm((prev) => {
      const exists = prev.weekdays.includes(dayValue);
      return {
        ...prev,
        weekdays: exists
          ? prev.weekdays.filter((d) => d !== dayValue)
          : [...prev.weekdays, dayValue],
      };
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.resourceId) {
      setError('Select a resource for this study schedule.');
      return;
    }
    if (form.weekdays.length === 0) {
      setError('Pick at least one study day.');
      return;
    }
    if (timeToMinutes(form.endTime) <= timeToMinutes(form.startTime)) {
      setError('End time must be after start time.');
      return;
    }
    if (!Number.isInteger(Number(form.targetUnits)) || Number(form.targetUnits) < 1) {
      setError(`Enter a valid target (${unitLabel} per session).`);
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        ...form,
        createdAt: initialSchedule?.createdAt,
      });
    } catch (err) {
      setError(err.message || 'Could not save schedule.');
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-form-title"
    >
      <button
        type="button"
        aria-label="Close modal"
        onClick={onCancel}
        className="fixed inset-0 cursor-pointer bg-[var(--text-primary)]/40 backdrop-blur-[2px]"
      />

      <div className="animate-sm-fade-up relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[24px] border border-[var(--border-color)] bg-white shadow-[0_24px_60px_-24px_rgba(47,41,57,0.4)]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-color)] bg-white/95 px-6 py-4 backdrop-blur-md">
          <div>
            <p className="font-mono-label text-[10px] text-[var(--primary-purple)]">
              {isEditing ? 'Edit Schedule' : 'New Schedule'}
            </p>
            <h2
              id="schedule-form-title"
              className="text-lg font-extrabold tracking-[-0.02em] text-[var(--text-primary)]"
            >
              {isEditing ? 'Update study routine' : 'Plan recurring study session'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close schedule form"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--pale-lavender)]"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label
              htmlFor="sch-resource"
              className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
            >
              Resource *
            </label>
            <select
              id="sch-resource"
              value={form.resourceId}
              onChange={(e) => setForm((prev) => ({ ...prev, resourceId: e.target.value }))}
              className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
            >
              {resources.map((res) => (
                <option key={res.id} value={res.id}>
                  {res.title} ({res.totalUnits} {res.progressUnit})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-label text-[10px] font-medium text-[var(--text-primary)]/70">
                Study Days *
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, weekdays: preset.days }))}
                    className="cursor-pointer rounded-full border border-[var(--border-color)] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[var(--primary-purple)] hover:bg-[var(--pale-lavender)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map((day) => {
                const selected = form.weekdays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    aria-pressed={selected}
                    className={`h-10 cursor-pointer rounded-xl border font-mono text-[11px] font-semibold transition-all duration-200 ease-[var(--ease-spring)] ${
                      selected
                        ? 'border-[var(--primary-purple)] bg-[var(--primary-purple)] text-white'
                        : 'border-[var(--border-color)] bg-[var(--pale-lavender)]/35 text-[var(--text-primary)]/80 hover:border-[var(--soft-lavender)]'
                    }`}
                  >
                    {day.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sch-start"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Start Time *
              </label>
              <input
                id="sch-start"
                type="time"
                value={form.startTime}
                onChange={(e) => setForm((prev) => ({ ...prev, startTime: e.target.value }))}
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sch-end"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                End Time *
              </label>
              <input
                id="sch-end"
                type="time"
                value={form.endTime}
                onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sch-target"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Target {unitLabel} / session *
              </label>
              <input
                id="sch-target"
                type="number"
                min="1"
                step="1"
                value={form.targetUnits}
                onChange={(e) => setForm((prev) => ({ ...prev, targetUnits: e.target.value }))}
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sch-remind"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Remind Before (mins)
              </label>
              <select
                id="sch-remind"
                value={form.reminderMinutesBefore}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, reminderMinutesBefore: Number(e.target.value) }))
                }
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              >
                <option value={0}>At start time only</option>
                <option value={5}>5 minutes before</option>
                <option value={10}>10 minutes before</option>
                <option value={15}>15 minutes before</option>
                <option value={30}>30 minutes before</option>
                <option value={60}>1 hour before</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="sch-date"
              className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
            >
              Optional End / Completion Date
            </label>
            <input
              id="sch-date"
              type="date"
              value={form.completionDate}
              onChange={(e) => setForm((prev) => ({ ...prev, completionDate: e.target.value }))}
              className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-[#9A5B09]">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-color)] pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="h-10 cursor-pointer rounded-full border border-[var(--border-color)] bg-white px-5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--pale-lavender)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 cursor-pointer rounded-full bg-[var(--primary-purple)] px-6 text-xs font-semibold text-white transition-colors hover:bg-[var(--text-primary)] disabled:opacity-60"
            >
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
