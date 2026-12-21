import { describe, expect, it } from 'vitest';
import {
  DISTRICT_LABELS,
  SKILL_LEVELS,
  formatDistrict,
  formatGender,
  formatGenderPolicy,
  formatPlayType,
  formatSkill,
  getFriendlyError,
  skillRank,
} from '../lib/constants';

describe('domain constants and formatters', () => {
  it('maintains strictly increasing skill ranks across all 19 levels', () => {
    expect(SKILL_LEVELS).toHaveLength(19);
    for (let i = 1; i < SKILL_LEVELS.length; i += 1) {
      expect(SKILL_LEVELS[i].rank).toBeGreaterThan(SKILL_LEVELS[i - 1].rank);
    }
    expect(formatSkill('TBK_PLUS')).toBe('TBK+');
    expect(skillRank('NEWBIE')).toBe(1);
    expect(skillRank('T_PLUS')).toBe(19);
  });

  it('formats districts, gender, policies, and play types', () => {
    expect(Object.keys(DISTRICT_LABELS)).toHaveLength(10);
    expect(formatDistrict('CAU_GIAY')).toBe('Cầu Giấy');
    expect(formatDistrict('UNKNOWN_CODE')).toBe('UNKNOWN_CODE');
    expect(formatGender('MALE')).toBe('Nam');
    expect(formatGender('FEMALE')).toBe('Nữ');
    expect(formatGender('UNSPECIFIED')).toBe('Chưa chọn');
    expect(formatGenderPolicy('MALE_ONLY')).toBe('Chỉ Nam');
    expect(formatGenderPolicy('FEMALE_ONLY')).toBe('Chỉ Nữ');
    expect(formatGenderPolicy('ANY')).toBe('Cả Nam & Nữ');
    expect(formatPlayType('DOUBLES')).toBe('Đôi (4P)');
    expect(formatPlayType('SINGLES')).toBe('Đơn (2P)');
  });

  it('maps known API error codes to Vietnamese messages and falls back safely', () => {
    expect(getFriendlyError('SESSION_FULL')).toContain('đủ người');
    expect(getFriendlyError('DATABASE_BUSY')).toContain('đồng thời');
    expect(getFriendlyError('UNKNOWN_CODE', 'Lỗi tùy chỉnh')).toBe('Lỗi tùy chỉnh');
    expect(getFriendlyError()).toContain('MatchMate');
  });
});
