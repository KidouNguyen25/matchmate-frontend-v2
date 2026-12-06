import { motion } from 'framer-motion';

const PIECES = [
  { x: -120, y: -70, r: -35, color: '#FF8A1F', size: 10 },
  { x: -85, y: -110, r: 45, color: '#EC5FD4', size: 8 },
  { x: -45, y: -95, r: -60, color: '#7C5CFF', size: 11 },
  { x: 0, y: -120, r: 25, color: '#16A34A', size: 9 },
  { x: 48, y: -102, r: 70, color: '#38BDF8', size: 10 },
  { x: 92, y: -85, r: -45, color: '#FF8A1F', size: 8 },
  { x: 125, y: -60, r: 50, color: '#EC5FD4', size: 10 },
  { x: -100, y: -30, r: 80, color: '#FFE566', size: 9 },
  { x: 104, y: -25, r: -75, color: '#7C5CFF', size: 9 },
  { x: -20, y: -75, r: 30, color: '#FF8A1F', size: 7 },
  { x: 26, y: -70, r: -30, color: '#16A34A', size: 7 },
];

export function ConfettiBurst() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-12 z-20 flex justify-center overflow-visible"
    >
      {PIECES.map((p, idx) => (
        <motion.span
          key={idx}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0, rotate: 0 }}
          animate={{
            opacity: [0, 1, 1, 0],
            x: p.x,
            y: [0, p.y, p.y + 42],
            scale: [0.3, 1.15, 0.85],
            rotate: p.r * 3,
          }}
          transition={{
            duration: 1.35,
            delay: idx * 0.03,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: idx % 2 === 0 ? '9999px' : '3px',
          }}
          className="absolute"
        />
      ))}
    </div>
  );
}
