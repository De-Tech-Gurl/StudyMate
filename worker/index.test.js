import assert from 'node:assert/strict';
import test from 'node:test';
import worker from './index.js';

async function withMockFetch(mockFetch, callback) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mockFetch;
  try {
    await callback();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('health endpoint responds without contacting the upstream API', async () => {
  const response = await worker.fetch(new Request('https://worker.test/api/health'));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    ok: true,
    service: 'studymate-books-api',
  });
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), '*');
});

test('search endpoint validates input and caps the requested result count', async () => {
  let upstreamUrl;
  await withMockFetch(async (url) => {
    upstreamUrl = new URL(url);
    return jsonResponse({ numFound: 0, docs: [] });
  }, async () => {
    const invalid = await worker.fetch(
      new Request('https://worker.test/api/books/search?q='),
    );
    assert.equal(invalid.status, 400);

    const response = await worker.fetch(
      new Request('https://worker.test/api/books/search?q=biology&limit=100'),
    );
    assert.equal(response.status, 200);
    assert.equal(upstreamUrl.hostname, 'openlibrary.org');
    assert.equal(upstreamUrl.searchParams.get('q'), 'biology');
    assert.equal(upstreamUrl.searchParams.get('limit'), '20');
    assert.ok(upstreamUrl.searchParams.get('fields').includes('isbn'));
  });
});

test('preview endpoint returns only a validated Open Library preview record', async () => {
  await withMockFetch(async (url) => {
    const requestUrl = new URL(url);
    assert.equal(requestUrl.hostname, 'openlibrary.org');
    return jsonResponse({
      'ISBN:9780306406157': {
        preview: 'restricted',
        preview_url: 'https://archive.org/details/sample_book_id',
      },
    });
  }, async () => {
    const response = await worker.fetch(
      new Request(
        'https://worker.test/api/books/preview?isbns=9780306406157&workId=OL1W',
      ),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      access: 'restricted',
      archiveIdentifier: 'sample_book_id',
      previewPageUrl: 'https://archive.org/details/sample_book_id',
    });
  });
});

test('preview endpoint falls back to work editions when an ISBN record is missing', async () => {
  await withMockFetch(async (url) => {
    const requestUrl = new URL(url);
    if (requestUrl.pathname === '/api/books') return jsonResponse({}, 404);
    assert.equal(requestUrl.pathname, '/works/OL1W/editions.json');
    return jsonResponse({
      entries: [{ ocaid: 'sample_edition' }],
    });
  }, async () => {
    const response = await worker.fetch(
      new Request(
        'https://worker.test/api/books/preview?isbns=9780306406157&workId=OL1W',
      ),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      access: 'unknown',
      archiveIdentifier: 'sample_edition',
      previewPageUrl: 'https://archive.org/details/sample_edition',
    });
  });
});

test('preview endpoint returns no preview when optional Open Library records are missing', async () => {
  await withMockFetch(async () => jsonResponse({}, 404), async () => {
    const response = await worker.fetch(
      new Request('https://worker.test/api/books/preview?isbns=9780306406157'),
    );
    assert.equal(response.status, 200);
    assert.equal(await response.json(), null);
  });
});

test('preflight and unsupported methods are handled without an upstream request', async () => {
  const options = await worker.fetch(
    new Request('https://worker.test/api/books/search', { method: 'OPTIONS' }),
  );
  assert.equal(options.status, 204);
  assert.equal(options.headers.get('Access-Control-Allow-Methods'), 'GET, OPTIONS');

  const post = await worker.fetch(
    new Request('https://worker.test/api/books/search', { method: 'POST' }),
  );
  assert.equal(post.status, 405);
});
