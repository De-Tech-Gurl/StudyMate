export function normalizeBookIsbns(values = []) {
  const candidates = Array.isArray(values) ? values : [values];
  return [...new Set(candidates
    .map((value) => String(value || '').replace(/[^0-9Xx]/g, '').toUpperCase())
    .filter((value) => value.length === 10 || value.length === 13))]
    .slice(0, 5);
}

export function getArchiveIdentifier(previewUrl) {
  if (!previewUrl) return '';
  try {
    const url = new URL(previewUrl);
    if (
      url.protocol !== 'https:' ||
      !['archive.org', 'www.archive.org'].includes(url.hostname)
    ) {
      return '';
    }

    const match = url.pathname.match(/^\/details\/([A-Za-z0-9._-]+)\/?$/);
    return match?.[1] || '';
  } catch {
    return '';
  }
}

export function getArchiveReaderUrl(identifier) {
  if (!/^[A-Za-z0-9._-]+$/.test(identifier || '')) return '';
  return `https://archive.org/embed/${encodeURIComponent(identifier)}`;
}

export function parseBookPreviewResponse(data, isbns) {
  for (const isbn of normalizeBookIsbns(isbns)) {
    const book = data?.[`ISBN:${isbn}`];
    const archiveIdentifier = getArchiveIdentifier(book?.preview_url);
    if (
      archiveIdentifier &&
      ['full', 'restricted', 'borrowable'].includes(book.preview)
    ) {
      return {
        access: book.preview,
        archiveIdentifier,
        previewPageUrl: book.preview_url,
      };
    }
  }
  return null;
}

export function getEditionArchiveIdentifier(editions = []) {
  for (const edition of editions) {
    const candidates = [
      edition.ocaid,
      ...(Array.isArray(edition.ia) ? edition.ia : []),
      ...(Array.isArray(edition.identifiers?.internet_archive)
        ? edition.identifiers.internet_archive
        : []),
    ];
    const identifier = candidates.find((candidate) =>
      /^[A-Za-z0-9._-]+$/.test(String(candidate || '')),
    );
    if (identifier) return String(identifier);
  }
  return '';
}
