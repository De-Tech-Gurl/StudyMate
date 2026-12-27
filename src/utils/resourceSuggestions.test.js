import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getResourceSuggestions,
  getResourceTermCandidates,
} from './resourceSuggestions.js';

test('extracts useful terms from resource metadata and only its reading notes', () => {
  const terms = getResourceTermCandidates(
    {
      id: 'algorithms',
      title: 'The Algorithms of Graph Theory',
      subject: 'Discrete Mathematics',
      description: 'Explore shortest paths.',
    },
    [
      { resourceId: 'algorithms', notes: 'Dijkstra finds efficient paths.' },
      { resourceId: 'other', notes: 'Ignore this unrelated resource.' },
    ],
  );

  assert.deepEqual(terms, [
    'algorithms',
    'graph',
    'theory',
    'discrete',
    'mathematics',
    'explore',
    'shortest',
    'paths',
    'dijkstra',
    'finds',
    'efficient',
  ]);
});

test('focused suggestions come only from the focused resource', () => {
  const suggestions = getResourceSuggestions({
    resources: [
      { id: 'focused', title: 'Linear Algebra' },
      { id: 'other', title: 'Organic Chemistry' },
    ],
    focusedResourceId: 'focused',
    random: () => 0,
  });

  assert.deepEqual(
    suggestions.map(({ term, resourceId }) => ({ term, resourceId })),
    [
      { term: 'linear', resourceId: 'focused' },
      { term: 'algebra', resourceId: 'focused' },
    ],
  );
});

test('focused suggestions return at most five distinct terms', () => {
  const suggestions = getResourceSuggestions({
    resources: [
      {
        id: 'focused',
        title: 'Linear Algebra Matrix Vector Determinant Eigenvalue Transformation',
      },
    ],
    focusedResourceId: 'focused',
    random: () => 0,
  });

  assert.equal(suggestions.length, 5);
  assert.equal(new Set(suggestions.map(({ term }) => term)).size, 5);
  assert.ok(suggestions.every(({ resourceId }) => resourceId === 'focused'));
});

test('idle suggestions choose one labeled term from every resource', () => {
  const suggestions = getResourceSuggestions({
    resources: [
      { id: 'math', title: 'Linear Algebra' },
      { id: 'biology', title: 'Cell Biology' },
    ],
    random: () => 0,
  });

  assert.deepEqual(suggestions, [
    { term: 'linear', resourceId: 'math', resourceTitle: 'Linear Algebra' },
    { term: 'cell', resourceId: 'biology', resourceTitle: 'Cell Biology' },
  ]);
});

test('suggestions never exceed five distinct terms across the library', () => {
  const suggestions = getResourceSuggestions({
    resources: [
      { id: 'one', title: 'Linear Algebra' },
      { id: 'two', title: 'Organic Chemistry' },
      { id: 'three', title: 'Cell Biology' },
      { id: 'four', title: 'Classical Mechanics' },
      { id: 'five', title: 'Number Theory' },
      { id: 'six', title: 'Network Security' },
    ],
    random: () => 0,
  });
  const terms = suggestions.map(({ term }) => term);

  assert.equal(suggestions.length, 5);
  assert.equal(new Set(terms).size, 5);
});

test('duplicate idle terms are skipped in favor of distinct terms', () => {
  const suggestions = getResourceSuggestions({
    resources: [
      { id: 'one', title: 'Cell Biology' },
      { id: 'two', title: 'Cell Structure' },
    ],
    random: () => 0,
  });

  assert.equal(suggestions.length, 2);
  assert.equal(new Set(suggestions.map(({ term }) => term)).size, 2);
});

test('falls back to one title word when no candidate terms remain', () => {
  const suggestions = getResourceSuggestions({
    resources: [{ id: 'intro', title: 'The And' }],
  });

  assert.deepEqual(suggestions, [
    { term: 'the', resourceId: 'intro', resourceTitle: 'The And' },
  ]);
});
