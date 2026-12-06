import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';
import { SKILL_BY_CODE, SKILL_LEVELS } from '../lib/constants';
import { PLAYFUL_SPRING } from '../lib/motion';
import type { SkillLevel } from '../types/api';

function getRankBadgeStyle(rank: number, selected: boolean): string {
  if (selected) return 'bg-[#FF8A1F] text-white shadow-sm';
  if (rank === 1) return 'bg-[#DCF2FF] text-[#0284C7]';
  if (rank <= 4) return 'bg-[#E8F9EE] text-[#16A34A]';
  if (rank <= 7) return 'bg-[#E4FBD3] text-[#15803D]';
  if (rank <= 10) return 'bg-[#FFF2D8] text-[#D97706]';
  if (rank <= 13) return 'bg-[#EFE7FF] text-[#7C5CFF]';
  if (rank <= 16) return 'bg-[#FFE6F4] text-[#DB2777]';
  return 'bg-[#111318] text-white';
}

interface SkillSelectProps {
  label: string;
  value?: SkillLevel;
  onChange: (value: SkillLevel | undefined) => void;
  allowEmpty?: boolean;
  emptyLabel?: string;
  variant?: 'lavender' | 'white';
}

export function SkillSelect({
  label,
  value,
  onChange,
  allowEmpty = false,
  emptyLabel = 'Tất cả',
  variant = 'lavender',
}: SkillSelectProps) {
  const [open, setOpen] = useState(false);

  const selectedMeta = value ? SKILL_BY_CODE[value] : null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const triggerBg =
    variant === 'lavender'
      ? 'bg-[#EFE7FF] hover:bg-[#E7DCFF]'
      : 'bg-white hover:bg-[#FAFBFD]';

  const labelColor = variant === 'lavender' ? 'text-[#7C5CFF]' : 'text-[#8A909E]';

  return (
    <>
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={() => setOpen(true)}
        className={`flex w-full flex-col rounded-2xl px-3.5 py-2.5 text-left transition ${triggerBg}`}
      >
        <span className={`block text-[11px] font-semibold ${labelColor}`}>{label}</span>
        <div className="mt-1 flex w-full items-center justify-between gap-1.5">
          {selectedMeta ? (
            <span className="flex min-w-0 items-center gap-2">
              <span
                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${getRankBadgeStyle(
                  selectedMeta.rank,
                  true,
                )}`}
              >
                {selectedMeta.rank}
              </span>
              <span className="truncate font-display text-[15px] font-extrabold text-[#111318]">
                {selectedMeta.short}
              </span>
              <span className="hidden truncate text-[11px] font-medium text-[#525866] min-[380px]:inline">
                {selectedMeta.group}
              </span>
            </span>
          ) : (
            <span className="truncate text-xs font-bold text-[#111318]">{emptyLabel}</span>
          )}
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#525866] transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </div>
      </motion.button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div className="fixed inset-0 z-[900] flex items-end justify-center sm:items-center sm:p-4">
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setOpen(false)}
                  className="absolute inset-0 bg-[#111318]/40 backdrop-blur-[3px]"
                />

                {/* Playful Rounded Sheet */}
                <motion.div
                  role="listbox"
                  aria-label={label}
                  initial={{ opacity: 0, y: 40, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 30, scale: 0.96 }}
                  transition={PLAYFUL_SPRING}
                  className="relative z-10 flex max-h-[76dvh] w-full max-w-[420px] flex-col overflow-hidden rounded-t-[28px] bg-white shadow-playful sm:rounded-[28px]"
                >
                  {/* Drag handle + Header */}
                  <div className="flex flex-col border-b border-[#ECEFF4] px-5 pt-3 pb-3.5">
                    <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[#E2E6EE] sm:hidden" />
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[#111318]">
                          {label}
                        </h3>
                        <p className="text-[11px] font-medium text-[#8A909E]">
                          19 bậc từ Mới tập (1) đến Tốt+ (19)
                        </p>
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setOpen(false)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F6FA] text-[#525866] hover:bg-[#ECEFF4] hover:text-[#111318]"
                        aria-label="Đóng"
                      >
                        <X className="h-4 w-4" />
                      </motion.button>
                    </div>
                  </div>

                  {/* Scrollable Options List */}
                  <div className="no-scrollbar flex-1 space-y-1.5 overflow-y-auto px-3.5 py-3">
                    {allowEmpty && (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          onChange(undefined);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-[18px] px-3 py-2.5 transition ${
                          !value
                            ? 'bg-[#FFF2D8] ring-1 ring-[#FF8A1F]/40'
                            : 'bg-[#F5F6FA]/70 hover:bg-[#F5F6FA]'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white font-mono text-xs font-bold text-[#525866] shadow-xs">
                            *
                          </span>
                          <span className="font-display text-sm font-bold text-[#111318]">
                            {emptyLabel}
                          </span>
                        </span>
                        {!value && (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FF8A1F] text-white">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </motion.button>
                    )}

                    {SKILL_LEVELS.map((s) => {
                      const active = value === s.code;
                      return (
                        <motion.button
                          key={s.code}
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            onChange(s.code);
                            setOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-[18px] px-3 py-2.5 transition ${
                            active
                              ? 'bg-[#FFF3E0] ring-1.5 ring-[#FF8A1F]'
                              : 'bg-white hover:bg-[#F5F6FA]'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            {/* Leading Circular Rank Number Badge */}
                            <span
                              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold transition ${getRankBadgeStyle(
                                s.rank,
                                active,
                              )}`}
                            >
                              {s.rank}
                            </span>

                            <span className="flex items-baseline gap-2">
                              <span className="font-display text-[15px] font-extrabold text-[#111318]">
                                {s.short}
                              </span>
                              <span className="text-xs font-medium text-[#525866]">
                                {s.group}
                              </span>
                            </span>
                          </span>

                          {active && (
                            <motion.span
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={PLAYFUL_SPRING}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FF8A1F] text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </motion.span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
