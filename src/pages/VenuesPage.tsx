import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Compass, MapPin, Zap } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BadmintonMap } from '../components/BadmintonMap';
import { ErrorBanner, SkeletonCard } from '../components/SharedUI';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDistrict } from '../lib/constants';
import { formatVnd } from '../lib/format';
import { PLAYFUL_SPRING, staggerItem, staggerList } from '../lib/motion';
import type { SessionSummary, VenueView } from '../types/api';

const SQUIRCLE_THEMES = [
  'bg-[#EFE7FF] text-[#7C5CFF]',
  'bg-[#FFF3E0] text-[#FF8A1F]',
  'bg-[#E8F9EE] text-[#16A34A]',
  'bg-[#FFE6F4] text-[#EC5FD4]',
  'bg-[#DCF2FF] text-[#0284C7]',
];

export function VenuesPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [districtFilter, setDistrictFilter] = useState<string>('');
  const [allVenues, setAllVenues] = useState<VenueView[]>([]);
  const [venues, setVenues] = useState<VenueView[]>([]);
  const [openSessions, setOpenSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    Promise.all([
      api.listVenues({ limit: 100 }),
      api.listSessions({ only_available: true, limit: 100 }),
    ])
      .then(([vRes, sRes]) => {
        setAllVenues(vRes.items);
        setOpenSessions(sRes.items);
      })
      .catch(() => {
        /* handled below */
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .listVenues({
        district_code: districtFilter || undefined,
        limit: 100,
      })
      .then((res) => {
        if (!cancelled) setVenues(res.items);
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
  }, [districtFilter]);

  const districts = useMemo(
    () => Array.from(new Set(allVenues.map((v) => v.district_code))),
    [allVenues],
  );

  const openCountByVenue = useMemo(() => {
    const map: Record<number, number> = {};
    for (const s of openSessions) {
      map[s.venue.id] = (map[s.venue.id] || 0) + 1;
    }
    return map;
  }, [openSessions]);

  const avgMaleFee = useMemo(() => {
    if (openSessions.length === 0) return 0;
    const sum = openSessions.reduce((acc, s) => acc + s.fee_male_vnd, 0);
    return Math.round(sum / openSessions.length);
  }, [openSessions]);

  return (
    <AppShell>
      <div className="space-y-4 px-4 pt-4 pb-6">
        <div className="text-center space-y-1">
          <h1 className="font-display text-[26px] font-extrabold leading-tight text-[#111318]">
            Sân cầu lông<span className="text-[#7C5CFF]">.</span>
          </h1>
        </div>

        {/* Live Interactive Pastel OpenStreetMap synced with selected district */}
        <BadmintonMap
          venues={venues.length > 0 ? venues : allVenues}
          openCountByVenue={openCountByVenue}
          selectedDistrict={districtFilter}
          totalSessions={openSessions.length}
          isAuthenticated={isAuthenticated}
          showCreateButton={false}
          onSelectVenue={(vid) => navigate(`/?venue_id=${vid}`)}
        />

        {/* Staggered 2x2 Soft Bento Summary Grid */}
        <motion.div
          variants={staggerList}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 gap-2.5"
        >
          {[
            {
              icon: <MapPin className="h-3.5 w-3.5 text-[#7C5CFF]" />,
              label: 'Sân đang mở',
              value: `${allVenues.length || venues.length} sân`,
            },
            {
              icon: <Zap className="h-3.5 w-3.5 text-[#FF8A1F]" />,
              label: 'Kèo còn chỗ',
              value: `${openSessions.length} kèo`,
            },
            {
              icon: <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />,
              label: 'Khu vực',
              value: `${districts.length} quận`,
            },
            {
              icon: <Compass className="h-3.5 w-3.5 text-[#EC5FD4]" />,
              label: 'Phí TB',
              value: avgMaleFee > 0 ? formatVnd(avgMaleFee) : '—',
            },
          ].map((tile) => (
            <motion.div
              key={tile.label}
              variants={staggerItem}
              whileHover={{ y: -2, scale: 1.02 }}
              transition={PLAYFUL_SPRING}
              className="rounded-[18px] bg-[#F5F6FA] p-3.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#525866]">
                {tile.icon}
                {tile.label}
              </div>
              <p className="mt-1.5 font-display text-[20px] font-extrabold text-[#111318]">
                {tile.value}
              </p>
            </motion.div>
          ))}
        </motion.div>

        {/* Sliding Pill District Switcher */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {['', ...districts].map((code) => {
            const active = districtFilter === code;
            return (
              <motion.button
                key={code || 'ALL'}
                type="button"
                whileTap={{ scale: 0.93 }}
                onClick={() => setDistrictFilter(code)}
                className="relative shrink-0 rounded-full px-3.5 py-2 text-xs font-bold"
              >
                {active && (
                  <motion.span
                    layoutId="venue-district-pill"
                    transition={PLAYFUL_SPRING}
                    className="absolute inset-0 rounded-full bg-[#111318]"
                  />
                )}
                <span
                  className={`relative z-10 transition-colors ${
                    active ? 'text-white' : 'text-[#525866] hover:text-[#111318]'
                  }`}
                >
                  {code ? formatDistrict(code) : 'Tất cả'}
                </span>
                {!active && (
                  <span className="absolute inset-0 -z-0 rounded-full bg-[#F5F6FA]" />
                )}
              </motion.button>
            );
          })}
        </div>

        <ErrorBanner error={error} onDismiss={() => setError(null)} />

        {loading ? (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : venues.length === 0 ? (
          <div className="rounded-[20px] bg-[#F5F6FA] p-6 text-center text-xs text-[#525866]">
            Không tìm thấy sân nào đang hoạt động ở khu vực này.
          </div>
        ) : (
          <motion.div
            key={districtFilter || 'ALL'}
            variants={staggerList}
            initial="hidden"
            animate="visible"
            className="space-y-2.5"
          >
            {venues.map((v, idx) => {
              const theme = SQUIRCLE_THEMES[idx % SQUIRCLE_THEMES.length];
              const count = openCountByVenue[v.id] || 0;
              return (
                <motion.div
                  key={v.id}
                  variants={staggerItem}
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.985 }}
                  transition={PLAYFUL_SPRING}
                >
                  <Link
                    to={`/?venue_id=${v.id}`}
                    className="flex items-center gap-3 rounded-[20px] border border-[#ECEFF4] bg-white p-3.5 shadow-card-soft transition hover:border-[#D6DBE6]"
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] ${theme}`}
                    >
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-display text-[15px] font-bold text-[#111318]">
                        {v.name}
                      </h3>
                      <p className="truncate text-[11px] text-[#525866]">{v.address}</p>
                      <p className="mt-0.5 text-[10px] font-semibold text-[#16A34A]">
                        {formatDistrict(v.district_code)} • Đang mở
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#F5F6FA] px-3 py-1.5 text-[11px] font-bold text-[#111318]">
                      {count} kèo
                      <ChevronRight className="h-3.5 w-3.5 text-[#525866]" />
                    </span>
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
