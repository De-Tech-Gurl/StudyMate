import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getArchiveIdentifier,
  getArchiveReaderUrl,
  getEditionArchiveIdentifier,
  normalizeBookIsbns,
  parseBookPreviewResponse,
} from './openLibraryPreview.js';

test('normalizes and limits candidate ISBN identifiers', () => {
  assert.deepEqual(
    normalizeBookIsbns(['978-0-14-032872-1', '9780140328721', '0-14-032872-X', 'bad']),
    ['9780140328721', '014032872X'],
  );
});

test('accepts only secure Internet Archive detail links as reader sources', () => {
  assert.equal(
    getArchiveIdentifier('https://archive.org/details/book_identifier'),
    'book_identifier',
  );
  assert.equal(getArchiveIdentifier('http://archive.org/details/book'), '');
  assert.equal(getArchiveIdentifier('https://example.com/details/book'), '');
  assert.equal(getArchiveReaderUrl('bad/id'), '');
  assert.equal(getArchiveReaderUrl('book_identifier'), 'https://archive.org/embed/book_identifier');
});

test('returns full and restricted previews but skips non-readable entries', () => {
  const isbns = ['9780140328721', '9780306406157'];
  assert.deepEqual(
    parseBookPreviewResponse({
      'ISBN:9780140328721': {
        preview: 'noview',
        preview_url: 'https://openlibrary.org/books/OL1M',
      },
      'ISBN:9780306406157': {
        preview: 'restricted',
        preview_url: 'https://archive.org/details/book_identifier',
      },
    }, isbns),
    {
      access: 'restricted',
      archiveIdentifier: 'book_identifier',
      previewPageUrl: 'https://archive.org/details/book_identifier',
    },
  );
  assert.equal(
    parseBookPreviewResponse({
      'ISBN:9780140328721': {
        preview: 'noview',
        preview_url: 'https://archive.org/details/no_readable_preview',
      },
    }, ['9780140328721']),
    null,
  );
});

test('finds an archive identifier in edition metadata for legacy imports', () => {
  assert.equal(
    getEditionArchiveIdentifier([
      { title: 'Recent edition' },
      { ocaid: 'archive_edition-123' },
    ]),
    'archive_edition-123',
  );
});
