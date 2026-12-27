import {
  getEditionArchiveIdentifier,
  normalizeBookIsbns,
  parseBookPreviewResponse,
} from '../src/utils/openLibraryPreview.js';

const UPSTREAM_TIMEOUT_MS = 7000;
const UPSTREAM_CACHE_SECONDS = 900;
const SEARCH_FIELDS = [
  'key',
  'title',
  'author_name',
  'first_publish_year',
  'number_of_pages_median',
  'cover_i',
  'subject',
  'isbn',
  'edition_count',
].join(',');

class UpstreamError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function jsonResponse(body, status = 200, cacheControl = 'no-store') {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Cache-Control': cacheControl,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

async function fetchOpenLibraryJson(url, { allowNotFound = false } = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, UPSTREAM_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      cf: {
        cacheEverything: true,
        cacheTtlByStatus: {
          '200-299': UPSTREAM_CACHE_SECONDS,
          404: 30,
        },
      },
    });

    if (!response.ok) {
      if (allowNotFound && response.status === 404) return null;
      throw new UpstreamError(
        response.status === 429
          ? 'Open Library is rate-limiting requests. Try again shortly.'
          : `Open Library returned HTTP ${response.status}.`,
        response.status === 429 ? 429 : 502,
      );
    }

    return await response.json();
  } catch (error) {
    if (error instanceof UpstreamError) throw error;
    if (timedOut) {
      throw new UpstreamError('Open Library did not respond in time.', 504);
    }
    throw new UpstreamError('Could not reach Open Library from the API service.', 502);
  } finally {
    clearTimeout(timeout);
  }
}

function publicBookResponse(body) {
  return jsonResponse(body, 200, 'public, max-age=60, s-maxage=600, stale-while-revalidate=300');
}

async function searchBooks(url) {
  const query = (url.searchParams.get('q') || '').trim();
  if (!query || query.length > 200) {
    return jsonResponse({ error: 'Search text must be between 1 and 200 characters.' }, 400);
  }

  const requestedLimit = Number.parseInt(url.searchParams.get('limit') || '12', 10);
  const limit = Number.isFinite(requestedLimit)
    ? Math.max(1, Math.min(requestedLimit, 20))
    : 12;
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    fields: SEARCH_FIELDS,
  });
  const data = await fetchOpenLibraryJson(
    `https://openlibrary.org/search.json?${params.toString()}`,
  );
  return publicBookResponse(data);
}

async function findPreview(url) {
  const isbns = normalizeBookIsbns(
    (url.searchParams.get('isbns') || '').split(','),
  );
  const workMatch = (url.searchParams.get('workId') || '').match(/^(?:OL)?(\d+)W$/);
  const workId = workMatch ? `OL${workMatch[1]}W` : '';
  if (isbns.length === 0 && !workId) {
    return jsonResponse({ error: 'A valid ISBN or Open Library work ID is required.' }, 400);
  }

  if (isbns.length > 0) {
    const params = new URLSearchParams({
      bibkeys: isbns.map((isbn) => `ISBN:${isbn}`).join(','),
      jscmd: 'viewapi',
      format: 'json',
    });
    const data = await fetchOpenLibraryJson(
      `https://openlibrary.org/api/books?${params.toString()}`,
      { allowNotFound: true },
    );
    const preview = parseBookPreviewResponse(data || {}, isbns);
    if (preview) return publicBookResponse(preview);
  }

  if (!workId) return publicBookResponse(null);

  const editions = await fetchOpenLibraryJson(
    `https://openlibrary.org/works/${workId}/editions.json?limit=20`,
    { allowNotFound: true },
  );
  if (!editions) return publicBookResponse(null);
  const entries = Array.isArray(editions?.entries)
    ? editions.entries
    : Array.isArray(editions?.docs)
      ? editions.docs
      : [];
  const archiveIdentifier = getEditionArchiveIdentifier(entries);
  if (archiveIdentifier) {
    return publicBookResponse({
      access: 'unknown',
      archiveIdentifier,
      previewPageUrl: `https://archive.org/details/${encodeURIComponent(archiveIdentifier)}`,
    });
  }

  const editionIsbns = normalizeBookIsbns(
    entries.flatMap((edition) => [
      ...(edition.isbn_13 || []),
      ...(edition.isbn_10 || []),
      ...(edition.isbn || []),
    ]),
  );
  if (editionIsbns.length === 0) return publicBookResponse(null);

  const params = new URLSearchParams({
    bibkeys: editionIsbns.map((isbn) => `ISBN:${isbn}`).join(','),
    jscmd: 'viewapi',
    format: 'json',
  });
  const data = await fetchOpenLibraryJson(
    `https://openlibrary.org/api/books?${params.toString()}`,
    { allowNotFound: true },
  );
  return publicBookResponse(parseBookPreviewResponse(data || {}, editionIsbns));
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return jsonResponse(null, 204);
    }
    if (request.method !== 'GET') {
      return jsonResponse({ error: 'Only GET requests are supported.' }, 405);
    }
    if (url.pathname === '/api/health') {
      return jsonResponse({ ok: true, service: 'studymate-books-api' });
    }

    try {
      if (url.pathname === '/api/books/search') {
        return await searchBooks(url);
      }
      if (url.pathname === '/api/books/preview') {
        return await findPreview(url);
      }
      return jsonResponse({ error: 'Not found.' }, 404);
    } catch (error) {
      const status = error instanceof UpstreamError ? error.status : 502;
      return jsonResponse(
        { error: error.message || 'Book service is temporarily unavailable.' },
        status,
      );
    }
  },
};
