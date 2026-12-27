import { useState } from 'react';
import { Activity, Clock3, Eye } from 'lucide-react';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import PageLayout from '../components/layout/PageLayout.jsx';
import { useApp } from '../hooks/useApp.js';

export default function Settings() {
  const {
    activityPreferences,
    activityError,
    updateActivityPreferences,
  } = useApp();
  const [thresholdMinutes, setThresholdMinutes] = useState(
    String(activityPreferences.inactivityThresholdSeconds / 60),
  );
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  function handleEnabledChange(enabled) {
    setError('');
    setSaved(false);
    try {
      updateActivityPreferences({ enabled });
      setSaved(true);
    } catch (err) {
      setError(err.message || 'Could not save activity preferences.');
    }
  }

  function handleSaveThreshold() {
    const minutes = Number(thresholdMinutes);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 60) {
      setError('Choose an inactivity threshold between 1 and 60 minutes.');
      setSaved(false);
      return;
    }

    setError('');
    setSaved(false);
    try {
      updateActivityPreferences({ inactivityThresholdSeconds: minutes * 60 });
      setSaved(true);
    } catch (err) {
      setError(err.message || 'Could not save activity preferences.');
    }
  }

  return (
    <PageLayout title="Settings" eyebrow="System · Preferences">
      <div className="space-y-6">
        <ArchCard tone="lavender" hairlines dotColor="var(--primary-purple)">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[var(--primary-purple)]">
              <Activity size={20} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Automatic activity tracking
                </h2>
                <MonoBadge tone={activityPreferences.enabled ? 'lavender' : 'orange'} dot>
                  {activityPreferences.enabled ? 'Enabled' : 'Paused'}
                </MonoBadge>
              </div>
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[var(--text-primary)]/70">
                App presence counts only while StudyMate is visible. Active study is counted only
                during a session you explicitly start, while visible and within the inactivity
                threshold. This estimates engagement; it cannot prove attention or comprehension.
              </p>
            </div>
          </div>
        </ArchCard>

        <ArchCard padded={false} className="divide-y divide-[var(--border-color)] overflow-hidden">
          <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 sm:px-6">
            <span>
              <span className="block text-sm font-bold text-[var(--text-primary)]">
                Enable activity tracking
              </span>
              <span className="mt-0.5 block text-xs text-[var(--text-primary)]/65">
                Turning this off closes app presence and pauses any active study session.
              </span>
            </span>
            <input
              type="checkbox"
              checked={activityPreferences.enabled}
              onChange={(event) => handleEnabledChange(event.target.checked)}
              className="h-5 w-5 shrink-0 cursor-pointer accent-[var(--primary-purple)]"
            />
          </label>

          <div className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-end sm:px-6">
            <div className="max-w-xl">
              <label
                htmlFor="activity-inactivity-threshold"
                className="block text-sm font-bold text-[var(--text-primary)]"
              >
                Inactivity pause threshold
              </label>
              <p className="mt-0.5 text-xs text-[var(--text-primary)]/65">
                Active study pauses after this long without interaction. The default is five
                minutes.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <input
                id="activity-inactivity-threshold"
                type="number"
                min="1"
                max="60"
                step="1"
                value={thresholdMinutes}
                onChange={(event) => {
                  setThresholdMinutes(event.target.value);
                  setSaved(false);
                }}
                className="h-10 w-20 rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
              <span className="text-xs text-[var(--text-secondary)]">minutes</span>
              <button
                type="button"
                onClick={handleSaveThreshold}
                className="h-10 cursor-pointer rounded-full bg-[var(--primary-purple)] px-4 text-xs font-semibold text-white hover:bg-[var(--text-primary)]"
              >
                Save
              </button>
            </div>
          </div>
        </ArchCard>

        <ArchCard className="space-y-3">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">What is recorded</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Eye size={16} className="mt-0.5 shrink-0 text-[var(--accent-orange)]" />
              <p className="text-xs leading-relaxed text-[var(--text-primary)]/70">
                Visible app presence, page visibility changes, and resource opens.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock3 size={16} className="mt-0.5 shrink-0 text-[var(--primary-purple)]" />
              <p className="text-xs leading-relaxed text-[var(--text-primary)]/70">
                Explicit study sessions and their active, paused, resumed, and recovered intervals.
              </p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Signed-in activity history is saved to your account and synced when online. Activity
            preferences are saved in this browser for this account. If the browser closes
            unexpectedly, the next launch reconciles open sessions at their last saved time.
          </p>
        </ArchCard>

        {saved && (
          <p role="status" className="text-xs font-semibold text-[var(--primary-purple)]">
            Activity preferences saved on this device.
          </p>
        )}
        {(error || activityError) && (
          <p role="alert" className="text-xs font-semibold text-[#9A5B09]">
            {error || activityError}
          </p>
        )}
      </div>
    </PageLayout>
  );
}
