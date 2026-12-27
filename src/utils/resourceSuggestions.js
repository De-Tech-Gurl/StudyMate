const STOP_WORDS = new Set(
  'a about after again against all am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves'.split(
    ' ',
  ),
);

const WORD_PATTERN = /[A-Za-z]{2,}(?:['-][A-Za-z]{2,})*/g;
const FOCUSED_SUGGESTION_LIMIT = 5;
const IDLE_SUGGESTION_LIMIT = 5;

export function getResourceTermCandidates(resource, readingLogs = []) {
  if (!resource) return [];

  const notes = readingLogs
    .filter((log) => log.resourceId === resource.id)
    .map((log) => log.notes || '');
  const sourceText = [
    resource.title,
    resource.subject,
    resource.description,
    ...notes,
  ]
    .filter(Boolean)
    .join(' ');
  const terms = sourceText.match(WORD_PATTERN) || [];

  return [...new Set(terms.map((term) => term.toLowerCase()))].filter(
    (term) => !STOP_WORDS.has(term),
  );
}

function chooseRandom(items, random) {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

function sampleRandom(items, count, random) {
  const pool = [...items];
  const selected = [];

  while (pool.length > 0 && selected.length < count) {
    const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
    selected.push(pool.splice(index, 1)[0]);
  }

  return selected;
}

function makeSuggestion(resource, term) {
  return {
    term,
    resourceId: resource.id,
    resourceTitle: resource.title,
  };
}

function getFallbackTerm(resource) {
  return resource.title?.match(WORD_PATTERN)?.[0]?.toLowerCase() || resource.title;
}

export function getResourceSuggestions({
  resources = [],
  readingLogs = [],
  focusedResourceId = '',
  random = Math.random,
} = {}) {
  const focusedResource = resources.find(
    (resource) => resource.id === focusedResourceId,
  );

  if (focusedResource) {
    const candidates = getResourceTermCandidates(focusedResource, readingLogs);
    const terms = candidates.length ? candidates : [getFallbackTerm(focusedResource)];
    return sampleRandom(terms, FOCUSED_SUGGESTION_LIMIT, random).map((term) =>
      makeSuggestion(focusedResource, term),
    );
  }

  const sampledResources = sampleRandom(resources, resources.length, random);
  const selectedTerms = new Set();
  const suggestions = [];

  for (const resource of sampledResources) {
    if (suggestions.length >= IDLE_SUGGESTION_LIMIT) break;
    const candidates = getResourceTermCandidates(resource, readingLogs);
    const terms = candidates.length ? candidates : [getFallbackTerm(resource)];
    const uniqueTerms = terms.filter((term) => !selectedTerms.has(term));
    if (uniqueTerms.length === 0) continue;

    const term = chooseRandom(uniqueTerms, random);
    selectedTerms.add(term);
    suggestions.push(makeSuggestion(resource, term));
  }

  return suggestions;
}
