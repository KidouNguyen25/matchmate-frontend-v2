import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { getAvatarPastel, getInitials } from '../lib/format';
import { PLAYFUL_SPRING } from '../lib/motion';

export function AvatarCircle({
  name,
  seed,
  size = 36,
  imageSrc,
  ring = true,
  className = '',
}: {
  name: string;
  seed?: number | string;
  size?: number;
  imageSrc?: string;
  ring?: boolean;
  className?: string;
}) {
  const bg = getAvatarPastel(seed ?? name);
  return (
    <motion.div
      whileHover={{ scale: 1.08, y: -2 }}
      transition={PLAYFUL_SPRING}
      style={{ width: size, height: size, backgroundColor: imageSrc ? undefined : bg }}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-extrabold text-[#111318] ${
        ring ? 'ring-2 ring-white' : ''
      } ${className}`}
      title={name}
    >
      {imageSrc ? (
        <img src={imageSrc} alt={name} className="h-full w-full object-cover" />
      ) : (
        <span style={{ fontSize: Math.max(10, Math.round(size * 0.34)) }}>
          {getInitials(name)}
        </span>
      )}
    </motion.div>
  );
}

export function ErrorBanner({
  error,
  onDismiss,
}: {
  error: unknown;
  onDismiss?: () => void;
}) {
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : 'Có lỗi xảy ra.';

  return (
    <AnimatePresence>
      {Boolean(error) && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.96 }}
          transition={PLAYFUL_SPRING}
          className="flex items-start gap-2.5 rounded-2xl bg-[#FEECEC] px-3.5 py-3 text-xs text-[#B91C1C]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
          <p className="flex-1 font-semibold leading-snug">{message}</p>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-full p-1 text-[#DC2626] hover:bg-white/60"
              aria-label="Đóng"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function SuccessBanner({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss?: () => void;
}) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.96 }}
          transition={PLAYFUL_SPRING}
          className="flex items-start gap-2.5 rounded-2xl bg-[#E8F9EE] px-3.5 py-3 text-xs text-[#15803D]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
          <p className="flex-1 font-semibold leading-snug">{message}</p>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-full p-1 text-[#15803D] hover:bg-white/60"
              aria-label="Đóng"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-[20px] border border-[#ECEFF4] bg-white p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-[15px] bg-[#F1F3F7]" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded-full bg-[#F1F3F7]" />
          <div className="h-3 w-1/2 rounded-full bg-[#F5F6FA]" />
        </div>
      </div>
      <div className="flex gap-2">
        <div className="h-5 w-16 rounded-full bg-[#F5F6FA]" />
        <div className="h-5 w-16 rounded-full bg-[#F5F6FA]" />
      </div>
    </div>
  );
}
