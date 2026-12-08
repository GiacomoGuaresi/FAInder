import { describe, expect, it } from '@jest/globals';

import { formatVisitDate, visitDateOrToday } from '@/lib/dates';

describe('formatVisitDate', () => {
  it('returns null for empty or invalid dates', () => {
    expect(formatVisitDate('')).toBeNull();
    expect(formatVisitDate(undefined)).toBeNull();
    expect(formatVisitDate('not a date')).toBeNull();
  });

  it('formats a valid ISO date', () => {
    expect(formatVisitDate('2026-05-12T10:00:00.000Z')).toMatch(/2026/);
  });
});

describe('visitDateOrToday', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');
  it('returns the stored date when valid, otherwise now', () => {
    expect(visitDateOrToday('2026-05-12T10:00:00.000Z', now).toISOString()).toBe('2026-05-12T10:00:00.000Z');
    expect(visitDateOrToday('', now)).toBe(now);
    expect(visitDateOrToday('nope', now)).toBe(now);
  });
});
