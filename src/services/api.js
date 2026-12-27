import { normalizeBookIsbns } from '../utils/openLibraryPreview.js';
import { normalizeJsonPlaceholderTodos } from '../utils/jsonPlaceholder.js';

// Resilient global study API layer (free, CORS-enabled, no API keys required).
// Normalized adapters decouple UI components from upstream API schemas so
// providers can be swapped or proxied through a backend as StudyMate scales.

const DEFAULT_TIMEOUT_MS = 10000;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const responseCache = new Map();
const BOOK_API_BASE_URL = (import.meta.env.VITE_BOOK_API_BASE_URL || '').replace(/\/+$/, '');

function bookApiUrl(path) {
  return `${BOOK_API_BASE_URL}/api/books/${path}`;
}

export class ApiError extends Error {
  constructor(message, { status = null, isTimeout = false, isNetwork = false, isNotFound = false, isRateLimited = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isTimeout = isTimeout;
    this.isNetwork = isNetwork;
    this.isNotFound = isNotFound;
    this.isRateLimited = isRateLimited;
  }
}

export function clearApiCache() {
  responseCache.clear();
}

async function fetchJson(url, { signal, timeoutMs = DEFAULT_TIMEOUT_MS, cache = true } = {}) {
  if (cache && responseCache.has(url)) {
    const entry = responseCache.get(url);
    if (Date.now() - entry.timestamp < CACHE_TTL_MS) {
      return entry.data;
    }
    responseCache.delete(url);
  }

  const controller = new AbortController();
  let timedOut = false;

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timer);
      throw new DOMException('Request aborted', 'AbortError');
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(url, { signal: controller.signal });

    if (!response.ok) {
      if (response.status === 404) {
        throw new ApiError('No matching entry was found.', { status: 404, isNotFound: true });
      }
      if (response.status === 429) {
        throw new ApiError('Too many requests right now. Please wait a moment and try again.', {
          status: 429,
          isRateLimited: true,
        });
      }
      if (response.status === 504) {
        throw new ApiError('The book service timed out. Please retry.', {
          status: 504,
          isTimeout: true,
        });
      }
      throw new ApiError(`Upstream service returned an error (HTTP ${response.status}).`, {
        status: response.status,
      });
    }

