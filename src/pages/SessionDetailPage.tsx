import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Link2,
  MapPin,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ConfettiBurst } from '../components/ConfettiBurst';
import {
  AvatarCircle,
  ErrorBanner,
  SkeletonCard,
  SuccessBanner,
} from '../components/SharedUI';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../lib/api';
import {
  DISPLAY_STATUS_META,
  PARTICIPATION_STATUS_META,
  formatGender,
  formatGenderPolicy,
  formatSkill,
} from '../lib/constants';
import {
  formatDayShort,
  formatDurationMinutes,
  formatTimeRange,
  formatVnd,
} from '../lib/format';
import { GENTLE_SPRING, PLAYFUL_SPRING } from '../lib/motion';
import type { DecisionType, SessionDetail } from '../types/api';

export function SessionDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const id = Number(sessionId);
  const navigate = useNavigate();
  const location = useLocation();
  const {
    token,
    userId,
    isAuthenticated,
    logout,
    syncProfileFromPlayer,
    rememberJoinedSession,
  } = useAuth();

  const [session, setSession] = useState<SessionDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [celebrateKey, setCelebrateKey] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [confirmCancel, setConfirmCancel] = useState<boolean>(false);

  const loadDetail = useCallback(async () => {
    if (!token || !Number.isInteger(id) || id <= 0) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const detail = await api.getSessionDetail(id, token);
      setSession(detail);
      if (detail.host.id === userId) {
        syncProfileFromPlayer(detail.host);
      }
      for (const p of detail.my_participations) {
        syncProfileFromPlayer(p.player);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
      }
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id, token, userId, logout, syncProfileFromPlayer]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleJoin = async () => {
    if (!token || !session) return;
    setBusyAction('join');
    setError(null);
    setSuccess(null);
    try {
      const res = await api.joinSession(session.id, token);
      syncProfileFromPlayer(res.player);
      rememberJoinedSession(session.id);
      setCelebrateKey((k) => k + 1);
      setSuccess(
        `Đã gửi yêu cầu tham gia — phí ${formatVnd(res.quoted_fee_vnd)}. Chờ Host duyệt nhé!`,
      );
      await loadDetail();
    } catch (err) {
      setError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleWithdraw = async (participationId: number) => {
    if (!token) return;
    setBusyAction(`withdraw-${participationId}`);
    setError(null);
    setSuccess(null);
    try {
      await api.withdrawParticipation(participationId, token);
      setSuccess('Đã rút lượt tham gia thành công.');
      await loadDetail();
    } catch (err) {
      setError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDecision = async (participationId: number, decision: DecisionType) => {
    if (!token) return;
    setBusyAction(`decide-${participationId}-${decision}`);
    setError(null);
    setSuccess(null);
    try {
      await api.decideParticipation(participationId, decision, token);
      if (decision === 'APPROVE') {
        setCelebrateKey((k) => k + 1);
      }
      setSuccess(
        decision === 'APPROVE'
          ? 'Đã duyệt thành viên vào kèo!'
          : 'Đã từ chối lượt tham gia.',
      );
      await loadDetail();
    } catch (err) {
      setError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleCancelSession = async () => {
    if (!token || !session) return;
    setBusyAction('cancel-session');
    setError(null);
    setSuccess(null);
    try {
      const cancelled = await api.cancelSession(session.id, token);
      setSession(cancelled);
      setConfirmCancel(false);
      setSuccess('Đã hủy toàn bộ kèo và các lượt liên quan.');
    } catch (err) {
      setError(err);
    } finally {
      setBusyAction(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center space-y-4">
          <div className="h-32 w-full overflow-hidden rounded-[24px] bg-grad-sky">
            <img
              src="/assets/detail-sky.jpg"
              alt="Chi tiết kèo MatchMate"
              className="h-full w-full object-cover"
            />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#111318]">
            Đăng nhập để xem chi tiết kèo #{sessionId}
          </h1>
          <p className="text-xs leading-relaxed text-[#525866]">
            Endpoint <span className="font-mono font-semibold">GET /sessions/{sessionId}</span> yêu
            cầu xác thực JWT để kiểm tra quyền Host, lượt tham gia và phí áp dụng cho bạn.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate('/auth', { state: { from: location.pathname } })}
            className="flex h-12 w-full items-center justify-center rounded-full bg-[#111318] text-sm font-bold text-white"
          >
            Đăng nhập ngay
          </motion.button>
          <Link to="/" className="text-xs font-bold text-[#FF8A1F]">
            ← Quay lại danh sách kèo
          </Link>
        </div>
      </AppShell>
    );
  }

  const isHost = Boolean(session?.management !== null && session?.host.id === userId);
  const activeMyPart = session?.my_participations.find(
    (p) => p.status === 'PENDING' || p.status === 'ACCEPTED',
  );
  const acceptedParticipants =
    session?.management?.participations.filter((p) => p.status === 'ACCEPTED') || [];
  const pendingParticipants =
    session?.management?.participations.filter((p) => p.status === 'PENDING') || [];
  const otherParticipants =
    session?.management?.participations.filter(
      (p) => p.status === 'REJECTED' || p.status === 'CANCELLED',
    ) || [];

  return (
    <AppShell hideTabBar>
      <div className="relative px-4 pt-3 pb-8 space-y-4">
        {celebrateKey > 0 && <ConfettiBurst key={celebrateKey} />}

        {loading ? (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : !session ? (
          <div className="space-y-4 py-6">
            <ErrorBanner error={error || 'Không tìm thấy kèo.'} />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6FA] px-4 py-2 text-xs font-bold text-[#111318]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Về trang khám phá
            </Link>
          </div>
        ) : (
          <>
            {/* Sky & Clouds Banner + Spring-Pop Overlapping Host Avatar */}
            <div className="relative pb-10">
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={GENTLE_SPRING}
                className="relative h-[126px] overflow-hidden rounded-[24px] bg-grad-sky"
              >
                <img
                  src="/assets/detail-sky.jpg"
                  alt="Bầu trời MatchMate"
                  className="h-full w-full object-cover"
                />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => navigate(-1)}
                  className="absolute top-3 left-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#111318] shadow-card-soft backdrop-blur-sm transition hover:bg-white"
                  aria-label="Quay lại"
                >
                  <ArrowLeft className="h-4 w-4" />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={handleCopyLink}
                  className="absolute top-3 right-3 inline-flex h-9 items-center gap-1 rounded-full bg-white/90 px-3 text-[11px] font-bold text-[#111318] shadow-card-soft backdrop-blur-sm transition hover:bg-white"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  {copied ? 'Đã chép!' : 'Chia sẻ'}
                </motion.button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.65, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: 0.08, ...PLAYFUL_SPRING }}
                whileHover={{ scale: 1.07, rotate: -3 }}
                className="absolute bottom-0 left-1/2 -translate-x-1/2"
              >
                <div className="h-[80px] w-[80px] overflow-hidden rounded-full bg-[#FFE6F4] ring-4 ring-white shadow-playful">
                  <img
                    src="/assets/host-avatar.jpg"
                    alt={session.host.display_name}
                    className="h-full w-full object-cover"
                  />
                </div>
              </motion.div>
            </div>

            {/* Centered Hero Info + Big Violet Fee */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, ...GENTLE_SPRING }}
              className="text-center space-y-2"
            >
              <h1 className="font-display text-[22px] font-extrabold leading-tight text-[#111318]">
                {session.title}
              </h1>
              <p className="text-xs font-semibold text-[#525866]">
                Host: {session.host.display_name} ({formatSkill(session.host.skill_level)})
              </p>

              <div className="flex items-center justify-center gap-2 pt-1">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.93 }}
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6FA] px-4 py-2 text-xs font-bold text-[#111318] hover:bg-[#ECEFF4]"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  {copied ? 'Đã sao chép link' : 'Chia sẻ kèo'}
                </motion.button>
                <motion.div whileTap={{ scale: 0.93 }}>
                  <Link
                    to={`/?venue_id=${session.venue.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F6FA] px-4 py-2 text-xs font-bold text-[#111318] hover:bg-[#ECEFF4]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#FF8A1F]" />
                    {session.venue.name}
                  </Link>
                </motion.div>
              </div>

              <div className="border-t border-[#ECEFF4] pt-3">
                <motion.p
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.16, ...PLAYFUL_SPRING }}
                  className="font-display text-[34px] font-extrabold leading-none text-[#7C5CFF]"
                >
                  {formatVnd(session.fee_male_vnd)}
                </motion.p>
                <p className="mt-1.5 text-[11px] font-semibold text-[#8A909E]">
                  Phí Nam {formatVnd(session.fee_male_vnd)} • Phí Nữ{' '}
                  {formatVnd(session.fee_female_vnd)}
                </p>
              </div>
            </motion.div>

            <ErrorBanner error={error} onDismiss={() => setError(null)} />
            <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

            {/* Clean Hairline Ledger */}
            <div className="divide-y divide-[#ECEFF4] rounded-[22px] border border-[#ECEFF4] bg-white px-4 py-1">
              <div className="flex items-center justify-between py-3">
                <span className="text-xs font-semibold text-[#525866]">Trạng thái</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    DISPLAY_STATUS_META[session.display_status].bg
                  } ${DISPLAY_STATUS_META[session.display_status].text}`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {DISPLAY_STATUS_META[session.display_status].label} • {session.accepted_count}/
                  {session.capacity}
                </span>
              </div>

              <div className="flex items-center justify-between py-3">
                <span className="text-xs font-semibold text-[#525866]">Lịch & Thời lượng</span>
                <div className="text-right">
                  <p className="text-xs font-bold text-[#111318]">
                    {formatDayShort(session.starts_at)} •{' '}
                    {formatTimeRange(session.starts_at, session.ends_at)}
                  </p>
                  <p className="font-mono text-[10px] text-[#8A909E]">
                    {formatDurationMinutes(session.starts_at, session.ends_at)} phút •{' '}
                    {session.play_type}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between py-3">
                <span className="text-xs font-semibold text-[#525866]">Điều kiện tham gia</span>
                <div className="text-right">
                  <p className="font-mono text-xs font-bold text-[#7C5CFF]">
                    {formatSkill(session.min_level)} → {formatSkill(session.max_level)}
                  </p>
                  <p className="text-[10px] font-semibold text-[#8A909E]">
                    {formatGenderPolicy(session.gender_policy)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between py-3">
                <span className="text-xs font-semibold text-[#525866]">Địa điểm</span>
                <div className="max-w-[220px] text-right">
                  <p className="text-xs font-bold text-[#111318]">{session.venue.name}</p>
                  <p className="text-[10px] text-[#8A909E]">{session.venue.address}</p>
                </div>
              </div>
            </div>

            {session.notes && (
              <div className="rounded-[20px] bg-[#F5F6FA] p-4">
                <p className="font-mono text-[10px] font-bold uppercase text-[#8A909E]">
                  Ghi chú của Host
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#111318]">{session.notes}</p>
              </div>
            )}

            {/* PLAYER VIEW */}
            {!isHost && (
              <div className="space-y-3">
                {activeMyPart ? (
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={PLAYFUL_SPRING}
                    className={`rounded-[22px] p-4 space-y-3 ${
                      activeMyPart.status === 'ACCEPTED' ? 'bg-[#E8F9EE]' : 'bg-[#FFF2D8]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#111318]">
                        Lượt của bạn
                      </span>
                      <span
                        className={`rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold ${
                          PARTICIPATION_STATUS_META[activeMyPart.status].text
                        }`}
                      >
                        {PARTICIPATION_STATUS_META[activeMyPart.status].label}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#525866]">
                      {activeMyPart.status === 'PENDING'
                        ? `Đã gửi yêu cầu tham gia — chưa giữ chỗ cho tới khi Host duyệt. Phí đã khóa: ${formatVnd(activeMyPart.quoted_fee_vnd)} (${formatGender(activeMyPart.gender_at_join)}).`
                        : `Chúc mừng! Bạn đã được duyệt giữ chỗ với phí đã khóa ${formatVnd(activeMyPart.quoted_fee_vnd)}.`}
                    </p>
                    {activeMyPart.can_cancel && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        disabled={busyAction !== null}
                        onClick={() => handleWithdraw(activeMyPart.id)}
                        className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-white text-xs font-bold text-[#EF4444] shadow-card-soft transition hover:bg-[#FEECEC] disabled:opacity-50"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        {busyAction === `withdraw-${activeMyPart.id}`
                          ? 'Đang rút lượt...'
                          : 'Rút lượt tham gia'}
                      </motion.button>
                    )}
                  </motion.div>
                ) : session.display_status === 'AVAILABLE' ? (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    transition={PLAYFUL_SPRING}
                    disabled={busyAction !== null}
                    onClick={handleJoin}
                    className="shimmer-overlay bg-grad-sunset relative flex h-[52px] w-full items-center justify-center overflow-hidden rounded-full text-[15px] font-bold text-white shadow-playful disabled:opacity-50"
                  >
                    {busyAction === 'join' ? 'Đang gửi yêu cầu...' : 'Xin vào kèo ngay'}
                  </motion.button>
                ) : (
                  <div className="rounded-[20px] bg-[#F5F6FA] p-4 text-center text-xs font-semibold text-[#525866]">
                    Kèo hiện {DISPLAY_STATUS_META[session.display_status].label.toLowerCase()}.
                  </div>
                )}

                {session.my_participations.filter(
                  (p) => p.status === 'REJECTED' || p.status === 'CANCELLED',
                ).length > 0 && (
                  <div className="rounded-[18px] bg-[#F5F6FA] p-3.5 space-y-2">
                    <p className="font-mono text-[10px] font-bold text-[#8A909E]">
                      LỊCH SỬ LƯỢT TRƯỚC ĐÂY
                    </p>
                    {session.my_participations
                      .filter((p) => p.status === 'REJECTED' || p.status === 'CANCELLED')
                      .map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between text-xs text-[#525866]"
                        >
                          <span>
                            Lượt #{p.id} • {formatVnd(p.quoted_fee_vnd)}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-[#8A909E]">
                            {p.status}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* HOST MANAGEMENT VIEW */}
            {isHost && session.management && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-extrabold text-[#111318]">
                    Quản lý lượt tham gia (Host)
                  </h2>
                  <span className="rounded-full bg-[#FFF2D8] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FF8A1F]">
                    {pendingParticipants.length} chờ duyệt
                  </span>
                </div>

                <AnimatePresence>
                  {pendingParticipants.map((p) => (
                    <motion.div
                      key={p.id}
                      layout
                      initial={{ opacity: 0, y: 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 40, scale: 0.92 }}
                      transition={PLAYFUL_SPRING}
                      className="rounded-[20px] bg-[#FFF2D8] p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <AvatarCircle name={p.player.display_name} seed={p.player.id} size={36} />
                          <div>
                            <p className="text-[13px] font-bold text-[#111318]">
                              {p.player.display_name} xin vào
                            </p>
                            <p className="font-mono text-[10px] text-[#525866]">
                              {formatSkill(p.player.skill_level)} •{' '}
                              {formatGender(p.gender_at_join)} • {formatVnd(p.quoted_fee_vnd)}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#FF8A1F]">
                          Chờ duyệt
                        </span>
                      </div>

                      {p.can_decide && (
                        <div className="flex gap-2">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            disabled={busyAction !== null}
                            onClick={() => handleDecision(p.id, 'APPROVE')}
                            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#111318] text-xs font-bold text-white transition hover:bg-[#232732] disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Duyệt vào kèo
                          </motion.button>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            disabled={busyAction !== null}
                            onClick={() => handleDecision(p.id, 'REJECT')}
                            className="flex h-10 items-center justify-center gap-1 rounded-full bg-white px-4 text-xs font-bold text-[#EF4444] transition hover:bg-[#FEECEC] disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Từ chối
                          </motion.button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>

                <div className="space-y-2">
                  <p className="font-mono text-[10px] font-bold text-[#8A909E]">
                    ĐÃ XÁC NHẬN ({acceptedParticipants.length}/{session.capacity})
                  </p>
                  {acceptedParticipants.map((p) => (
                    <motion.div
                      key={p.id}
                      layout
                      className="flex items-center justify-between rounded-[18px] bg-[#F5F6FA] px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <AvatarCircle name={p.player.display_name} seed={p.player.id} size={34} />
                        <div>
                          <p className="text-xs font-bold text-[#111318]">
                            {p.player.display_name}
                            {p.user_id === session.host.id ? ' (Host)' : ''}
                          </p>
                          <p className="font-mono text-[10px] text-[#525866]">
                            {formatSkill(p.player.skill_level)} •{' '}
                            {formatGender(p.gender_at_join)} • {formatVnd(p.quoted_fee_vnd)}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#E8F9EE] px-2.5 py-0.5 text-[10px] font-bold text-[#16A34A]">
                        Đã duyệt
                      </span>
                    </motion.div>
                  ))}
                </div>

                {otherParticipants.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="font-mono text-[10px] font-bold text-[#8A909E]">
                      ĐÃ TỪ CHỐI / ĐÃ RÚT ({otherParticipants.length})
                    </p>
                    {otherParticipants.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-2xl border border-[#ECEFF4] px-3.5 py-2 text-xs text-[#8A909E]"
                      >
                        <span>
                          {p.player.display_name} ({formatSkill(p.player.skill_level)})
                        </span>
                        <span className="font-mono text-[10px] font-bold">{p.status}</span>
                      </div>
                    ))}
                  </div>
                )}

                {session.status === 'OPEN' && (
                  <div className="pt-2">
                    <AnimatePresence mode="wait">
                      {!confirmCancel ? (
                        <motion.button
                          key="cancel-trigger"
                          type="button"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          whileTap={{ scale: 0.96 }}
                          onClick={() => setConfirmCancel(true)}
                          className="flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#FEECEC] text-xs font-bold text-[#EF4444] transition hover:bg-[#FDD8D8]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hủy toàn bộ kèo (Host)
                        </motion.button>
                      ) : (
                        <motion.div
                          key="cancel-confirm"
                          initial={{ opacity: 0, y: 8, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6, scale: 0.96 }}
                          transition={PLAYFUL_SPRING}
                          className="rounded-[20px] bg-[#FEECEC] p-4 space-y-3"
                        >
                          <p className="text-xs font-semibold text-[#B91C1C]">
                            Xác nhận hủy kèo này? Tất cả thành viên sẽ được thông báo hủy.
                          </p>
                          <div className="flex gap-2">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.95 }}
                              disabled={busyAction !== null}
                              onClick={handleCancelSession}
                              className="flex h-10 flex-1 items-center justify-center rounded-full bg-[#EF4444] text-xs font-bold text-white disabled:opacity-50"
                            >
                              {busyAction === 'cancel-session' ? 'Đang hủy...' : 'Xác nhận hủy kèo'}
                            </motion.button>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.95 }}
                              onClick={() => setConfirmCancel(false)}
                              className="flex h-10 items-center justify-center rounded-full bg-white px-4 text-xs font-bold text-[#111318]"
                            >
                              Giữ lại
                            </motion.button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
