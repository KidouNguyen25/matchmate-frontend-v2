import { describe, expect, it } from 'vitest';
import {
  buildNextDays,
  formatCompactVnd,
  formatDayShort,
  formatDurationMinutes,
  formatTimeRange,
  formatVnd,
  getAvatarPastel,
  getInitials,
  localDatetimeToUtcIso,
} from '../lib/format';

describe('format utilities', () => {
  it('formats VND amounts cleanly', () => {
    expect(formatVnd(60000)).toMatch(/60[.,]000đ/);
    expect(formatCompactVnd(60000)).toBe('60k');
    expect(formatCompactVnd(45500)).toMatch(/45[.,]500đ/);
  });

  it('formats durations and handles invalid ISO dates', () => {
    expect(formatDurationMinutes('2030-11-02T12:00:00Z', '2030-11-02T14:00:00Z')).toBe(120);
    expect(formatDurationMinutes('2030-11-02T14:00:00Z', '2030-11-02T12:00:00Z')).toBe(0);
    expect(formatDurationMinutes('invalid', '2030-11-02T14:00:00Z')).toBe(0);
    expect(formatDayShort('not-a-date')).toBe('');
    expect(formatTimeRange('not-a-date', '2030-11-02T14:00:00Z')).toBe('');
    expect(formatTimeRange('2030-11-02T12:00:00Z', '2030-11-02T14:00:00Z')).toMatch(
      /^\d{2}:\d{2}–\d{2}:\d{2}$/,
    );
  });

  it('derives initials and deterministic avatar pastel colors', () => {
    expect(getInitials('Nguyễn Văn An')).toBe('NA');
    expect(getInitials('An')).toBe('AN');
    expect(getInitials('   ')).toBe('MM');
    expect(getAvatarPastel(42)).toBe(getAvatarPastel(42));
    expect(getAvatarPastel('player-1')).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('converts local datetime to UTC ISO and rejects invalid strings', () => {
    const iso = localDatetimeToUtcIso('2030-11-02T19:00');
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(() => localDatetimeToUtcIso('invalid-date')).toThrow();
  });

  it('builds upcoming day filter options', () => {
    const days = buildNextDays(5);
    expect(days).toHaveLength(5);
    expect(new Set(days.map((d) => d.key)).size).toBe(5);
  });
});
