import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookText,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
  Volume2,
} from 'lucide-react';
import { lookupConcept, lookupWord } from '../../services/api.js';
import { getResourceSuggestions } from '../../utils/resourceSuggestions.js';
import ArchCard from '../ui/ArchCard.jsx';
import MonoBadge from '../ui/MonoBadge.jsx';

const SUGGESTION_SEED = Math.floor(Math.random() * 0x100000000);

function createSuggestionRandom(shuffleCount) {
  let seed = (SUGGESTION_SEED + Math.imul(shuffleCount, 0x9e3779b9)) >>> 0;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
}

export default function StudyLookupPanel({
  resources = [],
  readingLogs = [],
  focusedResourceId = '',
}) {
  const [mode, setMode] = useState('concept');
  const [input, setInput] = useState('');
  const [activeTerm, setActiveTerm] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [suggestionShuffle, setSuggestionShuffle] = useState(0);
  const [lookupState, setLookupState] = useState({
    key: '',
    outcome: 'idle',
    errorMessage: '',
    conceptResult: null,
    wordResult: null,
  });
  const abortRef = useRef(null);

  const requestKey = activeTerm.trim() ? `${mode}::${activeTerm.trim()}::${retryCount}` : '';

  useEffect(() => {
    const clean = activeTerm.trim();
    if (!clean) return;

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let cancelled = false;
    const currentKey = `${mode}::${clean}::${retryCount}`;

    const request =
      mode === 'concept'
        ? lookupConcept(clean, { signal: controller.signal })
        : lookupWord(clean, { signal: controller.signal });

    request
      .then((data) => {
        if (cancelled) return;
        setLookupState({
          key: currentKey,
          outcome: 'success',
          errorMessage: '',
          conceptResult: mode === 'concept' ? data : null,
          wordResult: mode === 'word' ? data : null,
        });
      })
      .catch((err) => {
        if (cancelled || err?.name === 'AbortError') return;
        setLookupState({
          key: currentKey,
          outcome: 'error',
          errorMessage: err.message || 'Lookup failed. Please try again.',
          conceptResult: null,
          wordResult: null,
        });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [mode, activeTerm, retryCount]);

  const status = !requestKey
    ? 'idle'
    : lookupState.key !== requestKey
      ? 'loading'
      : lookupState.outcome;

  const { errorMessage, conceptResult, wordResult } = lookupState;
  const focusedResource = resources.find(
    (resource) => resource.id === focusedResourceId,
  );
  const suggestions = useMemo(
    () =>
      getResourceSuggestions({
        resources,
        readingLogs,
        focusedResourceId,
        random: createSuggestionRandom(suggestionShuffle),
      }),
    [resources, readingLogs, focusedResourceId, suggestionShuffle],
  );

  function switchMode(nextMode) {
    if (nextMode === mode) return;
    setMode(nextMode);
    setActiveTerm('');
    setInput('');
  }

  function runLookup(term) {
    const clean = term.trim();
    if (!clean) return;
    setInput(clean);
    if (clean === activeTerm.trim()) {
      setRetryCount((prev) => prev + 1);
    } else {
      setActiveTerm(clean);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    runLookup(input);
  }

  function playPronunciation(audioUrl) {
    if (!audioUrl) return;
    const audio = new Audio(audioUrl);
    audio.play().catch(() => {
      // Ignore autoplay errors on restricted devices.
    });
  }

  return (
    <ArchCard hairlines dotColor="var(--primary-purple)" className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <MonoBadge tone="lavender" dot>
              Study Companion
            </MonoBadge>
            <MonoBadge tone="outline">
              {mode === 'concept' ? 'Wikipedia REST API' : 'Free Dictionary API'}
            </MonoBadge>
          </div>
          <h2 className="mt-2.5 text-xl font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">
            Quick Concept &amp; Word Lookup
          </h2>
          <p className="mt-1 text-xs text-[var(--text-primary)]/70">
            Clarify a difficult concept or define an unfamiliar term without leaving StudyMate to fall down a rabbit hole.
          </p>
        </div>

        <div className="inline-flex shrink-0 rounded-full border border-[var(--border-color)] bg-[var(--pale-lavender)]/70 p-1">
          <button
            type="button"
            onClick={() => switchMode('concept')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'concept'
                ? 'bg-[var(--primary-purple)] text-white'
                : 'text-[var(--text-primary)]/75 hover:text-[var(--primary-purple)]'
            }`}
          >
            <Globe size={13} />
            Concept
          </button>
          <button
            type="button"
            onClick={() => switchMode('word')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'word'
                ? 'bg-[var(--primary-purple)] text-white'
                : 'text-[var(--text-primary)]/75 hover:text-[var(--primary-purple)]'
            }`}
          >
            <BookText size={13} />
            Dictionary
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-secondary)]"
          />
          <input
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={
              mode === 'concept'
                ? 'Look up a concept (e.g., Database normalization)...'
                : 'Define a word (e.g., heuristic)...'
            }
            aria-label={mode === 'concept' ? 'Look up study concept' : 'Look up dictionary word'}
            className="h-11 w-full rounded-full border border-[var(--border-color)] bg-[var(--pale-lavender)]/45 pr-4 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary-purple)] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-11 shrink-0 cursor-pointer rounded-full bg-[var(--text-primary)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--primary-purple)]"
        >
          Look up
        </button>
      </form>

      <section
        aria-label="Resource-based suggestions"
        className="space-y-4 border-t border-[var(--border-color)] pt-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Suggested terms
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {focusedResource
                ? `Up to 5 different terms from ${focusedResource.title}`
                : resources.length > 0
                  ? 'Up to 5 different terms sampled across your resources'
                  : 'Add a resource to get tailored suggestions.'}
            </p>
          </div>
          {suggestions.length > 0 && (
            <button
              type="button"
              onClick={() => setSuggestionShuffle((count) => count + 1)}
              aria-label="Shuffle resource suggestions"
              title="Pick different resource terms"
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[var(--border-color)] bg-white px-3.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--primary-purple)] hover:bg-[var(--pale-lavender)] hover:text-[var(--primary-purple)]"
            >
              <RefreshCw size={13} />
              Shuffle
            </button>
          )}
        </div>

        {suggestions.length > 0 && (
          <div className="grid max-h-72 grid-cols-1 gap-3 overflow-y-auto rounded-2xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/30 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
            {suggestions.map(({ term, resourceId, resourceTitle }) => (
              <button
                key={`${resourceId}:${term}`}
                type="button"
                onClick={() => runLookup(term)}
                title={`From ${resourceTitle}`}
                aria-label={`Look up ${term} from ${resourceTitle}`}
                className="group flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-white px-4 py-3 text-left transition-colors hover:border-[var(--primary-purple)] hover:bg-white hover:shadow-sm"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--primary-purple)]">
                    {term}
                  </span>
                  {!focusedResource && (
                    <span className="mt-1 block truncate text-[11px] text-[var(--text-secondary)]">
                      {resourceTitle}
                    </span>
                  )}
                </span>
                <Search
                  size={14}
                  className="shrink-0 text-[var(--text-secondary)]"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Results area */}
      {status === 'loading' && (
        <div className="animate-sm-skeleton space-y-3 rounded-2xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 p-5">
          <div className="h-5 w-1/3 rounded bg-[var(--soft-lavender)]" />
          <div className="h-3.5 w-full rounded bg-[var(--pale-lavender)]" />
          <div className="h-3.5 w-5/6 rounded bg-[var(--pale-lavender)]" />
        </div>
      )}

      {status === 'error' && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[var(--accent-orange)]/40 bg-[var(--accent-orange)]/10 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertCircle size={17} className="mt-0.5 shrink-0 text-[#9A5B09]" />
            <p className="text-xs leading-relaxed text-[var(--text-primary)]">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setRetryCount((prev) => prev + 1)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--pale-lavender)]"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        </div>
      )}

      {status === 'success' && mode === 'concept' && conceptResult && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 p-5">
          <div className="flex flex-col gap-4 sm:flex-row">
            {conceptResult.thumbnailUrl && (
              <img
                src={conceptResult.thumbnailUrl}
                alt={conceptResult.title}
                loading="lazy"
                className="h-24 w-24 shrink-0 rounded-xl border border-[var(--border-color)] object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
                {conceptResult.title}
              </h3>
              {conceptResult.description && (
                <p className="font-mono-label mt-0.5 text-[10px] text-[var(--primary-purple)]">
                  {conceptResult.description}
                </p>
              )}
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]/80">
                {conceptResult.extract}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {conceptResult.relatedTitles.map((title) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => runLookup(title)}
                      className="cursor-pointer rounded-full border border-[var(--soft-lavender)] bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]/80 hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]"
                    >
                      {title}
                    </button>
                  ))}
                </div>
                <a
                  href={conceptResult.articleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono-label inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--primary-purple)] hover:underline"
                >
                  Full article
                  <ExternalLink size={11} />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {status === 'success' && mode === 'word' && wordResult && (
        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--pale-lavender)]/35 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <h3 className="text-2xl font-extrabold text-[var(--text-primary)]">
                {wordResult.word}
              </h3>
              {wordResult.phonetic && (
                <span className="font-mono text-xs text-[var(--primary-purple)]">
                  {wordResult.phonetic}
                </span>
              )}
            </div>

            {wordResult.audioUrl && (
              <button
                type="button"
                onClick={() => playPronunciation(wordResult.audioUrl)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--soft-lavender)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--primary-purple)] hover:bg-[var(--primary-purple)] hover:text-white"
              >
                <Volume2 size={14} />
                Listen
              </button>
            )}
          </div>

          <div className="mt-4 space-y-4">
            {wordResult.meanings.map((meaning, idx) => (
              <div key={`${meaning.partOfSpeech}-${idx}`} className="border-t border-[var(--border-color)] pt-3">
                <MonoBadge tone="orange">{meaning.partOfSpeech}</MonoBadge>
                <ol className="mt-2.5 space-y-2 text-sm text-[var(--text-primary)]/85">
                  {meaning.definitions.map((def, defIdx) => (
                    <li key={defIdx} className="leading-relaxed">
                      <span className="font-mono mr-2 text-xs text-[var(--text-secondary)]">
                        {defIdx + 1}.
                      </span>
                      {def.definition}
                      {def.example && (
                        <p className="mt-0.5 pl-5 text-xs italic text-[var(--text-primary)]/60">
                          “{def.example}”
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
                {meaning.synonyms.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-5">
                    <span className="font-mono-label text-[9px] text-[var(--text-secondary)]">
                      Similar:
                    </span>
                    {meaning.synonyms.map((syn) => (
                      <button
                        key={syn}
                        type="button"
                        onClick={() => runLookup(syn)}
                        className="cursor-pointer rounded-full border border-[var(--border-color)] bg-white px-2.5 py-0.5 text-[11px] text-[var(--text-primary)]/80 hover:border-[var(--primary-purple)] hover:text-[var(--primary-purple)]"
                      >
                        {syn}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </ArchCard>
  );
}
