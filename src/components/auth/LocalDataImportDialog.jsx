import ArchCard from '../ui/ArchCard.jsx';

export default function LocalDataImportDialog({
  recordCount,
  busy,
  error,
  onImport,
  onStartFresh,
}) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--text-primary)]/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="local-import-title"
    >
      <ArchCard className="w-full max-w-lg space-y-5 shadow-2xl">
        <div>
          <p className="font-mono-label text-[10px] font-semibold text-[var(--primary-purple)]">
            Your first sign-in
          </p>
          <h2 id="local-import-title" className="mt-2 text-xl font-extrabold text-[var(--text-primary)]">
            Import this device&apos;s StudyMate data?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            We found {recordCount} saved item{recordCount === 1 ? '' : 's'} in this browser. Import them into your account so they are available when you sign in elsewhere. Your local copy will be kept.
          </p>
        </div>

        <p className="rounded-xl bg-[var(--pale-lavender)] px-4 py-3 text-xs leading-relaxed text-[var(--text-primary)]/70">
          Choosing “Start fresh” leaves this browser&apos;s existing data untouched and keeps it separate from your account.
        </p>

        {error && <p role="alert" className="text-xs font-medium text-[#9A3434]">{error}</p>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={onStartFresh}
            className="h-10 cursor-pointer rounded-full border border-[var(--border-color)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--pale-lavender)] disabled:cursor-wait disabled:opacity-60"
          >
            Start fresh
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onImport}
            className="h-10 cursor-pointer rounded-full bg-[var(--primary-purple)] px-4 text-xs font-semibold text-white hover:bg-[var(--text-primary)] disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? 'Importing…' : 'Import my data'}
          </button>
        </div>
      </ArchCard>
    </div>
  );
}
