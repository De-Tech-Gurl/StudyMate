import { useState } from 'react';
import { BookOpenCheck, CheckCircle2 } from 'lucide-react';
import ArchCard from '../ui/ArchCard.jsx';
import MonoBadge from '../ui/MonoBadge.jsx';
import { getProgressStats } from '../../utils/progress.js';

function getTodayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export default function ReadingLogForm({
  resources = [],
  defaultResourceId = '',
  onLogSaved,
  onResourceSelectionChange,
  compact = false,
}) {
  const initialId =
    (defaultResourceId && resources.some((r) => r.id === defaultResourceId)
      ? defaultResourceId
      : resources.find((r) => r.status === 'active')?.id || resources[0]?.id) || '';

  const [selectedId, setSelectedId] = useState(initialId);
  const [prevDefaultId, setPrevDefaultId] = useState(defaultResourceId);
  if (defaultResourceId && defaultResourceId !== prevDefaultId && resources.some((r) => r.id === defaultResourceId)) {
    setPrevDefaultId(defaultResourceId);
    setSelectedId(defaultResourceId);
  }

  const activeResource = resources.find((r) => r.id === selectedId) || resources[0] || null;
  const startUnit = activeResource?.currentUnit ?? 0;

  const [endUnit, setEndUnit] = useState('');
  const [date, setDate] = useState(getTodayIso);
  const [durationMinutes, setDurationMinutes] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [justLogged, setJustLogged] = useState('');

  if (!activeResource) {
    return null;
  }

  const unitLabel = activeResource.progressUnit === 'chapters' ? 'chapters' : 'pages';
  const unitSingular = activeResource.progressUnit === 'chapters' ? 'chapter' : 'page';
  const parsedEnd = endUnit === '' ? null : Number(endUnit);
  const validPreview =
    parsedEnd !== null &&
    Number.isInteger(parsedEnd) &&
    parsedEnd >= startUnit &&
    parsedEnd <= activeResource.totalUnits;

  const beforeStats = getProgressStats(startUnit, activeResource.totalUnits);
  const afterStats = validPreview
    ? getProgressStats(parsedEnd, activeResource.totalUnits)
    : null;
  const delta = validPreview ? parsedEnd - startUnit : 0;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setJustLogged('');

    if (endUnit === '' || !Number.isInteger(Number(endUnit))) {
      setError(`Enter a whole ${unitSingular} number you finished on.`);
      return;
    }

    const numericEnd = Number(endUnit);
    if (numericEnd < startUnit) {
      setError(`End ${unitSingular} must be at least ${startUnit} (your saved position).`);
      return;
    }
    if (numericEnd > activeResource.totalUnits) {
      setError(`Cannot exceed total ${activeResource.totalUnits} ${unitLabel}.`);
      return;
    }

    setSaving(true);
    try {
      const result = await onLogSaved({
        resourceId: activeResource.id,
        date,
        startUnit,
        endUnit: numericEnd,
        durationMinutes: durationMinutes === '' ? 0 : Number(durationMinutes),
        notes,
      });

      const loggedDelta = result.log.unitsCompleted;
      const doneText =
        result.resource.status === 'completed'
          ? ` Finished “${result.resource.title}” — 100% complete!`
          : ` Logged +${loggedDelta} ${unitLabel} on “${result.resource.title}”.`;

      setJustLogged(doneText);
      setEndUnit('');
      setDurationMinutes('');
      setNotes('');
    } catch (err) {
      setError(err.message || 'Could not save reading log.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ArchCard hairlines dotColor="var(--primary-purple)" className={compact ? 'p-5' : 'p-5 sm:p-6'}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
            <BookOpenCheck size={17} />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Log Reading Session
            </h2>
            <p className="font-mono-label text-[10px] text-[var(--text-secondary)]">
              Updates progress &amp; resume spot automatically
            </p>
          </div>
        </div>

        <MonoBadge tone="lavender">
          At {unitSingular} {startUnit} / {activeResource.totalUnits}
        </MonoBadge>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 border-t border-[var(--border-color)] pt-4">
        {!defaultResourceId && (
          <div>
            <label
              htmlFor="log-resource"
              className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
            >
              Resource
            </label>
            <select
              id="log-resource"
              value={activeResource.id}
              onChange={(e) => {
                setSelectedId(e.target.value);
                onResourceSelectionChange?.(e.target.value);
                setEndUnit('');
                setError('');
                setJustLogged('');
              }}
              className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
            >
              {resources.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} ({item.currentUnit}/{item.totalUnits}{' '}
                  {item.progressUnit === 'chapters' ? 'ch' : 'p'})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid gap-3.5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="log-end-unit"
              className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
            >
              Last {unitSingular} read *
            </label>
            <input
              id="log-end-unit"
              type="number"
              min={startUnit}
              max={activeResource.totalUnits}
              step="1"
              value={endUnit}
              onChange={(e) => {
                setEndUnit(e.target.value);
                if (error) setError('');
              }}
              placeholder={`e.g., ${Math.min(activeResource.totalUnits, startUnit + 15)}`}
              className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="log-date"
              className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
            >
              Date
            </label>
            <input
              id="log-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="log-duration"
              className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
            >
              Duration (mins)
            </label>
            <input
              id="log-duration"
              type="number"
              min="0"
              step="1"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              placeholder="Optional"
              className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {afterStats && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--soft-lavender)] bg-[var(--pale-lavender)]/60 px-3.5 py-2.5 text-xs">
            <span className="font-medium text-[var(--text-primary)]">
              <span className="font-mono font-bold text-[var(--primary-purple)]">+{delta}</span>{' '}
              {unitLabel} · {beforeStats.percentage}% →{' '}
              <span className="font-mono font-bold text-[var(--text-primary)]">
                {afterStats.percentage}%
              </span>
            </span>
            <MonoBadge tone={afterStats.isCompleted ? 'orange' : 'lavender'}>
              {afterStats.isCompleted ? 'Milestone: 100% Done' : `${afterStats.remaining} left`}
            </MonoBadge>
          </div>
        )}

        <div>
          <label
            htmlFor="log-notes"
            className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
          >
            Session Notes / Summary
          </label>
          <textarea
            id="log-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key takeaways, confusing concepts, or where to focus next..."
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
          />
        </div>

        {error && <p className="text-xs font-medium text-[#9A5B09]">{error}</p>}

        {justLogged && (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--soft-lavender)] bg-[var(--pale-lavender)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)]">
            <CheckCircle2 size={15} className="shrink-0 text-[var(--primary-purple)]" />
            {justLogged}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="h-10 cursor-pointer rounded-full bg-[var(--primary-purple)] px-6 text-xs font-semibold text-white transition-colors hover:bg-[var(--text-primary)] disabled:opacity-60"
          >
            {saving ? 'Saving Log...' : 'Save Reading Log'}
          </button>
        </div>
      </form>
    </ArchCard>
  );
}
