import type { DisplayStatus, Gender, GenderPolicy, ParticipationStatus, PlayType, SkillLevel } from '../types/api';

export interface SkillMeta {
  code: SkillLevel;
  short: string;
  rank: number;
  group: string;
}

export const SKILL_LEVELS: SkillMeta[] = [
  { code: 'NEWBIE', short: 'NEWBIE', rank: 1, group: 'Mới tập' },
  { code: 'Y_MINUS', short: 'Y-', rank: 2, group: 'Yếu' },
  { code: 'Y', short: 'Y', rank: 3, group: 'Yếu' },
  { code: 'Y_PLUS', short: 'Y+', rank: 4, group: 'Yếu' },
  { code: 'TBY_MINUS', short: 'TBY-', rank: 5, group: 'TB Yếu' },
  { code: 'TBY', short: 'TBY', rank: 6, group: 'TB Yếu' },
  { code: 'TBY_PLUS', short: 'TBY+', rank: 7, group: 'TB Yếu' },
  { code: 'TB_MINUS', short: 'TB-', rank: 8, group: 'Trung bình' },
  { code: 'TB', short: 'TB', rank: 9, group: 'Trung bình' },
  { code: 'TB_PLUS', short: 'TB+', rank: 10, group: 'Trung bình' },
  { code: 'TBK_MINUS', short: 'TBK-', rank: 11, group: 'TB Khá' },
  { code: 'TBK', short: 'TBK', rank: 12, group: 'TB Khá' },
  { code: 'TBK_PLUS', short: 'TBK+', rank: 13, group: 'TB Khá' },
  { code: 'K_MINUS', short: 'K-', rank: 14, group: 'Khá' },
  { code: 'K', short: 'K', rank: 15, group: 'Khá' },
  { code: 'K_PLUS', short: 'K+', rank: 16, group: 'Khá' },
  { code: 'T_MINUS', short: 'T-', rank: 17, group: 'Tốt' },
  { code: 'T', short: 'T', rank: 18, group: 'Tốt' },
  { code: 'T_PLUS', short: 'T+', rank: 19, group: 'Tốt' },
];

export const SKILL_BY_CODE: Record<SkillLevel, SkillMeta> = SKILL_LEVELS.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<SkillLevel, SkillMeta>,
);

export function formatSkill(code: SkillLevel): string {
  return SKILL_BY_CODE[code]?.short ?? code;
}

export function skillRank(code: SkillLevel): number {
  return SKILL_BY_CODE[code]?.rank ?? 0;
}

export const DISTRICT_LABELS: Record<string, string> = {
  CAU_GIAY: 'Cầu Giấy',
  DONG_DA: 'Đống Đa',
  BA_DINH: 'Ba Đình',
  HOAN_KIEM: 'Hoàn Kiếm',
  HAI_BA_TRUNG: 'Hai Bà Trưng',
  THANH_XUAN: 'Thanh Xuân',
  HA_DONG: 'Hà Đông',
  LONG_BIEN: 'Long Biên',
  NAM_TU_LIEM: 'Nam Từ Liêm',
  TAY_HO: 'Tây Hồ',
};

export function formatDistrict(code: string): string {
  return DISTRICT_LABELS[code] ?? code;
}

export function formatGender(g: Gender): string {
  if (g === 'MALE') return 'Nam';
  if (g === 'FEMALE') return 'Nữ';
  return 'Chưa chọn';
}

export function formatGenderPolicy(policy: GenderPolicy): string {
  if (policy === 'MALE_ONLY') return 'Chỉ Nam';
  if (policy === 'FEMALE_ONLY') return 'Chỉ Nữ';
  return 'Cả Nam & Nữ';
}

export function formatPlayType(pt: PlayType): string {
  return pt === 'DOUBLES' ? 'Đôi (4P)' : 'Đơn (2P)';
}

export const DISPLAY_STATUS_META: Record<
  DisplayStatus,
  { label: string; bg: string; text: string }
> = {
  AVAILABLE: { label: 'Còn chỗ', bg: 'bg-[#E8F9EE]', text: 'text-[#16A34A]' },
  FULL: { label: 'Đã đủ', bg: 'bg-[#FEECEC]', text: 'text-[#EF4444]' },
  STARTED: { label: 'Đang diễn ra', bg: 'bg-[#FFF2D8]', text: 'text-[#D97706]' },
  ENDED: { label: 'Đã kết thúc', bg: 'bg-[#F1F3F7]', text: 'text-[#525866]' },
  CANCELLED: { label: 'Đã hủy', bg: 'bg-[#FEECEC]', text: 'text-[#EF4444]' },
};

export const PARTICIPATION_STATUS_META: Record<
  ParticipationStatus,
  { label: string; bg: string; text: string }
> = {
  PENDING: { label: 'Chờ duyệt', bg: 'bg-[#FFF2D8]', text: 'text-[#FF8A1F]' },
  ACCEPTED: { label: 'Đã duyệt', bg: 'bg-[#E8F9EE]', text: 'text-[#16A34A]' },
  REJECTED: { label: 'Từ chối', bg: 'bg-[#FEECEC]', text: 'text-[#EF4444]' },
  CANCELLED: { label: 'Đã rút', bg: 'bg-[#F1F3F7]', text: 'text-[#8A909E]' },
};

const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn hoặc thiếu token. Vui lòng đăng nhập lại.',
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  EMAIL_ALREADY_EXISTS: 'Email này đã được đăng ký trước đó.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  VENUE_NOT_FOUND: 'Không tìm thấy sân cầu lông đã chọn.',
  VENUE_INACTIVE: 'Sân cầu lông này hiện đang tạm ngừng hoạt động.',
  SESSION_NOT_FOUND: 'Không tìm thấy kèo cầu lông này.',
  SESSION_CANCELLED: 'Kèo này đã bị hủy.',
  SESSION_ALREADY_STARTED: 'Kèo đã tới giờ bắt đầu nên không thể thay đổi.',
  SESSION_FULL: 'Kèo đã đủ người tham gia.',
  PARTICIPATION_NOT_FOUND: 'Không tìm thấy lượt tham gia này.',
  PARTICIPATION_ALREADY_EXISTS: 'Bạn đã có lượt tham gia đang hoạt động trong kèo này.',
  HOST_PARTICIPATION_REQUIRED: 'Host không thể tự rút lượt riêng — hãy dùng nút Hủy toàn bộ kèo.',
  PROFILE_INCOMPLETE: 'Hồ sơ tài khoản thiếu trình độ hoặc giới tính.',
  ELIGIBILITY_MISMATCH: 'Trình độ hoặc giới tính của bạn không khớp điều kiện của kèo.',
  TIME_CONFLICT: 'Khung giờ này bị trùng với một kèo ACCEPTED khác của bạn.',
  INVALID_STATE: 'Trạng thái lượt đã thay đổi, vui lòng tải lại kèo.',
  INVALID_TIME_WINDOW: 'Khung giờ phải nằm trong tương lai và kéo dài từ 60 đến 240 phút.',
  VALIDATION_ERROR: 'Dữ liệu gửi lên chưa hợp lệ. Hãy kiểm tra lại các trường nhập.',
  DATABASE_BUSY: 'Hệ thống đang xử lý đồng thời nhiều lượt ghi. Vui lòng thử lại sau 1 giây.',
};

export function getFriendlyError(code?: string, fallback?: string): string {
  if (code && ERROR_MESSAGES[code]) {
    return ERROR_MESSAGES[code];
  }
  return fallback || 'Đã có lỗi xảy ra khi kết nối backend MatchMate.';
}
