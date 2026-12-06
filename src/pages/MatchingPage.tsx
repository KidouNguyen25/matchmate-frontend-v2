import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, RefreshCw, Zap } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { AvatarCircle, ErrorBanner } from '../components/SharedUI';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  SKILL_LEVELS,
  formatDistrict,
  formatGender,
  formatSkill,
  skillRank,
} from '../lib/constants';
import {
  formatCompactVnd,
  formatDayShort,
  formatTimeRange,
  formatVnd,
  getDefaultFutureWindow,
  localDatetimeToUtcIso,
} from '../lib/format';
import { PLAYFUL_SPRING, staggerItem, staggerList } from '../lib/motion';
import type {
  GenderPolicy,
  MatchingResult,
  PlayType,
  SkillLevel,
  VenueView,
} from '../types/api';

export function MatchingPage() {
  const { token, isAuthenticated, userId, syncProfileFromPlayer } = useAuth();
  const navigate = useNavigate();
  const defaultWin = useMemo(() => getDefaultFutureWindow(), []);

  const [venues, setVenues] = useState<VenueView[]>([]);
  const [venueId, setVenueId] = useState<number>(0);
  const [playType, setPlayType] = useState<PlayType>('DOUBLES');
  const [startLocal, setStartLocal] = useState<string>(defaultWin.startLocal);
  const [endLocal, setEndLocal] = useState<string>(defaultWin.endLocal);
  const [proposedMale, setProposedMale] = useState<string>('70000');
  const [proposedFemale, setProposedFemale] = useState<string>('55000');
  const [budgetMax, setBudgetMax] = useState<string>('85000');
  const [genderPolicy, setGenderPolicy] = useState<GenderPolicy>('ANY');

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<unknown>(null);
  const [result, setResult] = useState<MatchingResult | null>(null);

  useEffect(() => {
    api
      .listVenues({ limit: 100 })
      .then((res) => {
        setVenues(res.items);
        if (res.items.length > 0) {
          setVenueId((prev) => prev || res.items[0].id);
        }
      })
      .catch(() => {
        /* ignore */
      });
  }, []);

  if (!isAuthenticated) {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center space-y-4">
          <div className="h-40 w-full overflow-hidden rounded-[26px] bg-[#FFF4CC]">
            <img
              src="/assets/match-congrats.jpg"
              alt="Ghép nhóm cầu lông"
              className="animate-float-gentle h-full w-full object-cover"
            />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#111318]">
            Ghép nhóm tự động 2–4 người
          </h1>
          <p className="text-xs leading-relaxed text-[#525866]">
            Đăng nhập để hệ thống tự lấy trình độ & giới tính từ hồ sơ JWT và tìm nhóm cùng sân,
            cùng khung giờ, chênh trình tối đa 2 bậc.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate('/auth', { state: { from: '/matching' } })}
            className="flex h-12 w-full items-center justify-center rounded-full bg-[#111318] text-sm font-bold text-white"
          >
            Đăng nhập để ghép nhóm
          </motion.button>
        </div>
      </AppShell>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createMatchingRequest(
        {
          venue_id: venueId,
          starts_at: localDatetimeToUtcIso(startLocal),
          ends_at: localDatetimeToUtcIso(endLocal),
          play_type: playType,
          proposed_fee_male_vnd: Math.max(0, Math.trunc(Number(proposedMale) || 0)),
          proposed_fee_female_vnd: Math.max(0, Math.trunc(Number(proposedFemale) || 0)),
          budget_max_vnd: Math.max(0, Math.trunc(Number(budgetMax) || 0)),
          gender_policy: genderPolicy,
        },
        token,
      );
      setResult(res);
      if (res.suggestion) {
        for (const m of res.suggestion.members) {
          syncProfileFromPlayer(m);
        }
      }
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmToCreateSession = () => {
    if (!result?.suggestion) return;
    const sug = result.suggestion;
    const ranks = sug.members.map((m) => skillRank(m.skill_level));
    const minRank = Math.min(...ranks);
    const maxRank = Math.max(...ranks);
    const minSkill: SkillLevel = SKILL_LEVELS.find((s) => s.rank === minRank)?.code || 'TB';
    const maxSkill: SkillLevel = SKILL_LEVELS.find((s) => s.rank === maxRank)?.code || 'TBK';
    const venueName = venues.find((v) => v.id === sug.venue_id)?.name || 'Sân cầu lông';

    navigate('/sessions/new', {
      state: {
        venue_id: sug.venue_id,
        starts_at: sug.starts_at,
        ends_at: sug.ends_at,
        play_type: sug.play_type,
        fee_male_vnd: sug.proposed_fee_male_vnd,
        fee_female_vnd: sug.proposed_fee_female_vnd,
        min_level: minSkill,
        max_level: maxSkill,
        gender_policy: result.request.gender_policy,
        title: `Kèo ${sug.play_type === 'DOUBLES' ? 'Đôi' : 'Đơn'} ghép nhóm — ${venueName}`,
      },
    });
  };

  const venueName =
    venues.find((v) => v.id === (result?.request.venue_id || venueId))?.name || 'Sân cầu lông';

  return (
    <AppShell>
      <div className="relative space-y-4 px-4 pt-3 pb-6">
        <AnimatePresence mode="wait">
          {result?.suggestion ? (
            <motion.div
              key="matched-celebration"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={PLAYFUL_SPRING}
              className="relative space-y-4"
            >
              <ConfettiBurst />

              <div className="overflow-hidden rounded-[26px] bg-[#FFF4CC]">
                <img
                  src="/assets/match-congrats.jpg"
                  alt="Tìm thấy nhóm phù hợp!"
                  className="animate-float-gentle h-[164px] w-full object-cover"
                />
              </div>

              <div className="text-center space-y-1.5">
                <h1 className="font-display text-[25px] font-extrabold text-[#111318]">
                  Tìm thấy nhóm {result.suggestion.capacity} người!
                </h1>
                <p className="text-xs font-medium text-[#525866]">
                  {venueName} • {formatDayShort(result.suggestion.starts_at)}{' '}
                  {formatTimeRange(result.suggestion.starts_at, result.suggestion.ends_at)}
                  <br />
                  Chênh trình tối đa 2 bậc • Ngân sách từng người đều khớp ✓
                </p>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={PLAYFUL_SPRING}
                onClick={handleConfirmToCreateSession}
                className="shimmer-overlay relative flex h-[50px] w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-[#FF8A1F] text-sm font-bold text-white shadow-playful"
              >
                <CheckCircle2 className="h-4 w-4" />
                Xác nhận tạo kèo từ nhóm này
              </motion.button>

              <div className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#FFF2D8] px-3 py-2 text-[11px] font-semibold text-[#9A4D00]">
                <Zap className="h-3.5 w-3.5 text-[#FF8A1F]" />
                Bấm xác nhận ở trên để mở kèo chính thức cho nhóm
              </div>

              {/* Staggered Circular Avatar Row */}
              <motion.div
                variants={staggerList}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-4 gap-2 py-1 text-center"
              >
                {result.suggestion.members.map((m) => (
                  <motion.div
                    key={m.id}
                    variants={staggerItem}
                    className="flex flex-col items-center gap-1"
                  >
                    <AvatarCircle name={m.display_name} seed={m.id} size={48} ring={false} />
                    <span className="max-w-full truncate text-[11px] font-bold text-[#111318]">
                      {m.display_name.split(' ').slice(-1)[0]}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-[#8A909E]">
                      {formatCompactVnd(m.estimated_fee_vnd)}
                    </span>
                  </motion.div>
                ))}
              </motion.div>

              <motion.div
                variants={staggerList}
                initial="hidden"
                animate="visible"
                className="space-y-2"
              >
                {result.suggestion.members.map((m) => (
                  <motion.div
                    key={m.id}
                    variants={staggerItem}
                    className="flex items-center justify-between rounded-2xl bg-[#F5F6FA] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <AvatarCircle name={m.display_name} seed={m.id} size={34} />
                      <div>
                        <p className="text-[13px] font-bold text-[#111318]">
                          {m.display_name}
                          {m.id === userId ? ' (Bạn)' : ''}
                        </p>
                        <p className="font-mono text-[10px] font-semibold text-[#7C5CFF]">
                          Trình {formatSkill(m.skill_level)} • {formatGender(m.gender)}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#111318]">
                      {formatVnd(m.estimated_fee_vnd)}
                    </span>
                  </motion.div>
                ))}
              </motion.div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setResult(null)}
                className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#F5F6FA] text-xs font-bold text-[#111318]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Đổi tiêu chí / Tìm nhóm khác
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="match-form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {/* Shimmering OMO Pink-Purple Header Card */}
              <div className="shimmer-overlay bg-grad-omo relative overflow-hidden rounded-[24px] p-4.5 text-white space-y-1.5 shadow-playful">
                <h1 className="font-display text-[22px] font-extrabold leading-tight">
                  Ghép nhóm tự động
                </h1>
                <p className="text-xs text-[#FFF0FC]">
                  Chọn sân & khung giờ để tìm đủ 2 hoặc 4 người cùng trình độ.
                </p>
              </div>

              <ErrorBanner error={error} onDismiss={() => setError(null)} />

              <AnimatePresence>
                {result && !result.suggestion && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={PLAYFUL_SPRING}
                    className="rounded-[20px] bg-[#FFF2D8] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-extrabold text-[#111318]">
                        Đã gửi yêu cầu ghép nhóm
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#FF8A1F]">
                        Đang tìm
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#525866]">
                      Chưa đủ người cùng sân {venueName} & khung giờ này. Yêu cầu vẫn đang mở để tự
                      ghép khi có người phù hợp.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} className="space-y-3">
                <label className="block rounded-2xl bg-[#F5F6FA] px-4 py-2.5">
                  <span className="block text-[11px] font-semibold text-[#8A909E]">
                    Sân cầu lông
                  </span>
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

                <div className="grid grid-cols-2 gap-2">
                  {(['DOUBLES', 'SINGLES'] as const).map((pt) => {
                    const active = playType === pt;
                    return (
                      <motion.button
                        key={pt}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => setPlayType(pt)}
                        className="relative rounded-full py-2.5 text-xs font-bold"
                      >
                        {active && (
                          <motion.span
                            layoutId="match-playtype-pill"
                            transition={PLAYFUL_SPRING}
                            className="absolute inset-0 rounded-full bg-[#111318]"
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
                          {pt === 'DOUBLES' ? 'Đôi (4 người)' : 'Đơn (2 người)'}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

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
                    <span className="block text-[11px] font-semibold text-[#8A909E]">Kết thúc</span>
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
                    <span className="block text-[11px] font-semibold text-[#8A909E]">
                      Đề xuất Nam (VNĐ)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={proposedMale}
                      onChange={(e) => setProposedMale(e.target.value)}
                      required
                      className="mt-1 w-full bg-transparent font-display text-base font-extrabold text-[#111318] focus:outline-none"
                    />
                  </label>
                  <label className="block rounded-2xl bg-[#F5F6FA] px-3.5 py-2.5">
                    <span className="block text-[11px] font-semibold text-[#8A909E]">
                      Đề xuất Nữ (VNĐ)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={proposedFemale}
                      onChange={(e) => setProposedFemale(e.target.value)}
                      required
                      className="mt-1 w-full bg-transparent font-display text-base font-extrabold text-[#111318] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block rounded-2xl bg-[#EFE7FF] px-4 py-2.5">
                  <span className="block text-[11px] font-semibold text-[#7C5CFF]">
                    Ngân sách tối đa (VNĐ)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(e.target.value)}
                    required
                    className="mt-1 w-full bg-transparent font-display text-lg font-extrabold text-[#111318] focus:outline-none"
                  />
                </label>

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
                            layoutId="match-gender-pill"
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

                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.96 }}
                  transition={PLAYFUL_SPRING}
                  disabled={submitting}
                  className="flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#FF8A1F] text-[14px] font-bold text-white shadow-playful transition hover:opacity-95 disabled:opacity-50"
                >
                  <Zap className="h-4 w-4" />
                  {submitting ? 'Đang tìm nhóm...' : 'Tìm gợi ý nhóm ngay'}
                </motion.button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppShell>
  );
}
