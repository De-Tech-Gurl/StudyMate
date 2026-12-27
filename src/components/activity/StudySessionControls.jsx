import { useMemo, useState } from 'react';
import { BookOpenCheck, CircleStop, PauseCircle, PlayCircle } from 'lucide-react';
import { useApp } from '../../hooks/useApp.js';
import { formatDuration } from '../../utils/activity.js';
import ArchCard from '../ui/ArchCard.jsx';
import MonoBadge from '../ui/MonoBadge.jsx';

const PAUSE_LABELS = {
  manual: 'Paused by you',
  hidden: 'Paused while the tab was away',
  inactive: 'Paused after inactivity',
  recovered: 'Recovered after interruption',
  'app-closed': 'Paused when StudyMate closed',
  'tracking-disabled': 'Paused while tracking was disabled',
};

export default function StudySessionControls({
  resources = [],
  defaultResourceId = '',
  activityLoading = false,
  onResourceSelectionChange,
}) {
  const {
    activeStudySession,
    activityPreferences,
    currentAppSession,
    activityError,
    startStudySession,
    pauseStudySession,
    resumeStudySession,
    finishStudySession,
  } = useApp();
  const eligibleResources = useMemo(
    () => resources.filter((resource) => !['completed', 'archived'].includes(resource.status)),
    [resources],
  );
  const initialResourceId =
    (defaultResourceId &&
    eligibleResources.some((resource) => resource.id === defaultResourceId)
      ? defaultResourceId
      : eligibleResources[0]?.id) || '';
  const [resourceId, setResourceId] = useState(initialResourceId);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedResourceId = eligibleResources.some(
    (resource) => resource.id === resourceId,
  )
    ? resourceId
    : eligibleResources[0]?.id || '';
  const selectedResource = eligibleResources.find(
    (resource) => resource.id === selectedResourceId,
  );
  const currentResource = resources.find(
    (resource) => resource.id === activeStudySession?.resourceId,
  );
  const isActive = activeStudySession?.status === 'active';

  async function runAction(action) {
    setSaving(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message || 'Could not update the study session.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ArchCard hairlines dotColor="var(--primary-purple)" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
            <BookOpenCheck size={17} />
          </span>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">Study Session</h2>
            <p className="font-mono-label text-[10px] text-[var(--text-secondary)]">
              Start explicitly to count active study time
            </p>
          </div>
        </div>
        {activeStudySession && (
          <MonoBadge tone={isActive ? 'orange' : 'lavender'} dot>
            {isActive
              ? 'Active'
              : PAUSE_LABELS[activeStudySession.pauseReason] || 'Paused'}
          </MonoBadge>
        )}
      </div>

      <p className="text-xs leading-relaxed text-[var(--text-primary)]/65">
        Active time counts only while this tab is visible and before the{' '}
        {Math.round(activityPreferences.inactivityThresholdSeconds / 60)}-minute inactivity
        threshold. Page visibility and interaction estimate engagement; they cannot confirm
        attention.
      </p>

      {activeStudySession ? (
        <div className="flex flex-col justify-between gap-3 border-t border-[var(--border-color)] pt-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {currentResource?.title || activeStudySession.resourceTitle || 'Study resource'}
            </p>
            <p
              className="mt-0.5 font-mono text-xs text-[var(--primary-purple)]"
              aria-live="polite"
            >
              {formatDuration(activeStudySession.activeDurationSeconds)} active
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isActive ? (
              <button
                type="button"
                onClick={() => runAction(pauseStudySession)}
                disabled={saving}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--pale-lavender)] disabled:opacity-60"
              >
                <PauseCircle size={14} />
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={() => runAction(resumeStudySession)}
                disabled={saving || !activityPreferences.enabled}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--primary-purple)] px-4 text-xs font-semibold text-white hover:bg-[var(--text-primary)] disabled:opacity-60"
              >
                <PlayCircle size={14} />
                Resume
              </button>
            )}
            <button
              type="button"
              onClick={() => runAction(finishStudySession)}
              disabled={saving}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-orange)] hover:text-[#9A5B09] disabled:opacity-60"
            >
              <CircleStop size={14} />
              Finish
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 border-t border-[var(--border-color)] pt-4 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="study-session-resource"
              className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
            >
              Resource
            </label>
            <select
              id="study-session-resource"
              value={selectedResourceId}
              onChange={(event) => {
                setResourceId(event.target.value);
                onResourceSelectionChange?.(event.target.value);
              }}
              disabled={!activityPreferences.enabled || eligibleResources.length === 0}
              className="h-10 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3 text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none disabled:opacity-60"
            >
              {eligibleResources.length === 0 ? (
                <option value="">No active resources</option>
              ) : (
                eligibleResources.map((resource) => (
                  <option key={resource.id} value={resource.id}>
                    {resource.title}
                  </option>
                ))
              )}
            </select>
          </div>
          <button
            type="button"
            onClick={() => {
              if (selectedResource) {
                runAction(() =>
                  startStudySession(selectedResource.id, selectedResource.title),
                );
              }
            }}
            disabled={
              saving ||
              activityLoading ||
              !currentAppSession ||
              !activityPreferences.enabled ||
              !selectedResource
            }
            className="h-10 cursor-pointer rounded-full bg-[var(--primary-purple)] px-5 text-xs font-semibold text-white hover:bg-[var(--text-primary)] disabled:opacity-60"
          >
            Start Studying
          </button>
        </div>
      )}

      {!activityPreferences.enabled && (
        <p className="text-xs font-medium text-[#9A5B09]">
          Activity tracking is paused in Settings.
        </p>
      )}
      {activityError && (
        <p role="alert" className="text-xs font-medium text-[#9A5B09]">
          {activityError}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-[#9A5B09]">
          {error}
        </p>
      )}
    </ArchCard>
  );
}
