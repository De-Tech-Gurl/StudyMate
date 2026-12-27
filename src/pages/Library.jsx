import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookMarked, Compass, Library as LibraryIcon, Plus, Search } from 'lucide-react';
import PageLayout from '../components/layout/PageLayout.jsx';
import BookSearchPanel from '../components/library/BookSearchPanel.jsx';
import ResourceCard from '../components/library/ResourceCard.jsx';
import ResourceForm from '../components/library/ResourceForm.jsx';
import ArchCard from '../components/ui/ArchCard.jsx';
import MonoBadge from '../components/ui/MonoBadge.jsx';
import SplitPillButton from '../components/ui/SplitPillButton.jsx';
import { useApp } from '../hooks/useApp.js';

const TYPE_FILTERS = ['All', 'Book', 'PDF', 'Lecture Notes', 'Slides', 'Article', 'Video'];
const STATUS_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

export default function Library() {
  const {
    resources,
    isLibraryLoading,
    libraryError,
    addResource,
    updateResource,
    removeResource,
    legacyStagedBooks,
    importLegacyStaged,
    dismissLegacyStaged,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab =
    searchParams.get('tab') === 'discover' || searchParams.get('q') ? 'discover' : 'shelf';

  const [shelfSearch, setShelfSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  function showToast(msg) {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? '' : curr));
    }, 3200);
  }

  function switchTab(nextTab) {
    if (nextTab === 'shelf') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: 'discover' }, { replace: true });
    }
  }

  const filteredResources = useMemo(() => {
    const q = shelfSearch.trim().toLowerCase();
    return resources.filter((item) => {
      if (typeFilter !== 'All' && item.type !== typeFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.author || '').toLowerCase().includes(q) ||
        (item.subject || '').toLowerCase().includes(q)
      );
    });
  }, [resources, shelfSearch, typeFilter, statusFilter]);

  async function handleSaveResource(data, options) {
    if (editingResource?.id) {
      await updateResource(editingResource.id, data, options);
      showToast(`Updated “${data.title}”.`);
    } else {
      await addResource(data, options);
      showToast(`Added “${data.title}” to your library.`);
    }
    setFormOpen(false);
    setEditingResource(null);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const title = deleteTarget.title;
    await removeResource(deleteTarget.id);
    setDeleteTarget(null);
    showToast(`Removed “${title}”.`);
  }

  return (
    <PageLayout title="My Library" eyebrow="Workspace · Resources">
      <div className="space-y-6">
        {/* Legacy staged migration banner */}
        {legacyStagedBooks.length > 0 && (
          <ArchCard tone="lavender" className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[var(--primary-purple)]">
                <BookMarked size={17} />
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  Import {legacyStagedBooks.length} book{legacyStagedBooks.length === 1 ? '' : 's'} you saved in Phase 3?
                </p>
                <p className="text-xs text-[var(--text-primary)]/70">
                  Move them into your permanent IndexedDB library with one click.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={dismissLegacyStaged}
                className="cursor-pointer rounded-full border border-[var(--soft-lavender)] bg-white px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]/75 hover:bg-[var(--pale-lavender)]"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={async () => {
                  await importLegacyStaged();
                  showToast('Imported your saved books into IndexedDB.');
                }}
                className="cursor-pointer rounded-full bg-[var(--primary-purple)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--text-primary)]"
              >
                Import All
              </button>
            </div>
          </ArchCard>
        )}

        {/* Top tab bar + primary Add Resource CTA */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="inline-flex self-start rounded-full border border-[var(--border-color)] bg-white p-1">
            <button
              type="button"
              onClick={() => switchTab('shelf')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'shelf'
                  ? 'bg-[var(--primary-purple)] text-white'
                  : 'text-[var(--text-primary)]/75 hover:text-[var(--primary-purple)]'
              }`}
            >
              <LibraryIcon size={14} />
              My Shelf
              <span
                className={`font-mono rounded-full px-1.5 py-0.5 text-[10px] ${
                  activeTab === 'shelf'
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--pale-lavender)] text-[var(--primary-purple)]'
                }`}
              >
                {resources.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('discover')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'discover'
                  ? 'bg-[var(--primary-purple)] text-white'
                  : 'text-[var(--text-primary)]/75 hover:text-[var(--primary-purple)]'
              }`}
            >
              <Compass size={14} />
              Discover Books
            </button>
          </div>

          <SplitPillButton
            label="Add Resource"
            variant="purple"
            size="sm"
            onClick={() => {
              setEditingResource(null);
              setFormOpen(true);
            }}
          />
        </div>

        {/* Inline toast notification */}
        {toastMessage && (
          <div
            role="status"
            className="animate-sm-fade-up inline-flex items-center gap-2 rounded-full border border-[var(--soft-lavender)] bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            <span className="h-2 w-2 rounded-full bg-[var(--accent-orange)]" />
            {toastMessage}
          </div>
        )}

        {activeTab === 'discover' ? (
          <BookSearchPanel
            onImported={(saved) => showToast(`Imported “${saved.title}” to My Shelf.`)}
          />
        ) : (
          <div className="space-y-5">
            {/* Search & Filters */}
            <ArchCard className="p-4 sm:p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <div className="relative flex-1">
                  <Search
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
                  />
                  <input
                    type="search"
                    value={shelfSearch}
                    onChange={(event) => setShelfSearch(event.target.value)}
                    placeholder="Filter shelf by title, author, or subject..."
                    aria-label="Filter your study library"
                    className="h-10 w-full rounded-full border border-[var(--border-color)] bg-[var(--pale-lavender)]/45 pr-4 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    aria-label="Filter by resource type"
                    className="h-10 rounded-full border border-[var(--border-color)] bg-white px-3.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:outline-none"
                  >
                    {TYPE_FILTERS.map((t) => (
                      <option key={t} value={t}>
                        {t === 'All' ? 'All types' : t}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                    className="h-10 rounded-full border border-[var(--border-color)] bg-white px-3.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--primary-purple)] focus:outline-none"
                  >
                    {STATUS_FILTERS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </ArchCard>

            {libraryError && (
              <ArchCard className="border-[var(--accent-orange)]/50 bg-[var(--accent-orange)]/10 text-xs font-medium text-[#9A5B09]">
                {libraryError}
              </ArchCard>
            )}

            {isLibraryLoading ? (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="animate-sm-skeleton h-52 rounded-[20px] border border-[var(--border-color)] bg-white"
                  />
                ))}
              </div>
            ) : resources.length === 0 ? (
              <ArchCard hairlines dotColor="var(--primary-purple)" className="px-6 py-14 text-center">
                <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
                  <LibraryIcon size={26} />
                </span>
                <p className="font-hand mt-4 text-2xl font-semibold text-[var(--primary-purple)]">
                  your shelf is waiting
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">
                  Add your first textbook, PDF, or lecture deck
                </h2>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[var(--text-primary)]/70">
                  Everything you add is stored locally in IndexedDB (including file attachments) so your library loads instantly and works offline.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingResource(null);
                      setFormOpen(true);
                    }}
                    className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[var(--primary-purple)] px-5 text-sm font-semibold text-white hover:bg-[var(--text-primary)]"
                  >
                    <Plus size={16} />
                    Add Custom Resource
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('discover')}
                    className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[var(--soft-lavender)] bg-[var(--pale-lavender)] px-5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--soft-lavender)]"
                  >
                    <Compass size={16} />
                    Discover from Open Library
                  </button>
                </div>
              </ArchCard>
            ) : filteredResources.length === 0 ? (
              <ArchCard className="py-10 text-center">
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  No resources match your filters
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShelfSearch('');
                    setTypeFilter('All');
                    setStatusFilter('all');
                  }}
                  className="font-mono-label mt-3 cursor-pointer text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
                >
                  Reset filters
                </button>
              </ArchCard>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filteredResources.map((resource) => (
                  <ResourceCard
                    key={resource.id}
                    resource={resource}
                    onEdit={(res) => {
                      setEditingResource(res);
                      setFormOpen(true);
                    }}
                    onDelete={(res) => setDeleteTarget(res)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Resource Modal */}
      {formOpen && (
        <ResourceForm
          initialResource={editingResource}
          onSave={handleSaveResource}
          onCancel={() => {
            setFormOpen(false);
            setEditingResource(null);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            aria-label="Cancel delete"
            onClick={() => setDeleteTarget(null)}
            className="fixed inset-0 cursor-pointer bg-[var(--text-primary)]/40 backdrop-blur-[2px]"
          />
          <ArchCard className="animate-sm-fade-up relative z-10 w-full max-w-md p-6">
            <MonoBadge tone="orange" dot>
              Confirm Removal
            </MonoBadge>
            <h3 className="mt-3 text-lg font-extrabold text-[var(--text-primary)]">
              Delete “{deleteTarget.title}”?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-primary)]/70">
              This removes the resource record
              {deleteTarget.fileName ? ` and attached file (${deleteTarget.fileName})` : ''} from your local IndexedDB library. This cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-9 cursor-pointer rounded-full border border-[var(--border-color)] bg-white px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--pale-lavender)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="h-9 cursor-pointer rounded-full bg-[var(--text-primary)] px-4 text-xs font-semibold text-white hover:bg-[#9A5B09]"
              >
                Delete Resource
              </button>
            </div>
          </ArchCard>
        </div>
      )}
    </PageLayout>
  );
}
