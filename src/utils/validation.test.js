import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_FILE_SIZE_BYTES,
  validateResourceFile,
  validateResourceInput,
} from './validation.js';

test('accepts supported files and rejects unsupported or oversized ones', () => {
  assert.equal(validateResourceFile({ name: 'lecture.PDF', size: 10 }), null);
  assert.match(validateResourceFile({ name: 'program.exe', size: 10 }), /Unsupported file type/);
  assert.match(
    validateResourceFile({ name: 'lecture.pdf', size: MAX_FILE_SIZE_BYTES + 1 }),
    /larger than 50 MB/,
  );
});

test('validates resource units and progress bounds', () => {
  assert.deepEqual(
    validateResourceInput({
      title: ' Biology ',
      totalUnits: '300',
      currentUnit: '120',
      progressUnit: 'pages',
      targetDate: '',
    }),
    {},
  );

  const errors = validateResourceInput({
    title: ' ',
    totalUnits: '1.5',
    currentUnit: '2',
    progressUnit: 'pages',
    targetDate: 'not-a-date',
  });
  assert.equal(errors.title, 'Please enter a title for this resource.');
  assert.equal(errors.totalUnits, 'Total units must be a whole number.');
  assert.equal(errors.currentUnit, 'Cannot exceed total (1.5).');
  assert.equal(errors.targetDate, 'Please enter a valid target date.');
});
