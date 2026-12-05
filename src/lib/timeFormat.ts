/**
 * Formats 24-hour SQL `time` strings (e.g. "15:00:00", "17:00:00", "15:00")
 * or existing 12-hour display strings into clean 12-hour AM/PM strings
 * without applying any browser timezone conversion.
 */
export function formatWeddingTimeDisplay(
  rawTime: string | null | undefined,
  fallback = ''
): string {
  const trimmed = rawTime?.trim();
  if (!trimmed) {
    return fallback ? formatWeddingTimeDisplay(fallback, '') : '';
  }

  // Match SQL time strings: "15:00:00", "17:00:00", "15:00", "09:30:00.000"
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/);
  if (match24) {
    const hour24 = Number(match24[1]);
    const minute = Number(match24[2]);
    if (hour24 >= 0 && hour24 <= 23 && minute >= 0 && minute <= 59) {
      const period = hour24 >= 12 ? 'PM' : 'AM';
      const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
      return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
    }
  }

  // Normalize existing 12-hour strings (preserving suffixes like "onwards")
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)(\b.*)?$/i);
  if (match12) {
    const hour = Number(match12[1]);
    const minute = Number(match12[2]);
    const period = match12[3].toUpperCase();
    const suffix = match12[4] ? match12[4] : '';
    if (hour >= 1 && hour <= 12 && minute >= 0 && minute <= 59) {
      return `${hour}:${String(minute).padStart(2, '0')} ${period}${suffix}`;
    }
  }

  return trimmed;
}
