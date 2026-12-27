import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  PauseCircle,
  Pencil,
  PlayCircle,
  Trash2,
} from 'lucide-react';
import PageLayout from '../components/layout/PageLayout.jsx';
import ResourceForm from '../components/library/ResourceForm.jsx';
import ReadingLogForm from '../components/tracker/ReadingLogForm.jsx';
import ReadingHistoryList from '../components/tracker/ReadingHistoryList.jsx';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import SplitPillButton from '../components/ui/SplitPillButton.jsx';
import { useApp } from '../hooks/useApp.js';
import { lookupOpenLibraryPreview } from '../services/api.js';
import { formatTimeLabel, formatWeekdaysSummary } from '../utils/dateTime.js';
import { getArchiveReaderUrl } from '../utils/openLibraryPreview.js';
import { formatFileSize, formatShortDate, getProgressStats } from '../utils/progress.js';

export default function ResourceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    resources,
    readingLogs,
    schedules,
    isLibraryLoading,
    updateResource,
    setResourceStatus,
    removeResource,
    logReadingSession,
    removeReadingLog,
    getResourceFile,
  } = useApp();

  const resource = resources.find((item) => item.id === id) || null;
  const resourceLogs = readingLogs.filter((log) => log.resourceId === id);
  const resourceSchedules = schedules.filter((sch) => sch.resourceId === id);

  const [editOpen, setEditOpen] = useState(false);
  const [fileUrl, setFileUrl] = useState('');
  const [fileMime, setFileMime] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [fileError, setFileError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [onlinePreview, setOnlinePreview] = useState({
    key: '',
    status: 'idle',
    data: null,
    error: '',
  });
  const [onlinePreviewShownFor, setOnlinePreviewShownFor] = useState('');
  const [previewRetry, setPreviewRetry] = useState(0);

  const fileBlobRef = resource?.fileBlobRef || null;
  const openLibraryWorkId = typeof resource?.externalId === 'string' &&
    resource.externalId.startsWith('openlibrary:')
    ? resource.externalId.slice('openlibrary:'.length)
    : '';
  const onlineIsbnsKey = JSON.stringify(resource?.isbns || []);
  const onlinePreviewKey = `${openLibraryWorkId}:${onlineIsbnsKey}`;

  useEffect(() => {
    if (!fileBlobRef) {
      return undefined;
    }

    let objectUrl = '';
    let cancelled = false;

    getResourceFile(fileBlobRef)
      .then((record) => {
        if (cancelled || !record?.blob) return;
        objectUrl = URL.createObjectURL(record.blob);
        setFileUrl(objectUrl);
        setFileMime(record.type || record.blob.type || '');
        setFileError('');
      })
      .catch(() => {
        if (!cancelled) setFileError('Could not load the attached file from local storage.');
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileBlobRef, getResourceFile]);

  useEffect(() => {
    if (!openLibraryWorkId) return undefined;

    const controller = new AbortController();
    let cancelled = false;

    lookupOpenLibraryPreview(
      { workId: openLibraryWorkId, isbns: JSON.parse(onlineIsbnsKey) },
      { signal: controller.signal },
    )
      .then((data) => {
        if (cancelled) return;
        setOnlinePreview({
          key: onlinePreviewKey,
          status: data ? 'available' : 'unavailable',
          data,
          error: '',
        });
      })
      .catch((error) => {
        if (cancelled || error?.name === 'AbortError') return;
        setOnlinePreview({
          key: onlinePreviewKey,
          status: 'error',
          data: null,
          error: error.message || 'Could not check online reading availability.',
        });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [openLibraryWorkId, onlineIsbnsKey, onlinePreviewKey, previewRetry]);

  if (isLibraryLoading) {
    return (
      <PageLayout title="Resource Details" eyebrow="Library · Loading">
        <div className="animate-sm-skeleton h-64 rounded-[20px] border border-[var(--border-color)] bg-white" />
      </PageLayout>
    );
  }

  if (!resource) {
    return (
      <PageLayout title="Resource Not Found" eyebrow={`Library · ${id}`}>
        <ArchCard hairlines dotColor="var(--primary-purple)" className="p-8 text-center">
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
            We couldn&apos;t find this resource
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-primary)]/70">
            It may have been deleted from your local library or the link may be from an older preview.
          </p>
          <div className="mt-6">
            <SplitPillButton label="Back to My Library" to="/library" variant="purple" size="md" />
          </div>
        </ArchCard>
      </PageLayout>
    );
  }

  const stats = getProgressStats(resource.currentUnit, resource.totalUnits);
  const unitWord = resource.progressUnit === 'chapters' ? 'chapters' : 'pages';
  const canInlinePreview =
    fileUrl && (fileMime.startsWith('image/') || fileMime === 'application/pdf');
  const visibleOnlinePreview = openLibraryWorkId && onlinePreview.key === onlinePreviewKey
    ? onlinePreview
    : {
        status: openLibraryWorkId ? 'loading' : 'idle',
        data: null,
        error: '',
      };
  const showOnlinePreview = onlinePreviewShownFor === onlinePreviewKey;
  const onlineReaderUrl = visibleOnlinePreview.data
    ? getArchiveReaderUrl(visibleOnlinePreview.data.archiveIdentifier)
    : '';

  async function handleSaveEdit(data, options) {
    await updateResource(resource.id, data, options);
    setEditOpen(false);
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      `Delete “${resource.title}” and its reading logs from your local StudyMate library?`,
    );
    if (!confirmed) return;
    await removeResource(resource.id);
    navigate('/library', { replace: true });
  }

  return (
    <PageLayout title={resource.title} eyebrow={`Library · ${resource.type}`}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/library"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]/75 hover:text-[var(--primary-purple)]"
          >
            <ArrowLeft size={14} />
            Back to My Library
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {resource.status !== 'completed' && (
              <button
                type="button"
                onClick={() => setResourceStatus(resource.id, 'completed')}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--soft-lavender)] bg-[var(--pale-lavender)] px-4 text-xs font-semibold text-[var(--primary-purple)] hover:bg-[var(--primary-purple)] hover:text-white"
              >
                <CheckCircle2 size={13} />
                Mark Complete
              </button>
            )}
            {resource.status === 'active' ? (
              <button
                type="button"
                onClick={() => setResourceStatus(resource.id, 'paused')}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-orange)] hover:text-[#9A5B09]"
              >
                <PauseCircle size={13} />
                Pause
              </button>
            ) : (
              resource.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() => setResourceStatus(resource.id, 'active')}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-white px-4 text-xs font-semibold text-[var(--primary-purple)] hover:bg-[var(--pale-lavender)]"
                >
                  <PlayCircle size={13} />
                  Resume
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]"
            >
              <Pencil size={13} />
              Edit
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-white px-4 text-xs font-semibold text-[#9A5B09] hover:border-[#9A5B09] hover:bg-[var(--accent-orange)]/15"
            >
              <Trash2 size={13} />
              Delete
            </button>
          </div>
        </div>

        {/* Main Metadata & Progress Card */}
        <ArchCard hairlines dotColor="var(--primary-purple)" className="p-6 sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row">
            <div className="h-44 w-32 shrink-0 overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--pale-lavender)]">
              {resource.coverUrl && !imgFailed ? (
                <img
                  src={resource.coverUrl}
                  alt={`Cover of ${resource.title}`}
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center">
                  <BookOpen size={28} className="text-[var(--primary-purple)]" />
                  <span className="font-mono mt-2 text-[10px] font-semibold uppercase text-[var(--primary-purple)]">
                    {resource.type}
                  </span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <MonoBadge tone={stats.isCompleted ? 'orange' : 'lavender'} dot>
                    {resource.status}
                  </MonoBadge>
                  {resource.subject && <MonoBadge tone="outline">{resource.subject}</MonoBadge>}
                  {resource.targetDate && (
                    <MonoBadge tone="outline">
                      Target {formatShortDate(resource.targetDate)}
                    </MonoBadge>
                  )}
                </div>

                <h2 className="mt-3 text-2xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)] sm:text-3xl">
                  {resource.title}
                </h2>
                {resource.author && (
                  <p className="mt-1 text-sm text-[var(--text-primary)]/70">by {resource.author}</p>
                )}
              </div>

              {resource.description && (
                <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-primary)]/75">
                  {resource.description}
                </p>
              )}

              <div className="max-w-xl pt-1">
                <ProgressBar
                  value={stats.percentage}
                  tone={stats.isCompleted ? 'orange' : 'purple'}
                  height="h-3"
                  label={`${stats.current} of ${stats.total} ${unitWord} completed (${stats.remaining} remaining)`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <SplitPillButton
                  label={
                    stats.isCompleted
                      ? 'Open Reading Tracker'
                      : `Continue from ${resource.progressUnit === 'chapters' ? 'ch.' : 'p.'} ${stats.current + 1}`
                  }
                  to={`/tracker?resource=${resource.id}`}
                  size="sm"
                  variant="purple"
                />
                {resource.sourceUrl && (
                  <a
                    href={resource.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono-label inline-flex items-center gap-1.5 text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
                  >
                    Open Library Record
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </ArchCard>

        {/* Attached File Card */}
        {resource.fileName && (
          <ArchCard className="space-y-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
                  <FileText size={20} />
                </span>
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">{resource.fileName}</p>
                  <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                    Cached offline · syncs to your account · {formatFileSize(resource.fileSize)}
                  </p>
                </div>
              </div>

              {fileUrl && (
                <div className="flex flex-wrap items-center gap-2">
                  {canInlinePreview && (
                    <button
                      type="button"
                      onClick={() => setShowPreview((prev) => !prev)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--soft-lavender)] bg-[var(--pale-lavender)] px-4 text-xs font-semibold text-[var(--primary-purple)] hover:bg-[var(--primary-purple)] hover:text-white"
                    >
                      <Eye size={14} />
                      {showPreview ? 'Hide Preview' : 'Preview File'}
                    </button>
                  )}
                  <a
                    href={fileUrl}
                    download={resource.fileName}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--primary-purple)]"
                  >
                    <Download size={14} />
                    Download
                  </a>
                </div>
              )}
            </div>

            {fileError && <p className="text-xs font-medium text-[#9A5B09]">{fileError}</p>}

            {showPreview && canInlinePreview && (
              <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/30">
                {fileMime.startsWith('image/') ? (
                  <img
                    src={fileUrl}
                    alt={resource.fileName}
                    className="mx-auto max-h-[520px] w-auto object-contain p-4"
                  />
                ) : (
                  <iframe
                    src={fileUrl}
                    title={resource.fileName}
                    className="h-[540px] w-full bg-white"
                  />
                )}
              </div>
            )}
          </ArchCard>
        )}

        {openLibraryWorkId && (
          <ArchCard hairlines dotColor="var(--primary-purple)" className="space-y-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
                  <BookOpen size={20} />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">Online reading preview</h2>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)]">
                    Read in StudyMate when an online edition is available. The source controls borrowing and download access.
                  </p>
                </div>
              </div>

              {visibleOnlinePreview.status === 'available' && onlineReaderUrl && (
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setOnlinePreviewShownFor(showOnlinePreview ? '' : onlinePreviewKey)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--soft-lavender)] bg-[var(--pale-lavender)] px-4 text-xs font-semibold text-[var(--primary-purple)] hover:bg-[var(--primary-purple)] hover:text-white"
                  >
                    <Eye size={14} />
                    {showOnlinePreview ? 'Hide Reader' : 'Read / Preview'}
                  </button>
                  <a
                    href={visibleOnlinePreview.data.previewPageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]"
                  >
                    <Download size={14} />
                    Download options
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}
            </div>

            {visibleOnlinePreview.status === 'loading' && (
              <p role="status" className="border-t border-[var(--border-color)] pt-3 text-xs text-[var(--text-secondary)]">
                Checking for an authorized online edition…
              </p>
            )}
            {visibleOnlinePreview.status === 'unavailable' && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-color)] pt-3">
                <p className="text-xs text-[var(--text-secondary)]">
                  No online reader is listed for this edition. The book’s source page may have more information.
                </p>
                {resource.sourceUrl && (
                  <a
                    href={resource.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono-label inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
                  >
                    Open Library record <ExternalLink size={12} />
                  </a>
                )}
              </div>
            )}
            {visibleOnlinePreview.status === 'error' && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-color)] pt-3">
                <p role="alert" className="text-xs text-[#9A5B09]">{visibleOnlinePreview.error}</p>
                <div className="flex flex-wrap items-center gap-4">
                  {resource.sourceUrl && (
                    <a
                      href={resource.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono-label inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
                    >
                      Open Library record <ExternalLink size={12} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewRetry((count) => count + 1)}
                    className="font-mono-label cursor-pointer text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}
            {visibleOnlinePreview.status === 'available' && (
              <p className="border-t border-[var(--border-color)] pt-3 text-xs text-[var(--text-secondary)]">
                {visibleOnlinePreview.data.access === 'full'
                  ? 'A full preview is listed. Use Download options to see files the source makes available.'
                  : 'Access may require sign-in or borrowing. Download availability is controlled by the source.'}
              </p>
            )}
            {showOnlinePreview && onlineReaderUrl && (
              <div className="overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/30">
                <iframe
                  src={onlineReaderUrl}
                  title={`Online reading preview of ${resource.title}`}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="h-[min(75vh,760px)] w-full bg-white"
                />
              </div>
            )}
          </ArchCard>
        )}

        {/* Live Reading Log Form & History */}
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="xl:col-span-6">
            <ReadingLogForm
              resources={[resource]}
              defaultResourceId={resource.id}
              onLogSaved={logReadingSession}
              compact
            />
          </div>
          <div className="space-y-4 xl:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <BookOpen size={16} className="text-[var(--primary-purple)]" />
                Reading History
              </h3>
              <MonoBadge tone="lavender">{resourceLogs.length} logs</MonoBadge>
            </div>
            <ReadingHistoryList
              logs={resourceLogs}
              resources={[resource]}
              showResourceTitle={false}
              onDeleteLog={removeReadingLog}
            />
          </div>
        </div>

        <ArchCard className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <CalendarDays size={16} className="text-[var(--accent-orange)]" />
              Linked Schedule ({resourceSchedules.length})
            </span>
            <Link
              to={`/schedule?resource=${resource.id}&new=1`}
              className="font-mono-label text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
            >
              + Add Schedule
            </Link>
          </div>

          {resourceSchedules.length === 0 ? (
            <p className="text-xs leading-relaxed text-[var(--text-primary)]/70">
              No recurring sessions linked yet. Add one to receive automatic reminders before each study block.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-color)] border-t border-[var(--border-color)]">
              {resourceSchedules.map((sch) => (
                <li key={sch.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatWeekdaysSummary(sch.weekdays)}
                    </span>{' '}
                    <span className="font-mono text-[11px] text-[var(--primary-purple)]">
                      {formatTimeLabel(sch.startTime)}–{formatTimeLabel(sch.endTime)}
                    </span>
                  </div>
                  <MonoBadge tone={sch.active ? 'lavender' : 'outline'}>
                    {sch.targetUnits} {resource.progressUnit === 'chapters' ? 'ch' : 'p'} ·{' '}
                    {sch.active ? 'Active' : 'Paused'}
                  </MonoBadge>
                </li>
              ))}
            </ul>
          )}
        </ArchCard>
      </div>

      {editOpen && (
        <ResourceForm
          initialResource={resource}
          onSave={handleSaveEdit}
          onCancel={() => setEditOpen(false)}
        />
      )}
    </PageLayout>
  );
}
