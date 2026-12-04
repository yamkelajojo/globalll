import { describe, expect, it } from 'vitest';
import { formatDayMonth, formatFullDate, formatIsoDay, formatRelativeDay } from '../dates';

const ISO = '2026-12-01T09:00:00Z';

describe('date formatting', () => {
  it('formats a full readable date', () => {
    expect(formatFullDate(ISO)).toBe('1 December 2026');
  });

  it('formats a compact day and month', () => {
    expect(formatDayMonth(ISO)).toBe('1 Dec');
  });

  it('formats an ISO day key', () => {
    expect(formatIsoDay(ISO)).toBe('2026-12-01');
  });

  it('describes today and yesterday relative to a reference date', () => {
    expect(formatRelativeDay(ISO, new Date('2026-12-01T12:00:00Z'))).toBe('Today');
    expect(formatRelativeDay(ISO, new Date('2026-12-02T12:00:00Z'))).toBe('Yesterday');
  });

  it('falls back to an absolute date beyond two days', () => {
    expect(formatRelativeDay(ISO, new Date('2026-12-10T12:00:00Z'))).toBe('1 Dec 2026');
  });

  it('returns an em dash for invalid input rather than throwing', () => {
    expect(formatFullDate('not-a-date')).toBe('—');
  });
});
