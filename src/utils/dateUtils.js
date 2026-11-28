/**
 * Returns today's date in YYYY-MM-DD format using the user's local timezone
 * without UTC conversion (preventing off-by-one-day shifts).
 */
export function getTodayLocalDate(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Verifies a string is a valid calendar date in strict YYYY-MM-DD format.
 */
export function isValidIsoCalendarDate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const candidate = new Date(year, month - 1, day);
  return (
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day
  );
}

/**
 * Validates an assessment date string against local calendar rules and today's date.
 * Returns an error message string, or '' when valid.
 */
export function validateTestDate(dateStr, now = new Date()) {
  const trimmed = typeof dateStr === 'string' ? dateStr.trim() : '';
  if (!trimmed) {
    return 'Please select the date the assessment was taken.';
  }
  if (!isValidIsoCalendarDate(trimmed)) {
    return 'Please enter a valid assessment date.';
  }
  const today = getTodayLocalDate(now);
  if (trimmed > today) {
    return 'Test date cannot be in the future.';
  }
  return '';
}
