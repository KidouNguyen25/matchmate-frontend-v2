import { AnimatePresence, motion } from 'framer-motion';
import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ErrorBanner } from '../components/SharedUI';
import { SkillSelect } from '../components/SkillSelect';
import { useAuth } from '../context/AuthContext';
import { GENTLE_SPRING, PLAYFUL_SPRING } from '../lib/motion';
import type { RegistrableGender, SkillLevel } from '../types/api';

export function AuthPage() {
  const { login, registerAndLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const rawFrom = (location.state as { from?: string } | null)?.from;
  const fromPath = rawFrom && rawFrom !== '/auth' ? rawFrom : '/';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('TBK');
  const [gender, setGender] = useState<RegistrableGender>('MALE');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }
    if (mode === 'register') {
      if (password.length < 8 || password.length > 128) {
        setError('Mật khẩu cần dài từ 8 đến 128 ký tự.');
        return;
      }
      if (!displayName.trim() || displayName.trim().length > 80) {
        setError('Tên hiển thị cần dài từ 1 đến 80 ký tự.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await registerAndLogin({
          email,
          password,
          display_name: displayName,
          skill_level: skillLevel,
          gender,
        });
      }
      navigate(fromPath, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell hideChrome hideTabBar>
      <div className="flex flex-1 flex-col justify-between px-5 pt-5 pb-8">
        <div>
          {/* Clean Brand Mark */}
          <div className="pb-4 text-center">
            <span className="font-display text-[24px] font-extrabold tracking-tight text-[#111318]">
              matchmate<span className="text-[28px] leading-none text-[#FF8A1F]">.</span>
            </span>
          </div>

          {/* Clean Hero Illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={GENTLE_SPRING}
            className="mb-6 overflow-hidden rounded-[28px] bg-grad-sky shadow-card-soft"
          >
            <img
              src="/assets/login-gate-hero.jpg"
              alt="MatchMate"
              className="animate-float-gentle h-[220px] w-full object-cover"
            />
          </motion.div>

          {/* Short Welcome Headline (avoids repeating "Đăng nhập" 3x) */}
          <motion.h1
            key={mode}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={GENTLE_SPRING}
            className="mb-5 text-center font-display text-[26px] font-extrabold leading-tight tracking-tight text-[#111318]"
          >
            {mode === 'login' ? 'Chào mừng trở lại' : 'Tạo hồ sơ cầu lông'}
          </motion.h1>

          {/* Sliding Segmented Switch */}
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-[#F5F6FA] p-1">
            {(['login', 'register'] as const).map((tab) => {
              const active = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setMode(tab);
                    setError(null);
                  }}
                  className="relative rounded-full py-2.5 text-xs font-bold"
                >
                  {active && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={PLAYFUL_SPRING}
                      className="absolute inset-0 rounded-full bg-[#111318]"
                    />
                  )}
                  <span
                    className={`relative z-10 transition-colors ${
                      active ? 'text-white' : 'text-[#525866] hover:text-[#111318]'
                    }`}
                  >
                    {tab === 'login' ? 'Đăng nhập' : 'Đăng ký'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mb-3">
            <ErrorBanner error={error} onDismiss={() => setError(null)} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <AnimatePresence initial={false}>
              {mode === 'register' && (
                <motion.div
                  key="reg-name"
                  initial={{ opacity: 0, height: 0, y: -6 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden"
                >
                  <div className="flex h-12 items-center rounded-2xl bg-[#F5F6FA] px-4 focus-within:ring-2 focus-within:ring-[#111318]">
                    <input
                      type="text"
                      placeholder="Tên hiển thị"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={80}
                      required
                      className="w-full bg-transparent text-sm font-medium text-[#111318] placeholder:text-[#8A909E] focus:outline-none"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex h-12 items-center rounded-2xl bg-[#F5F6FA] px-4 transition focus-within:ring-2 focus-within:ring-[#111318]">
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                className="w-full bg-transparent text-sm font-medium text-[#111318] placeholder:text-[#8A909E] focus:outline-none"
              />
            </div>

            <div className="flex h-12 items-center justify-between gap-2 rounded-2xl bg-[#F5F6FA] px-4 transition focus-within:ring-2 focus-within:ring-[#111318]">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder={mode === 'register' ? 'Mật khẩu (tối thiểu 8 ký tự)' : 'Mật khẩu'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                className="w-full bg-transparent text-sm font-medium text-[#111318] placeholder:text-[#8A909E] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="shrink-0 rounded-full p-1 text-[#8A909E] transition hover:bg-white hover:text-[#111318]"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <AnimatePresence initial={false}>
              {mode === 'register' && (
                <motion.div
                  key="reg-meta"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.24 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <SkillSelect
                      label="Trình độ"
                      value={skillLevel}
                      onChange={(next) => next && setSkillLevel(next)}
                    />

                    <div className="flex flex-col justify-between rounded-2xl bg-[#FFF2D8] px-3.5 py-2.5">
                      <span className="block text-[11px] font-semibold text-[#D97706]">
                        Giới tính
                      </span>
                      <div className="mt-1 flex gap-1.5">
                        {(['MALE', 'FEMALE'] as const).map((g) => (
                          <motion.button
                            key={g}
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => setGender(g)}
                            className={`flex-1 rounded-full py-1.5 text-xs font-bold transition ${
                              gender === g
                                ? 'bg-[#FF8A1F] text-white'
                                : 'bg-white text-[#525866] hover:text-[#111318]'
                            }`}
                          >
                            {g === 'MALE' ? 'Nam' : 'Nữ'}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              disabled={submitting}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.97 }}
              transition={PLAYFUL_SPRING}
              className="shimmer-overlay bg-grad-sunset relative mt-2 flex h-[52px] w-full items-center justify-center gap-2 overflow-hidden rounded-full text-[15px] font-bold text-white shadow-playful disabled:opacity-50"
            >
              <span>
                {submitting
                  ? 'Đang xử lý...'
                  : mode === 'login'
                    ? 'Đăng nhập'
                    : 'Tạo tài khoản'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
