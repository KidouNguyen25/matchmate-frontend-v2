import type { Transition, Variants } from 'framer-motion';

export const PLAYFUL_SPRING: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 28,
  mass: 0.85,
};

export const SNAPPY_SPRING: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 34,
};

export const GENTLE_SPRING: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 24,
};

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 12, scale: 0.992 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.16, ease: 'easeIn' },
  },
};

export const staggerList: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.04,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: GENTLE_SPRING,
  },
};

export const popIn: Variants = {
  hidden: { opacity: 0, scale: 0.86, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: PLAYFUL_SPRING,
  },
};
