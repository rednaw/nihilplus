export const SEMINAR_TIME_ZONE = 'Europe/Amsterdam';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

export interface ParsedDateValue {
  iso: string;
  timestamp: number;
  hasTime: boolean;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const dateTimeFormatters = new Map<string, Intl.DateTimeFormat>();
const calendarDateFormatters = new Map<string, Intl.DateTimeFormat>();

function getDateTimeFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = dateTimeFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    dateTimeFormatters.set(timeZone, formatter);
  }
  return formatter;
}

function getCalendarDateFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = calendarDateFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    calendarDateFormatters.set(timeZone, formatter);
  }
  return formatter;
}

function asString(value: unknown): string {
  return value === undefined || value === null ? '' : String(value).trim();
}

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  return [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

function isValidCivilDate(year: number, month: number, day: number, hour: number, minute: number): boolean {
  return (
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month) &&
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59
  );
}

function tzOffsetMs(instant: number, timeZone: string): number {
  const parts = getDateTimeFormatter(timeZone).formatToParts(new Date(instant));
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(
    value('year'),
    value('month') - 1,
    value('day'),
    value('hour'),
    value('minute'),
    value('second')
  );
  return asUtc - instant;
}

function zonedLocalToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string
): number {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute);
  const first = utcGuess - tzOffsetMs(utcGuess, timeZone);
  return utcGuess - tzOffsetMs(first, timeZone);
}

export function parseDateValue(raw: unknown, timeZone?: string): ParsedDateValue {
  const empty: ParsedDateValue = {
    iso: '',
    timestamp: 0,
    hasTime: false,
    year: 0,
    month: 0,
    day: 0,
    hour: 0,
    minute: 0
  };
  if (raw instanceof Date) {
    return {
      iso: raw.toISOString(),
      timestamp: raw.getTime(),
      hasTime: raw.getUTCHours() !== 0 || raw.getUTCMinutes() !== 0,
      year: raw.getUTCFullYear(),
      month: raw.getUTCMonth() + 1,
      day: raw.getUTCDate(),
      hour: raw.getUTCHours(),
      minute: raw.getUTCMinutes()
    };
  }
  const str = asString(raw);
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/);
  if (!match) {
    return { ...empty, iso: str };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hasTime = Boolean(match[4] && match[5]);
  const hour = hasTime ? Number(match[4]) : 0;
  const minute = hasTime ? Number(match[5]) : 0;
  if (!isValidCivilDate(year, month, day, hour, minute)) {
    return { ...empty, iso: str };
  }
  const timestamp = timeZone
    ? zonedLocalToUtcMs(year, month, day, hour, minute, timeZone)
    : Date.UTC(year, month - 1, day, hour, minute);
  return { iso: str, timestamp, hasTime, year, month, day, hour, minute };
}

export function formatDate(
  raw: unknown,
  includeTime = false,
  timeZone?: string
): { timestamp: number; formatted: string; iso: string } {
  const parsed = parseDateValue(raw, timeZone);
  if (!parsed.year) return { timestamp: 0, formatted: parsed.iso, iso: parsed.iso };
  const month = MONTHS[parsed.month - 1];
  if (includeTime) {
    const hh = String(parsed.hasTime ? parsed.hour : 0).padStart(2, '0');
    const mm = String(parsed.hasTime ? parsed.minute : 0).padStart(2, '0');
    return {
      timestamp: parsed.timestamp,
      formatted: `${parsed.day} ${month} ${parsed.year} ${hh}:${mm}`,
      iso: parsed.iso
    };
  }
  return {
    timestamp: parsed.timestamp,
    formatted: `${parsed.day} ${month} ${parsed.year}`,
    iso: parsed.iso
  };
}

function calendarDateInZone(now: number, timeZone: string): string {
  return getCalendarDateFormatter(timeZone).format(new Date(now));
}

export function formatEventWhen(
  startRaw: unknown,
  endRaw: unknown,
  timeZone = SEMINAR_TIME_ZONE
): { timestamp: number; formatted: string; iso: string; end: string } {
  const startParsed = parseDateValue(startRaw, timeZone);
  const start = formatDate(startRaw, startParsed.hasTime, timeZone);
  const endValue = asString(endRaw);
  if (!endValue) {
    return { timestamp: start.timestamp, formatted: start.formatted, iso: start.iso, end: '' };
  }
  const endParsed = parseDateValue(endRaw, timeZone);
  const end = formatDate(endRaw, startParsed.hasTime || endParsed.hasTime, timeZone);
  return {
    timestamp: start.timestamp,
    formatted:
      start.formatted && end.formatted ? `${start.formatted} – ${end.formatted}` : start.formatted,
    iso: start.iso,
    end: end.iso
  };
}

/**
 * Past after the end instant, or after the start when the end is missing.
 * A date-only deciding value stays current for that calendar day in Europe/Amsterdam.
 */
export function eventIsPast(start: unknown, end?: unknown, now = Date.now()): boolean {
  const deciding = asString(end) ? end : start;
  const parsed = parseDateValue(deciding, SEMINAR_TIME_ZONE);
  if (!parsed.year) return false;
  if (!parsed.hasTime) {
    const dateIso = `${parsed.year}-${String(parsed.month).padStart(2, '0')}-${String(parsed.day).padStart(2, '0')}`;
    return dateIso < calendarDateInZone(now, SEMINAR_TIME_ZONE);
  }
  return parsed.timestamp <= now;
}
