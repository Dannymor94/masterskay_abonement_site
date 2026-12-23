import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion';

interface AmbientLightVeilProps {
  isEvening: boolean;
  smoothX: MotionValue<number>;
  smoothY: MotionValue<number>;
}

/**
 * Signature tactile lighting effect of «Мастерская»:
 * - Daylight Linen: diagonal architectural morning sunlight ribbons drifting gently with scroll
 *   across raw plaster, plus a subtle warm pointer light-pool.
 * - Evening Lamp: concentrated amber oil-lamp halo and quiet diagonal rim reflections.
 * Pure GPU transforms & opacity — zero canvas loops, honors prefers-reduced-motion.
 */
export function AmbientLightVeil({
  isEvening,
  smoothX,
  smoothY,
}: AmbientLightVeilProps) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  const beamTranslateX = useTransform(scrollYProgress, [0, 1], ['-3%', '5%']);
  const beamTranslateY = useTransform(scrollYProgress, [0, 1], ['-2%', '6%']);
  const beamRotate = useTransform(scrollYProgress, [0, 1], [-14, -9]);
  const counterTranslateX = useTransform(scrollYProgress, [0, 1], ['4%', '-4%']);

  return (
    <div
      aria-hidden="true"
      data-testid="ambient-light-veil"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Pointer-following warm architectural light pool */}
      <motion.div
        className="h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full will-change-transform"
        style={{
          x: prefersReducedMotion ? 420 : smoothX,
          y: prefersReducedMotion ? 240 : smoothY,
          opacity: isEvening ? 0.95 : 0.85,
          background:
            'radial-gradient(circle, var(--light-pool) 0%, transparent 66%)',
        }}
      />

      {/* Primary Diagonal Architectural Window Sunbeam / Evening Lamp Shaft */}
      <motion.div
        className="absolute -top-[22%] right-[-10%] h-[130vh] w-[58vw] max-w-[780px] origin-top will-change-transform transition-opacity duration-700"
        style={{
          x: prefersReducedMotion ? 0 : beamTranslateX,
          y: prefersReducedMotion ? 0 : beamTranslateY,
          rotate: prefersReducedMotion ? -12 : beamRotate,
          opacity: isEvening ? 0.52 : 0.62,
          background: isEvening
            ? 'linear-gradient(180deg, rgba(223, 154, 87, 0.14) 0%, rgba(200, 90, 50, 0.06) 44%, transparent 78%)'
            : 'linear-gradient(180deg, rgba(255, 250, 241, 0.72) 0%, rgba(223, 154, 87, 0.14) 46%, transparent 78%)',
          clipPath: 'polygon(18% 0%, 88% 0%, 100% 100%, 0% 100%)',
        }}
      />

      {/* Secondary Narrow Clerestory Light Ribbon (parallax counter-drift) */}
      <motion.div
        className="absolute top-[-12%] left-[8%] hidden h-[115vh] w-[26vw] max-w-[340px] origin-top will-change-transform transition-opacity duration-700 md:block"
        style={{
          x: prefersReducedMotion ? 0 : counterTranslateX,
          rotate: -16,
          opacity: isEvening ? 0.32 : 0.48,
          background: isEvening
            ? 'linear-gradient(180deg, rgba(223, 154, 87, 0.1) 0%, transparent 68%)'
            : 'linear-gradient(180deg, rgba(255, 249, 238, 0.65) 0%, rgba(200, 90, 50, 0.05) 42%, transparent 74%)',
          clipPath: 'polygon(26% 0%, 74% 0%, 96% 100%, 6% 100%)',
        }}
      />

      {/* Soft Architectural Horizon Vignette */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background: isEvening
            ? 'radial-gradient(ellipse 85% 65% at 50% 0%, rgba(223, 154, 87, 0.08) 0%, transparent 65%)'
            : 'radial-gradient(ellipse 90% 55% at 78% 6%, rgba(255, 252, 245, 0.55) 0%, transparent 62%)',
        }}
      />
    </div>
  );
}
