import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarDays, List, PauseCircle, Pencil, PlayCircle, Plus, Trash2 } from 'lucide-react';
import PageLayout from '../components/layout/PageLayout.jsx';
import ScheduleForm from '../components/schedule/ScheduleForm.jsx';
import CalendarView from '../components/schedule/CalendarView.jsx';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import SplitPillButton from '../components/ui/SplitPillButton.jsx';
import { useApp } from '../hooks/useApp.js';
import { formatTimeLabel, formatWeekdaysSummary } from '../utils/dateTime.js';
import { formatShortDate } from '../utils/progress.js';

export default function StudySchedule() {
  const {
    resources,
    schedules,
    isLibraryLoading,
    addSchedule,
    updateSchedule,
    toggleScheduleActive,
    removeSchedule,
  } = useApp();

  const [searchParams] = useSearchParams();
  const defaultResourceId = searchParams.get('resource') || '';

  const [view, setView] = useState('agenda');
  const [formOpen, setFormOpen] = useState(Boolean(searchParams.get('new')));
  const [editingSchedule, setEditingSchedule] = useState(null);

  const resourceMap = new Map(resources.map((r) => [r.id, r]));

  async function handleSave(data) {
    if (editingSchedule?.id) {
      await updateSchedule(editingSchedule.id, data);
    } else {
      await addSchedule(data);
    }
    setFormOpen(false);
    setEditingSchedule(null);
  }

  return (
    <PageLayout title="Study Schedule" eyebrow="Workspace · Planning">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="inline-flex self-start rounded-full border border-[var(--border-color)] bg-white p-1">
            <button
              type="button"
              onClick={() => setView('agenda')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                view === 'agenda'
                  ? 'bg-[var(--primary-purple)] text-white'
                  : 'text-[var(--text-primary)]/75 hover:text-[var(--primary-purple)]'
              }`}
            >
              <List size={14} />
              Agenda
            </button>
            <button
              type="button"
              onClick={() => setView('calendar')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                view === 'calendar'
                  ? 'bg-[var(--primary-purple)] text-white'
                  : 'text-[var(--text-primary)]/75 hover:text-[var(--primary-purple)]'
              }`}
            >
              <CalendarDays size={14} />
              Weekly Calendar
            </button>
          </div>

          {resources.length > 0 && (
            <SplitPillButton
              label="New Schedule"
              variant="purple"
              size="sm"
              onClick={() => {
                setEditingSchedule(null);
                setFormOpen(true);
              }}
            />
          )}
        </div>

        {isLibraryLoading ? (
          <div className="animate-sm-skeleton h-64 rounded-[20px] border border-[var(--border-color)] bg-white" />
        ) : resources.length === 0 ? (
          <ArchCard hairlines dotColor="var(--primary-purple)" className="px-6 py-12 text-center">
            <p className="font-hand text-2xl font-semibold text-[var(--primary-purple)]">
              first add a study resource
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">
              Schedules attach directly to your books &amp; notes
            </h2>
            <p className="mx-auto mt-2 max-w-md text-xs text-[var(--text-primary)]/70">
              Add a book, PDF, or lecture deck in My Library, then turn it into a recurring weekly reading plan here.
            </p>
            <div className="mt-6">
              <SplitPillButton label="Open Library" to="/library" variant="purple" size="md" />
            </div>
          </ArchCard>
        ) : schedules.length === 0 ? (
          <ArchCard hairlines dotColor="var(--primary-purple)" className="px-6 py-12 text-center">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
              <CalendarDays size={22} />
            </span>
            <h2 className="mt-4 text-xl font-extrabold text-[var(--text-primary)]">
              No study schedules yet
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-[var(--text-primary)]/70">
              Create your first recurring routine (e.g. Mon / Wed / Fri at 7:00 PM for 20 pages) and StudyMate will trigger gentle in-app reminders.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingSchedule(null);
                setFormOpen(true);
              }}
              className="mt-6 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[var(--primary-purple)] px-5 text-sm font-semibold text-white hover:bg-[var(--text-primary)]"
            >
              <Plus size={16} />
              Create Schedule
            </button>
          </ArchCard>
        ) : view === 'calendar' ? (
          <CalendarView schedules={schedules} resources={resources} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {schedules.map((sch) => {
              const resource = resourceMap.get(sch.resourceId);
              const unitLabel = resource?.progressUnit === 'chapters' ? 'chapters' : 'pages';

              return (
                <ArchCard
                  key={sch.id}
                  interactive
                  className={`flex flex-col gap-4 ${sch.active ? '' : 'opacity-70'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <MonoBadge tone={sch.active ? 'lavender' : 'outline'} dot>
                          {sch.active ? 'Active' : 'Paused'}
                        </MonoBadge>
                        <MonoBadge tone="orange">{formatWeekdaysSummary(sch.weekdays)}</MonoBadge>
                      </div>
                      <Link
                        to={resource ? `/library/${resource.id}` : '/library'}
                        className="mt-2.5 block truncate text-base font-bold text-[var(--text-primary)] hover:text-[var(--primary-purple)]"
                      >
                        {resource?.title || 'Study Resource'}
                      </Link>
                      <p className="mt-1 font-mono text-xs font-semibold text-[var(--primary-purple)]">
                        {formatTimeLabel(sch.startTime)} – {formatTimeLabel(sch.endTime)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--border-color)] pt-3 text-xs text-[var(--text-primary)]/70">
                    <span>
                      Target: <strong className="text-[var(--text-primary)]">{sch.targetUnits} {unitLabel}</strong>
                    </span>
                    <span>
                      Reminder:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {sch.reminderMinutesBefore > 0
                          ? `${sch.reminderMinutesBefore}m before`
                          : 'At start'}
                      </strong>
                    </span>
                    {sch.completionDate && (
                      <span>Until {formatShortDate(sch.completionDate)}</span>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--border-color)] pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleScheduleActive(sch.id)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-color)] bg-white px-3 text-xs font-semibold text-[var(--text-primary)]/80 hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]"
                      >
                        {sch.active ? <PauseCircle size={13} /> : <PlayCircle size={13} />}
                        {sch.active ? 'Pause' : 'Resume'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSchedule(sch);
                          setFormOpen(true);
                        }}
                        aria-label="Edit schedule"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)]/75 hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSchedule(sch.id)}
                        aria-label="Delete schedule"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)]/75 hover:border-[#9A5B09] hover:bg-[var(--accent-orange)]/15 hover:text-[#9A5B09]"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    {resource && (
                      <Link
                        to={`/tracker?resource=${resource.id}`}
                        className="font-mono-label text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
                      >
                        Log Session →
                      </Link>
                    )}
                  </div>
                </ArchCard>
              );
            })}
          </div>
        )}
      </div>

      {formOpen && (
        <ScheduleForm
          resources={resources}
          initialSchedule={editingSchedule}
          defaultResourceId={defaultResourceId}
          onSave={handleSave}
          onCancel={() => {
            setFormOpen(false);
            setEditingSchedule(null);
          }}
        />
      )}
    </PageLayout>
  );
}
