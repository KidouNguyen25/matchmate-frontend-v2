import { motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Plus } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ErrorBanner, SkeletonCard, SuccessBanner } from '../components/SharedUI';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../lib/api';
import {
  DISPLAY_STATUS_META,
  PARTICIPATION_STATUS_META,
  formatGender,
  formatSkill,
} from '../lib/constants';
import { formatDayShort, formatTimeRange, formatVnd } from '../lib/format';
import { PLAYFUL_SPRING, staggerItem, staggerList } from '../lib/motion';
import type { SessionDetail, SessionSummary } from '../types/api';

export function ProfilePage() {
  const {
    token,
    userId,
    profile,
    isAuthenticated,
    joinedSessionIds,
    logout,
    syncProfileFromPlayer,
  } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'hosted' | 'joined'>('hosted');
  const [hostedSessions, setHostedSessions] = useState<SessionSummary[]>([]);
  const [joinedDetails, setJoinedDetails] = useState<SessionDetail[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<unknown>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadMyData = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.listSessions({ host_me: true, only_available: false, limit: 50 }, token);
      setHostedSessions(res.items);
      if (res.items[0]?.host && res.items[0].host.id === userId) {
        syncProfileFromPlayer(res.items[0].host);
      }

      if (joinedSessionIds.length > 0) {
        const fetched = await Promise.all(
          joinedSessionIds.slice(0, 8).map((sid) =>
            api.getSessionDetail(sid, token).catch(() => null),
          ),
        );
        setJoinedDetails(fetched.filter((x): x is SessionDetail => x !== null));
      } else {
        setJoinedDetails([]);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
      }
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [token, userId, joinedSessionIds, logout, syncProfileFromPlayer]);

  useEffect(() => {
    void loadMyData();
  }, [loadMyData]);

  const handleQuickCancel = async (sessionId: number) => {
    if (!token) return;
    setError(null);
    setSuccess(null);
    try {
      await api.cancelSession(sessionId, token);
      setSuccess(`Đã hủy kèo #${sessionId}.`);
      await loadMyData();
    } catch (err) {
      setError(err);
    }
  };

  if (!isAuthenticated) {
    return (
      <AppShell>
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center space-y-4">
          <div className="h-32 w-32 overflow-hidden rounded-[28px] bg-grad-sunset shadow-playful">
            <img
              src="/assets/profile-mascot.jpg"
              alt="MatchMate Pass"
              className="animate-float-bob h-full w-full object-cover"
            />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#111318]">
            Hồ sơ & Kèo của bạn
          </h1>
          <p className="text-xs leading-relaxed text-[#525866]">
            Đăng nhập để quản lý các kèo bạn làm Host (
            <span className="font-mono">host_me=true</span>), duyệt thành viên và theo dõi lượt đã
            xin.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate('/auth', { state: { from: '/me' } })}
            className="flex h-12 w-full items-center justify-center rounded-full bg-[#111318] text-sm font-bold text-white"
          >
            Đăng nhập / Đăng ký
          </motion.button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4 px-4 pt-3 pb-6">
        {/* Shimmering Sunset MATCHMATE PASS Card with Gently Bobbing Bunny Mascot */}
        <motion.div
          whileHover={{ scale: 1.015, rotate: -0.4 }}
          transition={PLAYFUL_SPRING}
          className="shimmer-overlay bg-grad-sunset relative flex min-h-[140px] items-center justify-between gap-3 overflow-hidden rounded-[24px] p-4.5 text-white shadow-playful"
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <h1 className="truncate font-display text-[24px] font-extrabold leading-tight">
              {profile?.display_name || `Người chơi #${userId}`}
            </h1>
            <p className="truncate text-xs font-medium text-[#FFF5EC]">
              {profile?.email || ''}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {profile?.skill_level && (
                <span className="rounded-full bg-white/25 px-2.5 py-0.5 font-mono text-[10px] font-bold">
                  Trình {formatSkill(profile.skill_level)}
                </span>
              )}
              {profile?.gender && (
                <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[10px] font-bold">
                  {formatGender(profile.gender)}
                </span>
              )}
            </div>
          </div>

          <div className="h-[108px] w-[100px] shrink-0 overflow-hidden rounded-[20px] bg-white/20">
            <img
              src="/assets/profile-mascot.jpg"
              alt="Linh vật MatchMate"
              className="animate-float-bob h-full w-full object-cover"
            />
          </div>
        </motion.div>

        {/* Sliding Pill Segment Tabs */}
        <div className="flex items-center gap-2">
          {(
            [
              ['hosted', `Kèo tôi host (${hostedSessions.length})`],
              ['joined', `Đã xin (${joinedDetails.length})`],
            ] as const
          ).map(([key, label]) => {
            const active = tab === key;
            return (
              <motion.button
                key={key}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setTab(key)}
                className="relative rounded-full px-4 py-2 text-xs font-bold"
              >
                {active && (
                  <motion.span
                    layoutId="profile-tab-pill"
                    transition={PLAYFUL_SPRING}
                    className="absolute inset-0 rounded-full bg-[#111318]"
                  />
                )}
                {!active && (
                  <span className="absolute inset-0 rounded-full bg-[#F5F6FA]" />
                )}
                <span
                  className={`relative z-10 transition-colors ${
                    active ? 'text-white' : 'text-[#525866] hover:text-[#111318]'
                  }`}
                >
                  {label}
                </span>
              </motion.button>
            );
          })}

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#FEECEC] px-3 py-2 text-xs font-bold text-[#EF4444]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Thoát
          </motion.button>
        </div>

        <ErrorBanner error={error} onDismiss={() => setError(null)} />
        <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

        {loading ? (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : tab === 'hosted' ? (
          hostedSessions.length === 0 ? (
            <div className="rounded-[22px] bg-[#F5F6FA] p-6 text-center space-y-3">
              <p className="font-display text-base font-extrabold text-[#111318]">
                Bạn chưa tạo kèo nào
              </p>
              <p className="text-xs text-[#525866]">
                Tạo kèo đầu tiên để mời mọi người tham gia và quản lý lượt duyệt ngay tại đây.
              </p>
              <motion.div whileTap={{ scale: 0.95 }} className="inline-block">
                <Link
                  to="/sessions/new"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#111318] px-4 py-2.5 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tạo kèo mới
                </Link>
              </motion.div>
            </div>
          ) : (
            <motion.div
              variants={staggerList}
              initial="hidden"
              animate="visible"
              className="space-y-3"
            >
              {hostedSessions.map((s) => {
                const st = DISPLAY_STATUS_META[s.display_status];
                return (
                  <motion.div
                    key={s.id}
                    variants={staggerItem}
                    whileHover={{ y: -2 }}
                    className="rounded-[20px] border border-[#ECEFF4] bg-white p-4 shadow-card-soft space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${st.bg} ${st.text}`}
                      >
                        {st.label} • {s.accepted_count}/{s.capacity}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-base font-extrabold text-[#111318]">
                        {s.title}
                      </h3>
                      <p className="text-xs text-[#525866]">
                        {s.venue.name} • {formatDayShort(s.starts_at)}{' '}
                        {formatTimeRange(s.starts_at, s.ends_at)} • {formatSkill(s.min_level)} →{' '}
                        {formatSkill(s.max_level)}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
                        <Link
                          to={`/sessions/${s.id}`}
                          className="flex h-10 w-full items-center justify-center rounded-full bg-[#FF8A1F] text-xs font-bold text-white"
                        >
                          Quản lý & duyệt
                        </Link>
                      </motion.div>
                      {s.status === 'OPEN' && s.display_status === 'AVAILABLE' && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() => handleQuickCancel(s.id)}
                          className="flex h-10 items-center justify-center rounded-full bg-[#FEECEC] px-4 text-xs font-bold text-[#EF4444]"
                        >
                          Hủy kèo
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )
        ) : joinedDetails.length === 0 ? (
          <div className="rounded-[22px] bg-[#F5F6FA] p-6 text-center space-y-2">
            <p className="font-display text-base font-extrabold text-[#111318]">
              Chưa có lượt xin gần đây
            </p>
            <p className="text-xs text-[#525866]">
              Khi bạn xin vào kèo từ trang Khám phá, trạng thái lượt sẽ hiện ngay tại đây.
            </p>
          </div>
        ) : (
          <motion.div
            variants={staggerList}
            initial="hidden"
            animate="visible"
            className="space-y-3"
          >
            {joinedDetails.map((s) => {
              const latest = s.my_participations[0];
              const pSt = latest ? PARTICIPATION_STATUS_META[latest.status] : null;
              return (
                <motion.div key={s.id} variants={staggerItem} whileHover={{ y: -2 }}>
                  <Link
                    to={`/sessions/${s.id}`}
                    className="block rounded-[20px] border border-[#ECEFF4] bg-white p-4 shadow-card-soft space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-[15px] font-extrabold text-[#111318]">
                        {s.title}
                      </span>
                      {pSt && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${pSt.bg} ${pSt.text}`}
                        >
                          {pSt.label}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#525866]">
                      {s.venue.name} • {formatDayShort(s.starts_at)}{' '}
                      {formatTimeRange(s.starts_at, s.ends_at)}
                    </p>
                    {latest && (
                      <p className="font-mono text-[11px] font-semibold text-[#7C5CFF]">
                        Phí đã khóa: {formatVnd(latest.quoted_fee_vnd)}
                      </p>
                    )}
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>
    </AppShell>
  );
}
