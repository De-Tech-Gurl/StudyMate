export const ALLOWED_FILE_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.txt',
  '.md',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
];

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB local IndexedDB limit

export function validateResourceFile(file) {
  if (!file) return null;

  const lowerName = (file.name || '').toLowerCase();
  const hasAllowedExt = ALLOWED_FILE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  if (!hasAllowedExt) {
    return `Unsupported file type. Allowed: ${ALLOWED_FILE_EXTENSIONS.join(', ')}`;
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'File is larger than 50 MB. Please choose a smaller document.';
  }

  return null;
}

export function validateResourceInput(input) {
  const errors = {};

  if (!input.title || !input.title.trim()) {
    errors.title = 'Please enter a title for this resource.';
  }

  const totalUnits = Number(input.totalUnits);
  if (!Number.isFinite(totalUnits) || totalUnits < 1) {
    errors.totalUnits = `Enter total ${input.progressUnit || 'pages'} (at least 1).`;
  } else if (!Number.isInteger(totalUnits)) {
    errors.totalUnits = 'Total units must be a whole number.';
  }

  const currentUnit = Number(input.currentUnit ?? 0);
  if (!Number.isFinite(currentUnit) || currentUnit < 0) {
    errors.currentUnit = 'Current progress cannot be negative.';
  } else if (!Number.isInteger(currentUnit)) {
    errors.currentUnit = 'Current progress must be a whole number.';
  } else if (Number.isFinite(totalUnits) && totalUnits >= 1 && currentUnit > totalUnits) {
    errors.currentUnit = `Cannot exceed total (${totalUnits}).`;
  }

  if (input.targetDate && Number.isNaN(Date.parse(input.targetDate))) {
    errors.targetDate = 'Please enter a valid target date.';
  }

  return errors;
}
