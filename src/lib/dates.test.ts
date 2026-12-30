import { describe, expect, it } from 'vitest';
import { eventIsPast, formatDate, parseDateValue, SEMINAR_TIME_ZONE } from './dates.ts';

describe('parseDateValue', () => {
  it('parses date-only and date-time values', () => {
    expect(parseDateValue('2026-11-13')).toMatchObject({
      year: 2026,
      month: 11,
      day: 13,
      hasTime: false,
      timestamp: Date.UTC(2026, 10, 13)
    });
    expect(parseDateValue('2026-11-13 16:00')).toMatchObject({
      year: 2026,
      hour: 16,
      minute: 0,
      hasTime: true,
      timestamp: Date.UTC(2026, 10, 13, 16, 0)
    });
    expect(parseDateValue('2024-02-29').timestamp).toBe(Date.UTC(2024, 1, 29));
  });

  it('rejects leftover suffixes, timezone offsets, and out-of-range calendar values', () => {
    for (const raw of [
      '2026-13-01',
      '2026-02-31',
      '2025-02-29',
      '2026-11-13 25:00',
      '2026-11-13 16:99',
      '2026-11-13 16:00Z',
      '2026-11-13T16:00:00',
      '2026-11-13T16:00+01:00',
      '2026-11-13 extra'
    ]) {
      expect(parseDateValue(raw), raw).toMatchObject({ year: 0, timestamp: 0, iso: raw });
    }
  });
});

describe('formatDate and eventIsPast', () => {
  it('treats invalid dates as unformatted and not past', () => {
    expect(formatDate('2026-02-31')).toEqual({
      timestamp: 0,
      formatted: '2026-02-31',
      iso: '2026-02-31'
    });
    expect(eventIsPast('2026-02-31')).toBe(false);
    expect(formatDate('2026-11-13 16:00', true, SEMINAR_TIME_ZONE).formatted).toBe(
      '13 November 2026 16:00'
    );
  });
});
