import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Check,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { searchBooks } from '../../services/api.js';
import { useApp } from '../../hooks/useApp.js';
import ArchCard from '../ui/ArchCard.jsx';
import MonoBadge from '../ui/MonoBadge.jsx';

const suggestedTopics = [
  'Algorithms',
  'Operating Systems',
  'Database Systems',
  'Cell Biology',
  'Cognitive Psychology',
];

export default function BookSearchPanel({ onImported }) {
  const { resources, addResource } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeQuery = (searchParams.get('q') || '').trim();

  const [draftQuery, setDraftQuery] = useState(activeQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(activeQuery);
  if (activeQuery !== prevUrlQuery) {
    setPrevUrlQuery(activeQuery);
    setDraftQuery(activeQuery);
  }

  const [retryCount, setRetryCount] = useState(0);
  const requestKey = activeQuery ? `${activeQuery}::${retryCount}` : '';

  const [resultState, setResultState] = useState({
    key: '',
    books: [],
    totalFound: 0,
    errorMessage: '',
    outcome: 'idle',
  });
  const [addingId, setAddingId] = useState(null);
  const [addError, setAddError] = useState('');
  const abortRef = useRef(null);

  useEffect(() => {
    if (!activeQuery) return;

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    let cancelled = false;
    const currentKey = `${activeQuery}::${retryCount}`;

    searchBooks(activeQuery, { limit: 12, signal: controller.signal })
      .then((result) => {
        if (cancelled) return;
        setResultState({
          key: currentKey,
          books: result.books,
          totalFound: result.totalFound,
          errorMessage: '',
          outcome: result.books.length > 0 ? 'success' : 'empty',
        });
      })
      .catch((err) => {
        if (cancelled || err?.name === 'AbortError') return;
        setResultState({
          key: currentKey,
          books: [],
          totalFound: 0,
          errorMessage: err.message || 'Unable to load books right now.',
          outcome: 'error',
        });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeQuery, retryCount]);

  const status = !activeQuery
    ? 'idle'
    : resultState.key !== requestKey
      ? 'loading'
      : resultState.outcome;

  const { books, totalFound, errorMessage } = resultState;

  const importedExternalIds = new Set(
    resources.map((item) => item.externalId).filter(Boolean),
  );

  function runSearch(term) {
    const clean = term.trim();
    if (!clean) return;
    setDraftQuery(clean);
    if (clean === activeQuery) {
      setRetryCount((prev) => prev + 1);
    } else {
      setSearchParams({ q: clean, tab: 'discover' }, { replace: true });
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    runSearch(draftQuery);
  }

  async function handleAddBook(book) {
    const externalId = `openlibrary:${book.id}`;
    if (importedExternalIds.has(externalId)) return;

    setAddingId(book.id);
    setAddError('');
    try {
      const saved = await addResource({
        title: book.title,
        author: book.authorLabel,
        subject: book.subjects[0] || 'General Studies',
        type: 'Book',
        progressUnit: 'pages',
        totalUnits: book.totalPages || 100,
        currentUnit: 0,
        status: 'active',
        description: book.year
          ? `Imported from Open Library (first published ${book.year}).${
              book.totalPages ? '' : ' Page count defaulted to 100 — edit as needed.'
            }`
          : 'Imported from Open Library.',
        coverUrl: book.coverUrl,
        sourceUrl: book.sourceUrl,
        externalId,
        isbns: book.isbns,
      });
      if (onImported) onImported(saved);
    } catch (err) {
      setAddError(err.message || 'Could not add book to your library.');
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <ArchCard hairlines dotColor="var(--primary-purple)">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <MonoBadge tone="lavender" dot>
                Open Library API
              </MonoBadge>
              <MonoBadge tone="outline">1-Click Import → IndexedDB</MonoBadge>
            </div>
            <h2 className="mt-3 text-xl font-extrabold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
              Discover &amp; import real textbooks worldwide
            </h2>
            <p className="mt-1 text-sm text-[var(--text-primary)]/70">
              Search by title, author, or ISBN. Click <strong>Add to Library</strong> to save cover art, author, subject, and median page count permanently in your local shelf.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex w-full max-w-md items-center gap-2">
            <div className="relative flex-1">
              <Search
                size={16}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
                type="search"
                value={draftQuery}
                onChange={(event) => setDraftQuery(event.target.value)}
                placeholder="Try “Clean Code” or “Biology”..."
                aria-label="Search Open Library books"
                className="h-11 w-full rounded-full border border-[var(--border-color)] bg-[var(--pale-lavender)]/45 pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-11 shrink-0 cursor-pointer rounded-full bg-[var(--primary-purple)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--text-primary)]"
            >
              Search
            </button>
          </form>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-color)] pt-4">
          <span className="font-mono-label text-[10px] text-[var(--text-secondary)]">
            Quick try:
          </span>
          {suggestedTopics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => runSearch(topic)}
              className="cursor-pointer rounded-full border border-[var(--border-color)] bg-white px-3 py-1 text-xs font-medium text-[var(--text-primary)]/80 transition-colors hover:border-[var(--primary-purple)] hover:bg-[var(--pale-lavender)] hover:text-[var(--primary-purple)]"
            >
              {topic}
            </button>
          ))}
        </div>
      </ArchCard>

      {addError && (
        <div className="rounded-2xl border border-[var(--accent-orange)]/45 bg-[var(--accent-orange)]/15 px-4 py-3 text-xs font-medium text-[#9A5B09]">
          {addError}
        </div>
      )}

      {status === 'success' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-xs text-[var(--text-primary)]/70">
            Showing <span className="font-semibold text-[var(--text-primary)]">{books.length}</span> of{' '}
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              {totalFound.toLocaleString()}
            </span>{' '}
            results for “<span className="font-semibold text-[var(--text-primary)]">{activeQuery}</span>”
          </p>
          <span className="font-mono-label text-[10px] text-[var(--text-secondary)]">
            Source: openlibrary.org
          </span>
        </div>
      )}

      {status === 'idle' && (
        <ArchCard className="py-12 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--pale-lavender)] text-[var(--primary-purple)]">
            <BookOpen size={22} />
          </span>
          <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
            Search millions of global books
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-primary)]/65">
            Enter a course textbook or pick one of the quick topics above to import directly into your StudyMate library.
          </p>
        </ArchCard>
      )}

      {status === 'loading' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-sm-skeleton flex gap-4 rounded-[20px] border border-[var(--border-color)] bg-white p-4"
            >
              <div className="h-28 w-20 shrink-0 rounded-xl bg-[var(--pale-lavender)]" />
              <div className="flex-1 space-y-2.5 py-1">
                <div className="h-4 w-4/5 rounded bg-[var(--pale-lavender)]" />
                <div className="h-3 w-3/5 rounded bg-[var(--soft-lavender)]/60" />
                <div className="mt-4 h-6 w-20 rounded-full bg-[var(--pale-lavender)]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {status === 'error' && (
        <ArchCard className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-orange)]/20 text-[#9A5B09]">
            <AlertCircle size={20} />
          </span>
          <div>
            <p className="text-sm font-bold text-[var(--text-primary)]">Could not load books</p>
            <p className="mt-1 text-xs text-[var(--text-primary)]/70">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setRetryCount((prev) => prev + 1)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--primary-purple)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--text-primary)]"
          >
            <RefreshCw size={13} />
            Retry Search
          </button>
        </ArchCard>
      )}

      {status === 'empty' && (
        <ArchCard className="py-10 text-center">
          <p className="text-sm font-bold text-[var(--text-primary)]">
            No books matched “{activeQuery}”
          </p>
          <p className="mt-1 text-xs text-[var(--text-primary)]/65">
            Try a broader title, author surname, or ISBN.
          </p>
        </ArchCard>
      )}

      {status === 'success' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => {
            const isImported = importedExternalIds.has(`openlibrary:${book.id}`);
            return (
              <BookResultCard
                key={book.id}
                book={book}
                isImported={isImported}
                isAdding={addingId === book.id}
                onAdd={() => handleAddBook(book)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function BookResultCard({ book, isImported, isAdding, onAdd }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <ArchCard interactive padded={false} className="flex h-full flex-col p-4">
      <div className="flex flex-1 gap-3.5">
        <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--pale-lavender)]">
          {book.coverUrl && !imgFailed ? (
            <img
              src={book.coverUrl}
              alt={`Cover of ${book.title}`}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center">
              <BookOpen size={20} className="text-[var(--primary-purple)]" />
              <span className="font-mono mt-1.5 text-[9px] font-semibold text-[var(--primary-purple)]/80">
                NO COVER
              </span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[var(--text-primary)]">
            {book.title}
          </h3>
          <p className="mt-1 truncate text-xs text-[var(--text-primary)]/65">{book.authorLabel}</p>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {book.totalPages ? (
              <MonoBadge tone="lavender">{book.totalPages} pages</MonoBadge>
            ) : (
              <MonoBadge tone="outline">Pages n/a</MonoBadge>
            )}
            {book.year && <MonoBadge tone="outline">{book.year}</MonoBadge>}
          </div>

          {book.subjects.length > 0 && (
            <p className="mt-2 truncate text-[11px] text-[var(--text-secondary)]">
              {book.subjects.join(' · ')}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-color)] pt-3">
        <a
          href={book.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="font-mono-label inline-flex items-center gap-1 text-[10px] font-medium text-[var(--text-primary)]/60 hover:text-[var(--primary-purple)]"
        >
          Details
          <ExternalLink size={11} />
        </a>

        <button
          type="button"
          onClick={onAdd}
          disabled={isImported || isAdding}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 ease-[var(--ease-spring)] disabled:cursor-default ${
            isImported
              ? 'bg-[var(--accent-orange)] text-[var(--text-primary)]'
              : 'bg-[var(--primary-purple)] text-white hover:bg-[var(--text-primary)]'
          }`}
        >
          {isImported ? (
            <>
              <Check size={13} strokeWidth={2.5} />
              In Library
            </>
          ) : isAdding ? (
            'Adding...'
          ) : (
            <>
              <Plus size={13} strokeWidth={2.5} />
              Add to Library
            </>
          )}
        </button>
      </div>
    </ArchCard>
  );
}
