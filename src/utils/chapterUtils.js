export const QUESTION_FORMATS = [
  'MCQ',
  'Numerical',
  'Short Answer',
  'Long Answer/Derivation',
  'Case-Based',
  'Other',
];

export function collapseWhitespace(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function getChapterLookupKey(subject, chapter) {
  const cleanSubject = collapseWhitespace(subject).toLowerCase();
  const cleanChapter = collapseWhitespace(chapter).toLowerCase();
  return `${cleanSubject}::${cleanChapter}`;
}

export function normalizeChapterLabel(rawName, referenceChapters = []) {
  const cleaned = collapseWhitespace(rawName);
  if (!cleaned) return '';

  const lower = cleaned.toLowerCase();
  const matched = referenceChapters.find(
    (item) => collapseWhitespace(item).toLowerCase() === lower
  );
  if (matched) {
    return collapseWhitespace(matched);
  }

  return cleaned;
}

export function deduplicateChapters(chapters, referenceChapters = []) {
  const seen = new Map();
  for (const raw of chapters || []) {
    const normalized = normalizeChapterLabel(raw, referenceChapters);
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, normalized);
    }
  }
  return Array.from(seen.values());
}
