import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { Compass, Map, Plus, User, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import { PLAYFUL_SPRING, pageVariants } from '../lib/motion';

interface AppShellProps {
  children: ReactNode;
  hideChrome?: boolean;
  hideTabBar?: boolean;
}

const TABS = [
  { to: '/', label: 'Kèo', icon: Compass, match: (p: string) => p === '/' },
  { to: '/venues', label: 'Bản đồ', icon: Map, match: (p: string) => p.startsWith('/venues') },
  { to: '/matching', label: 'Ghép', icon: Zap, match: (p: string) => p.startsWith('/matching') },
  { to: '/me', label: 'Tôi', icon: User, match: (p: string) => p.startsWith('/me') },
];

export function AppShell({ children, hideChrome = false, hideTabBar = false }: AppShellProps) {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  const isCreateRoute = pathname === '/sessions/new';

  return (
    <div className="min-h-dvh bg-[#F5F6FA] sm:py-5 sm:px-4">
      <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col bg-white sm:min-h-[calc(100dvh-2.5rem)] sm:rounded-[32px] sm:border sm:border-[#ECEFF4] sm:shadow-playful overflow-x-clip relative">
        {!hideChrome && (
          <header className="sticky top-0 z-30 flex items-center justify-between bg-white/90 px-4 py-3 backdrop-blur-md border-b border-[#F1F3F7]">
            <Link
              to="/"
              className="group flex items-baseline gap-0.5 font-display text-[21px] font-extrabold tracking-tight text-[#111318]"
            >
              matchmate
              <motion.span
                animate={{ scale: [1, 1.25, 1] }}
                transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 3.5 }}
                className="inline-block text-[24px] leading-none text-[#FF8A1F]"
              >
                .
              </motion.span>
            </Link>

            {isAuthenticated && !isCreateRoute && (
              <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.94 }}>
                <Link
                  to="/sessions/new"
                  className="inline-flex items-center gap-1 rounded-full bg-[#111318] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#262A34]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tạo kèo
                </Link>
              </motion.div>
            )}
          </header>
        )}

        <motion.main
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className={`flex-1 flex flex-col ${hideTabBar ? '' : 'pb-24'}`}
        >
          {children}
        </motion.main>

        {/* Liquid Sliding Floating Capsule TabBar — 4 distinct, non-overlapping tabs */}
        {!hideTabBar && (
          <nav
            aria-label="Điều hướng chính"
            className="fixed bottom-4 left-1/2 z-[500] w-[calc(100%-2rem)] max-w-[404px] -translate-x-1/2 rounded-full border border-[#ECEFF4] bg-white/95 p-1.5 shadow-playful backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-1">
              {TABS.map((tab) => {
                const active = tab.match(pathname);
                const Icon = tab.icon;
                return (
                  <Link
                    key={tab.to}
                    to={tab.to}
                    className="relative flex h-11 flex-1 items-center justify-center rounded-full text-xs font-bold"
                  >
                    {active && (
                      <motion.span
                        layoutId="active-tab-pill"
                        transition={PLAYFUL_SPRING}
                        className="absolute inset-0 rounded-full bg-[#111318]"
                      />
                    )}
                    <motion.span
                      whileTap={{ scale: 0.9 }}
                      className={`relative z-10 flex items-center justify-center gap-1.5 px-3 transition-colors ${
                        active ? 'text-white' : 'text-[#8A909E] hover:text-[#111318]'
                      }`}
                    >
                      <motion.span
                        animate={active ? { rotate: [0, -10, 8, 0], scale: [1, 1.15, 1] } : {}}
                        transition={{ duration: 0.36 }}
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" />
                      </motion.span>
                      {active && (
                        <motion.span
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: 'auto' }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden whitespace-nowrap"
                        >
                          {tab.label}
                        </motion.span>
                      )}
                    </motion.span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