    const data = await response.json();
    if (cache) {
      responseCache.set(url, { data, timestamp: Date.now() });
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err?.name === 'AbortError') {
      if (timedOut) {
        throw new ApiError('The request timed out. Please check your connection and retry.', {
          isTimeout: true,
        });
      }
      throw err;
    }
    throw new ApiError('Could not reach the service. Check your internet connection and try again.', {
      isNetwork: true,
    });
  } finally {
    window.clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function getBookCoverUrl(coverId, size = 'M') {
  if (!coverId) return null;
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

/**
 * Search real global books & textbooks via Open Library Search API.
 */
export async function searchBooks(rawQuery, { limit = 12, signal } = {}) {
  const query = rawQuery.trim();
  if (!query) return { totalFound: 0, books: [] };

  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
  });

  const url = `${bookApiUrl('search')}?${params.toString()}`;
  const data = await fetchJson(url, { signal });
  const docs = Array.isArray(data?.docs) ? data.docs : [];

  const books = docs.map((doc) => {
    const rawKey = typeof doc.key === 'string' ? doc.key : '';
    const cleanId = rawKey.replace(/^\/works\//, '') || `ol-${doc.cover_i ?? doc.title}`;
    const subjects = Array.isArray(doc.subject) ? doc.subject.slice(0, 3) : [];
    const authors = Array.isArray(doc.author_name) ? doc.author_name : [];

    return {
      id: cleanId,
      workKey: rawKey,
      title: doc.title || 'Untitled Resource',
      authors,
      authorLabel: authors.length > 0 ? authors.slice(0, 2).join(', ') : 'Unknown author',
      year: doc.first_publish_year || null,
      totalPages: Number.isFinite(doc.number_of_pages_median) ? doc.number_of_pages_median : null,
      coverId: doc.cover_i || null,
      coverUrl: getBookCoverUrl(doc.cover_i, 'M'),
      subjects,
      editionCount: doc.edition_count || null,
      isbns: normalizeBookIsbns(doc.isbn),
      isbn: Array.isArray(doc.isbn) && doc.isbn.length > 0 ? doc.isbn[0] : null,
      sourceUrl: rawKey ? `https://openlibrary.org${rawKey}` : 'https://openlibrary.org',
      source: 'openlibrary',
    };
  });

  return {
    totalFound: typeof data?.numFound === 'number' ? data.numFound : books.length,
    books,
  };
}

export async function lookupOpenLibraryPreview(
  { isbns = [], workId = '' } = {},
  { signal } = {},
) {
  const params = new URLSearchParams({
    isbns: normalizeBookIsbns(isbns).join(','),
    workId,
  });
  return fetchJson(`${bookApiUrl('preview')}?${params.toString()}`, { signal });
}

/**
 * Look up a study concept summary via Wikipedia APIs.
 * Uses MediaWiki search first for natural-language queries, then fetches the REST summary.
 */
export async function lookupConcept(rawQuery, { signal } = {}) {
  const query = rawQuery.trim();
  if (!query) return null;

  const searchParams = new URLSearchParams({
    action: 'query',
    list: 'search',
    srsearch: query,
    srlimit: '4',
    format: 'json',
    origin: '*',
  });

  const searchData = await fetchJson(
    `https://en.wikipedia.org/w/api.php?${searchParams.toString()}`,
    { signal },
  );

  const hits = Array.isArray(searchData?.query?.search) ? searchData.query.search : [];
  const bestTitle = hits[0]?.title ?? query;

  const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    bestTitle.replace(/ /g, '_'),
  )}`;

  const summary = await fetchJson(summaryUrl, { signal });

  return {
    title: summary?.title || bestTitle,
    description: summary?.description || '',
    extract: summary?.extract || '',
    thumbnailUrl: summary?.thumbnail?.source || null,
    articleUrl:
      summary?.content_urls?.desktop?.page ||
      `https://en.wikipedia.org/wiki/${encodeURIComponent(bestTitle.replace(/ /g, '_'))}`,
    relatedTitles: hits.slice(1).map((item) => item.title),
    source: 'wikipedia',
  };
}

/**
 * Look up English vocabulary definitions, phonetics, and audio via Free Dictionary API.
 */
export async function lookupWord(rawWord, { signal } = {}) {
  const word = rawWord.trim().toLowerCase();
  if (!word) return null;

  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
  const entries = await fetchJson(url, { signal, timeoutMs: 9000 });
  const entry = Array.isArray(entries) ? entries[0] : null;

  if (!entry) {
    throw new ApiError(`No dictionary entry found for “${word}”.`, { isNotFound: true });
  }

  const phonetics = Array.isArray(entry.phonetics) ? entry.phonetics : [];
  const phoneticText =
    entry.phonetic || phonetics.find((item) => item.text)?.text || '';
  const audioUrl =
    phonetics.find((item) => typeof item.audio === 'string' && item.audio.trim().length > 0)
      ?.audio || null;

  const meanings = (Array.isArray(entry.meanings) ? entry.meanings : []).map((meaning) => ({
    partOfSpeech: meaning.partOfSpeech || 'term',
    definitions: (Array.isArray(meaning.definitions) ? meaning.definitions : [])
      .slice(0, 3)
      .map((def) => ({
        definition: def.definition || '',
        example: def.example || '',
      })),
    synonyms: Array.isArray(meaning.synonyms) ? meaning.synonyms.slice(0, 5) : [],
  }));

  return {
    word: entry.word || word,
    phonetic: phoneticText,
    audioUrl,
    meanings,
    sourceUrl: entry.sourceUrls?.[0] || `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}`,
    source: 'dictionary',
  };
}

export async function fetchJsonPlaceholderTodos({ limit = 5, signal } = {}) {
  const safeLimit = Number.isFinite(limit)
    ? Math.max(1, Math.min(Math.floor(limit), 10))
    : 5;
  const params = new URLSearchParams({ _limit: String(safeLimit) });
  const payload = await fetchJson(
    `https://jsonplaceholder.typicode.com/todos?${params.toString()}`,
    { signal },
  );
  return normalizeJsonPlaceholderTodos(payload, safeLimit);
}
