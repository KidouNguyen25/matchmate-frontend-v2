import { motion } from 'framer-motion';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ErrorBanner } from '../components/SharedUI';
import { SkillSelect } from '../components/SkillSelect';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  formatDistrict,
  formatSkill,
  skillRank,
} from '../lib/constants';
import {
  formatDurationMinutes,
  getDefaultFutureWindow,
  localDatetimeToUtcIso,
  toDatetimeLocalValue,
} from '../lib/format';
import { PLAYFUL_SPRING } from '../lib/motion';
import type { GenderPolicy, PlayType, SkillLevel, VenueView } from '../types/api';

interface PrefillState {
  venue_id?: number;
  starts_at?: string;
  ends_at?: string;
  play_type?: PlayType;
  fee_male_vnd?: number;
  fee_female_vnd?: number;
  min_level?: SkillLevel;
  max_level?: SkillLevel;
  gender_policy?: GenderPolicy;
  title?: string;
}

export function CreateSessionPage() {
  const { token, isAuthenticated, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = (location.state as PrefillState | null) || null;
  const defaultWin = useMemo(() => getDefaultFutureWindow(), []);

  const [venues, setVenues] = useState<VenueView[]>([]);
  const [venueId, setVenueId] = useState<number>(prefill?.venue_id || 0);
  const [title, setTitle] = useState<string>(prefill?.title || 'Kèo Đôi Giao Lưu Cuối Tuần');
  const [notes, setNotes] = useState<string>('');
  const [playType, setPlayType] = useState<PlayType>(prefill?.play_type || 'DOUBLES');
  const [startLocal, setStartLocal] = useState<string>(
    prefill?.starts_at ? toDatetimeLocalValue(new Date(prefill.starts_at)) : defaultWin.startLocal,
  );
  const [endLocal, setEndLocal] = useState<string>(
    prefill?.ends_at ? toDatetimeLocalValue(new Date(prefill.ends_at)) : defaultWin.endLocal,
  );
  const [feeMale, setFeeMale] = useState<string>(String(prefill?.fee_male_vnd ?? 75000));
  const [feeFemale, setFeeFemale] = useState<string>(String(prefill?.fee_female_vnd ?? 55000));
  const [minLevel, setMinLevel] = useState<SkillLevel>(
    prefill?.min_level || profile?.skill_level || 'TB',
  );
  const [maxLevel, setMaxLevel] = useState<SkillLevel>(
    prefill?.max_level || profile?.skill_level || 'TBK_PLUS',
  );
  const [genderPolicy, setGenderPolicy] = useState<GenderPolicy>(prefill?.gender_policy || 'ANY');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    api
      .listVenues({ limit: 100 })
      .then((res) => {
        setVenues(res.items);
        if (!venueId && res.items.length > 0) {
          setVenueId(res.items[0].id);
        }
      })
      .catch((err) => setError(err));
  }, [venueId]);

  if (!isAuthenticated) {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center space-y-4">
          <h1 className="font-display text-2xl font-extrabold text-[#111318]">
            Đăng nhập để tạo kèo mới
          </h1>
          <p className="text-xs text-[#525866]">
            Khi tạo kèo, hệ thống tự động ghi nhận lượt của bạn là Host (ACCEPTED).
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate('/auth', { state: { from: '/sessions/new' } })}
            className="flex h-12 w-full items-center justify-center rounded-full bg-[#111318] text-sm font-bold text-white"
          >
            Đăng nhập ngay
          </motion.button>
        </div>
      </AppShell>
    );
  }

  const durationMin = (() => {
    try {
      return formatDurationMinutes(
        localDatetimeToUtcIso(startLocal),
        localDatetimeToUtcIso(endLocal),
      );
    } catch {
      return 0;
    }
  })();

  const durationValid = durationMin >= 60 && durationMin <= 240;
  const levelValid = skillRank(minLevel) <= skillRank(maxLevel);
  const selectedVenue = venues.find((v) => v.id === venueId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);

    if (!venueId) {
      setError('Vui lòng chọn sân cầu lông.');
      return;
    }
    if (!durationValid) {
      setError('Thời lượng kèo phải nằm trong khoảng 60–240 phút.');
      return;
    }
    if (!levelValid) {
      setError('Trình tối thiểu không được cao hơn trình tối đa.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createSession(
        {
          venue_id: venueId,
          title,
          notes,
          starts_at: localDatetimeToUtcIso(startLocal),
          ends_at: localDatetimeToUtcIso(endLocal),
          play_type: playType,
          fee_male_vnd: Math.max(0, Math.trunc(Number(feeMale) || 0)),
          fee_female_vnd: Math.max(0, Math.trunc(Number(feeFemale) || 0)),
          min_level: minLevel,
          max_level: maxLevel,
          gender_policy: genderPolicy,
        },
        token,
      );
      navigate(`/sessions/${created.id}`, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell hideChrome hideTabBar>
      <div className="px-5 pt-4 pb-8 space-y-4">
        <div className="flex items-center justify-between">
          <motion.div whileTap={{ scale: 0.9 }}>
            <Link
              to="/"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F6FA] text-[#111318] hover:bg-[#ECEFF4]"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </Link>
          </motion.div>
          <h1 className="font-display text-lg font-extrabold text-[#111318]">Tạo kèo mới</h1>
          <span className="w-9" />
        </div>

        {/* Reactive Live Preview Card */}
        <motion.div
          key={`${playType}-${selectedVenue?.id}-${durationMin}`}
          initial={{ scale: 0.985 }}
          animate={{ scale: 1 }}
          transition={PLAYFUL_SPRING}
          className="rounded-[22px] bg-[#FFF2D8] p-4 text-center space-y-1"
        >
          <p className="font-display text-[17px] font-extrabold text-[#111318]">
            {title.trim() || 'Tên kèo cầu lông'}
          </p>
          <p className="text-xs font-semibold text-[#525866]">
            {selectedVenue ? selectedVenue.name : 'Chọn sân'} •{' '}
            {durationMin > 0 ? `${durationMin} phút` : 'Chưa hợp lệ'} •{' '}
            {playType === 'DOUBLES' ? 'Đôi 4P' : 'Đơn 2P'}
          </p>
        </motion.div>

        <ErrorBanner error={error} onDismiss={() => setError(null)} />

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Spring Radio Option Cards */}
          <div className="space-y-2">
            {(
              [
                ['DOUBLES', 'Kèo Đôi', '4 người'],
                ['SINGLES', 'Kèo Đơn', '2 người'],
              ] as const
            ).map(([code, label, cap]) => {
              const selected = playType === code;
              return (
                <motion.button
                  key={code}
                  type="button"
                  whileTap={{ scale: 0.975 }}
                  transition={PLAYFUL_SPRING}
                  onClick={() => setPlayType(code)}
                  className={`flex w-full items-center justify-between rounded-[18px] px-4 py-3 text-left transition-colors ${
                    selected
                      ? 'border-2 border-[#FF8A1F] bg-white shadow-card-soft'
                      : 'border-2 border-transparent bg-[#F5F6FA]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <motion.span
                      animate={selected ? { scale: [0.8, 1.15, 1] } : { scale: 1 }}
                      transition={PLAYFUL_SPRING}
                      className={`flex h-5 w-5 items-center justify-center rounded-full ${
                        selected
                          ? 'bg-[#FF8A1F] text-white'
                          : 'border border-[#CBD5E1] bg-white'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </motion.span>
                    <span className="text-[13px] font-bold text-[#111318]">{label}</span>
                  </span>
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      selected ? 'text-[#FF8A1F]' : 'text-[#8A909E]'
                    }`}
                  >
                    {cap}
                  </span>
                </motion.button>
              );
            })}
          </div>

          <label className="block rounded-2xl bg-[#F5F6FA] px-4 py-2.5 focus-within:ring-2 focus-within:ring-[#111318]">
            <span className="block text-[11px] font-semibold text-[#8A909E]">Tên kèo</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              required
              className="mt-1 w-full bg-transparent text-sm font-bold text-[#111318] focus:outline-none"
            />
          </label>

          <label className="block rounded-2xl bg-[#F5F6FA] px-4 py-2.5">
            <span className="block text-[11px] font-semibold text-[#8A909E]">Sân cầu lông</span>
            <select
              value={venueId}
              onChange={(e) => setVenueId(Number(e.target.value))}
              required
              className="mt-1 w-full bg-transparent text-sm font-bold text-[#111318] focus:outline-none"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} — {formatDistrict(v.district_code)}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block rounded-2xl bg-[#F5F6FA] px-3.5 py-2.5">
              <span className="block text-[11px] font-semibold text-[#8A909E]">Bắt đầu</span>
              <input
                type="datetime-local"
                value={startLocal}
                onChange={(e) => setStartLocal(e.target.value)}
                required
                className="mt-1 w-full bg-transparent font-mono text-xs font-bold text-[#111318] focus:outline-none"
              />
            </label>
            <label className="block rounded-2xl bg-[#F5F6FA] px-3.5 py-2.5">
              <span className="flex items-center justify-between text-[11px] font-semibold text-[#8A909E]">
                <span>Kết thúc</span>
                <span className={durationValid ? 'text-[#16A34A]' : 'text-[#EF4444]'}>
                  {durationMin}p
                </span>
              </span>
              <input
                type="datetime-local"
                value={endLocal}
                onChange={(e) => setEndLocal(e.target.value)}
                required
                className="mt-1 w-full bg-transparent font-mono text-xs font-bold text-[#111318] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block rounded-2xl bg-[#F5F6FA] px-3.5 py-2.5">
              <span className="block text-[11px] font-semibold text-[#8A909E]">Phí Nam (VNĐ)</span>
              <input
                type="number"
                min={0}
                step={5000}
                value={feeMale}
                onChange={(e) => setFeeMale(e.target.value)}
                required
                className="mt-1 w-full bg-transparent font-display text-lg font-extrabold text-[#111318] focus:outline-none"
              />
            </label>
            <label className="block rounded-2xl bg-[#F5F6FA] px-3.5 py-2.5">
              <span className="block text-[11px] font-semibold text-[#8A909E]">Phí Nữ (VNĐ)</span>
              <input
                type="number"
                min={0}
                step={5000}
                value={feeFemale}
                onChange={(e) => setFeeFemale(e.target.value)}
                required
                className="mt-1 w-full bg-transparent font-display text-lg font-extrabold text-[#111318] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <SkillSelect
              label="Trình tối thiểu"
              value={minLevel}
              onChange={(next) => next && setMinLevel(next)}
            />
            <SkillSelect
              label="Trình tối đa"
              value={maxLevel}
              onChange={(next) => next && setMaxLevel(next)}
            />
          </div>
          {!levelValid && (
            <p className="text-xs font-semibold text-[#EF4444]">
              Trình tối thiểu ({formatSkill(minLevel)}) phải nhỏ hơn hoặc bằng trình tối đa (
              {formatSkill(maxLevel)}).
            </p>
          )}

          {/* Sliding Orange Gender Policy Pills */}
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-[#525866]">Giới tính tham gia</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['ANY', 'Cả Nam & Nữ'],
                  ['MALE_ONLY', 'Chỉ Nam'],
                  ['FEMALE_ONLY', 'Chỉ Nữ'],
                ] as const
              ).map(([code, label]) => {
                const active = genderPolicy === code;
                return (
                  <motion.button
                    key={code}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setGenderPolicy(code)}
                    className="relative rounded-full py-2 text-xs font-bold"
                  >
                    {active && (
                      <motion.span
                        layoutId="create-gender-pill"
                        transition={PLAYFUL_SPRING}
                        className="absolute inset-0 rounded-full bg-[#FF8A1F]"
                      />
                    )}
                    {!active && (
                      <span className="absolute inset-0 rounded-full bg-[#F5F6FA]" />
                    )}
                    <span
                      className={`relative z-10 transition-colors ${
                        active ? 'text-white' : 'text-[#525866]'
                      }`}
                    >
                      {label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <label className="block rounded-2xl bg-[#F5F6FA] px-4 py-2.5">
            <span className="block text-[11px] font-semibold text-[#8A909E]">
              Ghi chú thêm (không bắt buộc)
            </span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={1000}
              placeholder="Vd: Cầu Hải Yến S90, chia đều sân + cầu..."
              className="mt-1 w-full resize-none bg-transparent text-xs font-medium text-[#111318] placeholder:text-[#8A909E] focus:outline-none"
            />
          </label>

          <motion.button
            type="submit"
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.97 }}
            transition={PLAYFUL_SPRING}
            disabled={submitting}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111318] text-[15px] font-bold text-white shadow-playful transition hover:bg-[#232732] disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            {submitting ? 'Đang tạo kèo...' : 'Đăng kèo ngay'}
          </motion.button>
        </form>
      </div>
    </AppShell>
  );
}
