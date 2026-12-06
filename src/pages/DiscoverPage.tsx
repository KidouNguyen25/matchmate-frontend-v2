import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Compass,
  MapPin,
  SlidersHorizontal,
  User,
  X,
  Zap,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ErrorBanner, SkeletonCard } from '../components/SharedUI';
import { SkillSelect } from '../components/SkillSelect';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  DISPLAY_STATUS_META,
  formatDistrict,
  formatGenderPolicy,
  formatPlayType,
  formatSkill,
} from '../lib/constants';
import {
  buildNextDays,
  formatCompactVnd,
  formatDayShort,
  formatTimeRange,
} from '../lib/format';
import { PLAYFUL_SPRING, staggerItem, staggerList } from '../lib/motion';
import type { Gender, PlayType, SessionSummary, SkillLevel, VenueView } from '../types/api';

const PAGE_LIMIT = 10;

export function DiscoverPage() {
  const { profile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const days = useMemo(() => buildNextDays(5), []);

  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [districtCode, setDistrictCode] = useState<string>(
    searchParams.get('district_code') || '',
  );
  const [venueId, setVenueId] = useState<number | undefined>(() => {
    const raw = searchParams.get('venue_id');
    const num = raw ? Number(raw) : NaN;
    return Number.isInteger(num) && num > 0 ? num : undefined;
  });
  const [playType, setPlayType] = useState<PlayType | undefined>(undefined);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [maxFeeVnd, setMaxFeeVnd] = useState<number | undefined>(undefined);
  const [skillLevel, setSkillLevel] = useState<SkillLevel | undefined>(undefined);
  const [genderFilter, setGenderFilter] = useState<Gender | undefined>(undefined);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [offset, setOffset] = useState<number>(0);

  const [venues, setVenues] = useState<VenueView[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    api
      .listVenues({ limit: 100 })
      .then((res) => setVenues(res.items))
      .catch(() => {
        /* non-blocking */
      });
  }, []);

  const districts = useMemo(
    () => Array.from(new Set(venues.map((v) => v.district_code))),
    [venues],
  );

  const selectedVenueObj = useMemo(
    () => venues.find((v) => v.id === venueId),
    [venues, venueId],
  );

  const activeDay = useMemo(
    () => days.find((d) => d.key === selectedDayKey) || null,
    [days, selectedDayKey],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .listSessions({
        district_code: districtCode || undefined,
        venue_id: venueId,
        play_type: playType,
        available_from: activeDay?.startIso,
        available_to: activeDay?.endIso,
        skill_level: skillLevel,
        gender: genderFilter,
        max_fee_vnd: maxFeeVnd,
        only_available: onlyAvailable,
        limit: PAGE_LIMIT,
        offset,
      })
      .then((res) => {
        if (!cancelled) {
          setSessions(res.items);
          setTotal(res.total);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    districtCode,
    venueId,
    playType,
    activeDay,
    skillLevel,
    genderFilter,
    maxFeeVnd,
    onlyAvailable,
    offset,
  ]);

  const resetFilters = () => {
    setSelectedDayKey(null);
    setDistrictCode('');
    setVenueId(undefined);
    setPlayType(undefined);
    setOnlyAvailable(true);
    setMaxFeeVnd(undefined);
    setSkillLevel(undefined);
    setGenderFilter(undefined);
    setOffset(0);
    setSearchParams({});
  };

  const currentPage = Math.floor(offset / PAGE_LIMIT) + 1;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

  return (
    <AppShell>
      <div className="space-y-4 px-4 pt-3 pb-6">
        {/* Compact Active Location Chip (when filtered from Map tab or district) */}
        <AnimatePresence>
          {(selectedVenueObj || districtCode) && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="flex items-center justify-between rounded-2xl bg-[#EFE7FF] px-3.5 py-2.5"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111318]">
                <MapPin className="h-3.5 w-3.5 text-[#7C5CFF]" />
                {selectedVenueObj
                  ? selectedVenueObj.name
                  : `Quận ${formatDistrict(districtCode)}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setVenueId(undefined);
                  setDistrictCode('');
                  setSearchParams({});
                  setOffset(0);
                }}
                className="inline-flex items-center gap-0.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#7C5CFF]"
              >
                Bỏ lọc
                <X className="h-3 w-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mint-Lime 5-Day Weekday Strip */}
        <div className="rounded-[24px] bg-[#E4FBD3] p-2">
          <div className="grid grid-cols-5 gap-1">
            {days.map((d) => {
              const active = selectedDayKey === d.key;
              return (
                <motion.button
                  key={d.key}
                  type="button"
                  whileTap={{ scale: 0.91 }}
                  onClick={() => {
                    setSelectedDayKey(active ? null : d.key);
                    setOffset(0);
                  }}
                  className="relative flex flex-col items-center justify-center rounded-[18px] py-2.5"
                >
                  {active && (
                    <motion.span
                      layoutId="active-day-pill"
                      transition={PLAYFUL_SPRING}
                      className="absolute inset-0 rounded-[18px] bg-[#FF8A1F] shadow-sm"
                    />
                  )}
                  <span
                    className={`relative z-10 text-[11px] font-semibold transition-colors ${
                      active ? 'text-[#FFEAD5]' : 'text-[#525866]'
                    }`}
                  >
                    {d.dow}
                  </span>
                  <span
                    className={`relative z-10 font-display text-[18px] font-extrabold leading-tight transition-colors ${
                      active ? 'text-white' : 'text-[#111318]'
                    }`}
                  >
                    {d.dayNum}
                  </span>
                  <span
                    className={`relative z-10 mt-1 h-1.5 w-1.5 rounded-full transition-colors ${
                      active ? 'bg-white' : 'bg-[#86CF6C]'
                    }`}
                  />
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* 4 Quick Filter Squircles */}
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            {
              key: 'doubles',
              label: 'Đôi 4P',
              active: playType === 'DOUBLES',
              onClick: () => {
                setPlayType(playType === 'DOUBLES' ? undefined : 'DOUBLES');
                setOffset(0);
              },
              idleCls: 'bg-[#EFE7FF] text-[#7C5CFF]',
              activeCls: 'bg-[#7C5CFF] text-white ring-2 ring-[#7C5CFF]/30',
              Icon: Compass,
            },
            {
              key: 'singles',
              label: 'Đơn 2P',
              active: playType === 'SINGLES',
              onClick: () => {
                setPlayType(playType === 'SINGLES' ? undefined : 'SINGLES');
                setOffset(0);
              },
              idleCls: 'bg-[#DCF2FF] text-[#0284C7]',
              activeCls: 'bg-[#0284C7] text-white ring-2 ring-[#0284C7]/30',
              Icon: User,
            },
            {
              key: 'avail',
              label: 'Còn chỗ',
              active: onlyAvailable,
              onClick: () => {
                setOnlyAvailable((v) => !v);
                setOffset(0);
              },
              idleCls: 'bg-[#E8F9EE] text-[#16A34A]',
              activeCls: 'bg-[#16A34A] text-white ring-2 ring-[#16A34A]/30',
              Icon: CheckCircle2,
            },
            {
              key: 'filter',
              label: 'Bộ lọc',
              active: Boolean(
                showAdvanced || districtCode || maxFeeVnd !== undefined || skillLevel || venueId,
              ),
              onClick: () => setShowAdvanced((v) => !v),
              idleCls: 'bg-[#FFF2D8] text-[#FF8A1F]',
              activeCls: 'bg-[#FF8A1F] text-white ring-2 ring-[#FF8A1F]/30',
              Icon: SlidersHorizontal,
            },
          ].map(({ key, label, active, onClick, idleCls, activeCls, Icon }) => (
            <motion.button
              key={key}
              type="button"
              whileHover={{ y: -3, scale: 1.04 }}
              whileTap={{ scale: 0.9 }}
              transition={PLAYFUL_SPRING}
              onClick={onClick}
              className="flex flex-col items-center gap-1.5"
            >
              <motion.span
                animate={active ? { rotate: [0, -8, 6, 0] } : {}}
                transition={{ duration: 0.3 }}
                className={`flex h-[52px] w-[52px] items-center justify-center rounded-[16px] transition-colors ${
                  active ? activeCls : idleCls
                }`}
              >
                <Icon className="h-5 w-5" />
              </motion.span>
              <span
                className={`text-[11px] ${
                  active ? 'font-bold text-[#111318]' : 'font-semibold text-[#525866]'
                }`}
              >
                {label}
              </span>
            </motion.button>
          ))}
        </div>

        {/* Expandable Filters */}
        <AnimatePresence initial={false}>
          {showAdvanced && (
            <motion.div
              key="adv-filters"
              initial={{ opacity: 0, height: 0, y: -6 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={{ opacity: 0, height: 0, y: -6 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="space-y-3 rounded-[22px] bg-[#F5F6FA] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-extrabold text-[#111318]">
                    Bộ lọc
                  </span>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-bold text-[#FF8A1F] hover:underline"
                  >
                    Đặt lại
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block rounded-2xl bg-white px-3 py-2">
                    <span className="block text-[10px] font-semibold text-[#8A909E]">Quận</span>
                    <select
                      value={districtCode}
                      onChange={(e) => {
                        setDistrictCode(e.target.value);
                        setVenueId(undefined);
                        setOffset(0);
                      }}
                      className="mt-0.5 w-full bg-transparent text-xs font-bold text-[#111318] focus:outline-none"
                    >
                      <option value="">Tất cả</option>
                      {districts.map((code) => (
                        <option key={code} value={code}>
                          {formatDistrict(code)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block rounded-2xl bg-white px-3 py-2">
                    <span className="block text-[10px] font-semibold text-[#8A909E]">
                      Phí tối đa
                    </span>
                    <select
                      value={maxFeeVnd ?? ''}
                      onChange={(e) => {
                        setMaxFeeVnd(e.target.value ? Number(e.target.value) : undefined);
                        setOffset(0);
                      }}
                      className="mt-0.5 w-full bg-transparent text-xs font-bold text-[#111318] focus:outline-none"
                    >
                      <option value="">Không giới hạn</option>
                      <option value="50000">≤ 50.000đ</option>
                      <option value="70000">≤ 70.000đ</option>
                      <option value="80000">≤ 80.000đ</option>
                      <option value="100000">≤ 100.000đ</option>
                    </select>
                  </label>

                  <SkillSelect
                    label="Trình độ"
                    value={skillLevel}
                    allowEmpty
                    emptyLabel="Tất cả"
                    variant="white"
                    onChange={(next) => {
                      setSkillLevel(next);
                      setOffset(0);
                    }}
                  />

                  <label className="block rounded-2xl bg-white px-3 py-2">
                    <span className="block text-[10px] font-semibold text-[#8A909E]">
                      Giới tính
                    </span>
                    <select
                      value={genderFilter ?? ''}
                      onChange={(e) => {
                        setGenderFilter((e.target.value || undefined) as Gender | undefined);
                        setOffset(0);
                      }}
                      className="mt-0.5 w-full bg-transparent text-xs font-bold text-[#111318] focus:outline-none"
                    >
                      <option value="">Tất cả</option>
                      <option value="MALE">Nam</option>
                      <option value="FEMALE">Nữ</option>
                    </select>
                  </label>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Section Header */}
        <div className="flex items-center justify-between pt-1">
          <h2 className="font-display text-[19px] font-extrabold text-[#111318]">
            Kèo sắp diễn ra
          </h2>
          <div className="flex items-center gap-1.5">
            {profile?.skill_level && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  setSkillLevel(
                    skillLevel === profile.skill_level ? undefined : profile.skill_level,
                  );
                  setOffset(0);
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  skillLevel === profile.skill_level
                    ? 'bg-[#7C5CFF] text-white'
                    : 'bg-[#EFE7FF] text-[#7C5CFF]'
                }`}
              >
                Hợp {formatSkill(profile.skill_level)}
              </motion.button>
            )}
            <span className="rounded-full bg-[#F5F6FA] px-2.5 py-1 text-[11px] font-semibold text-[#525866]">
              {total}
            </span>
          </div>
        </div>

        <ErrorBanner error={error} onDismiss={() => setError(null)} />

        {/* Sessions List */}
        {loading ? (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : sessions.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={PLAYFUL_SPRING}
            className="rounded-[24px] bg-[#F5F6FA] p-6 text-center space-y-3"
          >
            <div className="mx-auto h-32 w-full overflow-hidden rounded-[20px] bg-grad-lavender">
              <img
                src="/assets/web-hero-3d.jpg"
                alt="Chưa có kèo"
                className="animate-float-gentle h-full w-full object-cover"
              />
            </div>
            <h3 className="font-display text-base font-extrabold text-[#111318]">
              Chưa có kèo phù hợp
            </h3>
            <div className="flex justify-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={resetFilters}
                className="rounded-full bg-white px-4 py-2 text-xs font-bold text-[#111318] shadow-card-soft"
              >
                Xóa lọc
              </motion.button>
              <Link
                to="/sessions/new"
                className="rounded-full bg-[#FF8A1F] px-4 py-2 text-xs font-bold text-white"
              >
                Tạo kèo
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={`${districtCode}-${venueId}-${playType}-${selectedDayKey}-${offset}`}
            variants={staggerList}
            initial="hidden"
            animate="visible"
            className="space-y-3"
          >
            {sessions.map((s) => {
              const st = DISPLAY_STATUS_META[s.display_status];
              const isOpen = s.display_status === 'AVAILABLE';
              const iconStyle =
                s.play_type === 'DOUBLES'
                  ? 'bg-[#FFF3E0] text-[#FF8A1F]'
                  : 'bg-[#DCF2FF] text-[#0284C7]';

              return (
                <motion.div
                  key={s.id}
                  variants={staggerItem}
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.985 }}
                  transition={PLAYFUL_SPRING}
                >
                  <Link
                    to={`/sessions/${s.id}`}
                    className="block rounded-[20px] border border-[#ECEFF4] bg-white p-3.5 shadow-card-soft transition hover:border-[#D6DBE6]"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] ${iconStyle}`}
                      >
                        {s.play_type === 'DOUBLES' ? (
                          <Zap className="h-5 w-5" />
                        ) : (
                          <Compass className="h-5 w-5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-display text-[15px] font-bold text-[#111318]">
                          {s.title}
                        </h3>
                        <p className="truncate text-[11px] font-medium text-[#525866]">
                          {s.venue.name} • {formatDayShort(s.starts_at)}{' '}
                          {formatTimeRange(s.starts_at, s.ends_at)}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold ${
                          isOpen
                            ? 'bg-[#FF8A1F] text-white'
                            : 'bg-[#F1F3F7] text-[#8A909E]'
                        }`}
                      >
                        {isOpen ? 'Vào kèo' : st.label}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#EFE7FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#7C5CFF]">
                          {formatSkill(s.min_level)} → {formatSkill(s.max_level)}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${st.bg} ${st.text}`}
                        >
                          {s.accepted_count}/{s.capacity} chỗ
                        </span>
                        <span className="rounded-full bg-[#F5F6FA] px-2.5 py-0.5 text-[10px] font-semibold text-[#525866]">
                          {s.gender_policy === 'ANY'
                            ? formatPlayType(s.play_type)
                            : formatGenderPolicy(s.gender_policy)}
                        </span>
                      </div>

                      <span className="font-mono text-[11px] font-bold text-[#111318]">
                        {formatCompactVnd(s.fee_male_vnd)} / {formatCompactVnd(s.fee_female_vnd)}
                      </span>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {total > PAGE_LIMIT && (
          <div className="flex items-center justify-between pt-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_LIMIT))}
              className="rounded-full bg-[#F5F6FA] px-3.5 py-1.5 text-xs font-bold text-[#111318] disabled:opacity-40"
            >
              ← Trước
            </motion.button>
            <span className="font-mono text-[11px] font-semibold text-[#525866]">
              Trang {currentPage} / {totalPages}
            </span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              disabled={offset + PAGE_LIMIT >= total}
              onClick={() => setOffset(offset + PAGE_LIMIT)}
              className="rounded-full bg-[#111318] px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-40"
            >
              Sau →
            </motion.button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
