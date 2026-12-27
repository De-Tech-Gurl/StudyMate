import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { validateResourceInput } from '../../utils/validation.js';
import FileUploader from './FileUploader.jsx';

const RESOURCE_TYPES = ['Book', 'PDF', 'Lecture Notes', 'Slides', 'Article', 'Video'];
const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

export default function ResourceForm({
  initialResource = null,
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(initialResource?.id);

  const [form, setForm] = useState({
    title: initialResource?.title || '',
    author: initialResource?.author || '',
    subject: initialResource?.subject || '',
    type: initialResource?.type || 'Book',
    progressUnit: initialResource?.progressUnit || 'pages',
    totalUnits: initialResource?.totalUnits ?? '',
    currentUnit: initialResource?.currentUnit ?? 0,
    status: initialResource?.status || 'active',
    targetDate: initialResource?.targetDate || '',
    description: initialResource?.description || '',
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [removeExistingFile, setRemoveExistingFile] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    function handleEsc(event) {
      if (event.key === 'Escape') onCancel();
    }
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [onCancel]);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateResourceInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    setSubmitError('');
    try {
      await onSave(
        {
          ...form,
          coverUrl: initialResource?.coverUrl ?? null,
          sourceUrl: initialResource?.sourceUrl ?? null,
          externalId: initialResource?.externalId ?? null,
          isbns: initialResource?.isbns ?? [],
        },
        { file: selectedFile, removeFile: removeExistingFile },
      );
    } catch (err) {
      setSubmitError(err.message || 'Could not save this resource.');
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-form-title"
    >
      <button
        type="button"
        aria-label="Close modal"
        onClick={onCancel}
        className="fixed inset-0 cursor-pointer bg-[var(--text-primary)]/40 backdrop-blur-[2px]"
      />

      <div className="animate-sm-fade-up relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[24px] border border-[var(--border-color)] bg-white shadow-[0_24px_60px_-24px_rgba(47,41,57,0.4)]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-color)] bg-white/95 px-6 py-4 backdrop-blur-md">
          <div>
            <p className="font-mono-label text-[10px] text-[var(--primary-purple)]">
              {isEditing ? 'Edit Resource' : 'New Resource'}
            </p>
            <h2
              id="resource-form-title"
              className="text-lg font-extrabold tracking-[-0.02em] text-[var(--text-primary)]"
            >
              {isEditing ? `Update “${initialResource.title}”` : 'Add to Study Library'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Close resource form"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--pale-lavender)]"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="res-title"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Title *
              </label>
              <input
                id="res-title"
                type="text"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g., Database System Concepts"
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
              {errors.title && <p className="mt-1 text-xs font-medium text-[#9A5B09]">{errors.title}</p>}
            </div>

            <div>
              <label
                htmlFor="res-author"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Author / Lecturer
              </label>
              <input
                id="res-author"
                type="text"
                value={form.author}
                onChange={(e) => updateField('author', e.target.value)}
                placeholder="e.g., Abraham Silberschatz"
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="res-subject"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Subject / Course
              </label>
              <input
                id="res-subject"
                type="text"
                value={form.subject}
                onChange={(e) => updateField('subject', e.target.value)}
                placeholder="e.g., CS 301 · Databases"
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="res-type"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Resource Type
              </label>
              <select
                id="res-type"
                value={form.type}
                onChange={(e) => updateField('type', e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              >
                {RESOURCE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="res-unit"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Progress Unit
              </label>
              <select
                id="res-unit"
                value={form.progressUnit}
                onChange={(e) => updateField('progressUnit', e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              >
                <option value="pages">Pages</option>
                <option value="chapters">Chapters</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="res-total"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Total {form.progressUnit} *
              </label>
              <input
                id="res-total"
                type="number"
                min="1"
                step="1"
                value={form.totalUnits}
                onChange={(e) => updateField('totalUnits', e.target.value)}
                placeholder="e.g., 300"
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
              {errors.totalUnits && (
                <p className="mt-1 text-xs font-medium text-[#9A5B09]">{errors.totalUnits}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="res-current"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Current {form.progressUnit === 'chapters' ? 'Chapter' : 'Page'}
              </label>
              <input
                id="res-current"
                type="number"
                min="0"
                step="1"
                value={form.currentUnit}
                onChange={(e) => updateField('currentUnit', e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
              {errors.currentUnit && (
                <p className="mt-1 text-xs font-medium text-[#9A5B09]">{errors.currentUnit}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="res-status"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Status
              </label>
              <select
                id="res-status"
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="res-target-date"
                className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
              >
                Target Completion Date
              </label>
              <input
                id="res-target-date"
                type="date"
                value={form.targetDate}
                onChange={(e) => updateField('targetDate', e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
              {errors.targetDate && (
                <p className="mt-1 text-xs font-medium text-[#9A5B09]">{errors.targetDate}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="res-description"
              className="font-mono-label mb-1.5 block text-[10px] font-medium text-[var(--text-primary)]/70"
            >
              Notes / Description
            </label>
            <textarea
              id="res-description"
              rows={3}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Exam focus chapters, study goals, or helpful notes..."
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 p-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
            />
          </div>

          <FileUploader
            selectedFile={selectedFile}
            existingFileName={initialResource?.fileName || ''}
            existingFileSize={initialResource?.fileSize || 0}
            removeExisting={removeExistingFile}
            onSelectFile={(file) => {
              setSelectedFile(file);
              setRemoveExistingFile(false);
            }}
            onClearFile={() => {
              if (selectedFile) {
                setSelectedFile(null);
              } else {
                setRemoveExistingFile(true);
              }
            }}
          />

          {submitError && (
            <p className="rounded-xl border border-[var(--accent-orange)]/50 bg-[var(--accent-orange)]/15 px-3.5 py-2.5 text-xs font-medium text-[#9A5B09]">
              {submitError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border-color)] pt-4">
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
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add to Library'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
