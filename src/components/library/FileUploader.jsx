import { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { ALLOWED_FILE_EXTENSIONS, validateResourceFile } from '../../utils/validation.js';
import { formatFileSize } from '../../utils/progress.js';

export default function FileUploader({
  selectedFile = null,
  existingFileName = '',
  existingFileSize = 0,
  removeExisting = false,
  onSelectFile,
  onClearFile,
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');

  function processFile(file) {
    if (!file) return;
    const validationError = validateResourceFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    onSelectFile(file);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    processFile(file);
  }

  const displayName = selectedFile
    ? selectedFile.name
    : !removeExisting && existingFileName
      ? existingFileName
      : '';
  const displaySize = selectedFile
    ? selectedFile.size
    : !removeExisting && existingFileSize
      ? existingFileSize
      : 0;

  return (
    <div className="space-y-2">
      <label className="font-mono-label block text-[10px] font-medium text-[var(--text-primary)]/70">
        Optional Local File (Stored in IndexedDB)
      </label>

      {displayName ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--soft-lavender)] bg-[var(--pale-lavender)]/60 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[var(--primary-purple)]">
              <FileText size={17} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {displayName}
              </p>
              <p className="font-mono text-[10px] text-[var(--text-primary)]/60">
                {selectedFile ? 'Ready to save · ' : 'Attached · '}
                {formatFileSize(displaySize)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setError('');
              if (inputRef.current) inputRef.current.value = '';
              onClearFile();
            }}
            aria-label="Remove attached file"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] bg-white text-[var(--text-primary)]/70 hover:bg-[var(--text-primary)] hover:text-white"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed px-4 py-6 text-center transition-colors ${
            dragActive
              ? 'border-[var(--primary-purple)] bg-[var(--pale-lavender)]'
              : 'border-[var(--soft-lavender)] bg-[var(--pale-lavender)]/35 hover:border-[var(--primary-purple)] hover:bg-[var(--pale-lavender)]/70'
          }`}
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[var(--primary-purple)]">
            <Upload size={18} />
          </span>
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            Click to choose or drop a file here
          </p>
          <p className="font-mono text-[10px] text-[var(--text-secondary)]">
            PDF, DOCX, PPTX, TXT, MD, PNG, JPG · Max 50 MB
          </p>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_FILE_EXTENSIONS.join(',')}
        onChange={(event) => processFile(event.target.files?.[0])}
        className="hidden"
      />

      {error && <p className="text-xs font-medium text-[#9A5B09]">{error}</p>}
    </div>
  );
}
