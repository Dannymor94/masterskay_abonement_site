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
  lightWaveKey?: number;
}

/**
 * Signature tactile lighting space of «Мастерская»:
 * - Daylight Linen: diagonal architectural morning sunlight ribbons drifting gently with scroll
 *   across warm plaster, plus a soft interactive pointer light-pool.
 * - Evening Lamp: luminous beeswax-amber architectural lamp halo, subtle candlelit horizon bloom,
 *   and breathing warm aura across deep walnut-obsidian surfaces.
 * Pure GPU transforms & opacity — honors prefers-reduced-motion.
 */
export function AmbientLightVeil({
  isEvening,
  smoothX,
  smoothY,
  lightWaveKey = 0,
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
        className="h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full will-change-transform"
        style={{
          x: prefersReducedMotion ? 420 : smoothX,
          y: prefersReducedMotion ? 240 : smoothY,
          opacity: isEvening ? 1 : 0.85,
          background: isEvening
            ? 'radial-gradient(circle, rgba(234, 176, 106, 0.24) 0%, rgba(212, 104, 63, 0.08) 38%, transparent 68%)'
            : 'radial-gradient(circle, var(--light-pool) 0%, transparent 66%)',
        }}
      />

      {/* Evening Lamp Warm Centerpiece Halo (expressive brass-lamp ambiance in dark mode) */}
      <div
        className={`absolute -top-[18%] left-1/2 h-[660px] w-[960px] -translate-x-1/2 rounded-full transition-opacity duration-700 ${
          isEvening && !prefersReducedMotion ? 'studio-breath-aura' : ''
        }`}
        style={{
          opacity: isEvening ? 0.72 : 0,
          background:
            'radial-gradient(ellipse 65% 58% at 50% 34%, rgba(234, 176, 106, 0.2) 0%, rgba(212, 104, 63, 0.09) 42%, transparent 74%)',
        }}
      />

      {/* Primary Diagonal Architectural Window Sunbeam / Evening Lamp Shaft */}
      <motion.div
        className="absolute -top-[22%] right-[-10%] h-[130vh] w-[58vw] max-w-[780px] origin-top will-change-transform transition-opacity duration-700"
        style={{
          x: prefersReducedMotion ? 0 : beamTranslateX,
          y: prefersReducedMotion ? 0 : beamTranslateY,
          rotate: prefersReducedMotion ? -12 : beamRotate,
          opacity: isEvening ? 0.68 : 0.62,
          background: isEvening
            ? 'linear-gradient(180deg, rgba(234, 176, 106, 0.2) 0%, rgba(212, 104, 63, 0.09) 46%, transparent 80%)'
            : 'linear-gradient(180deg, rgba(255, 250, 241, 0.74) 0%, rgba(223, 154, 87, 0.14) 46%, transparent 78%)',
          clipPath: 'polygon(18% 0%, 88% 0%, 100% 100%, 0% 100%)',
        }}
      />

      {/* Secondary Narrow Clerestory Light Ribbon (parallax counter-drift) */}
      <motion.div
        className="absolute top-[-12%] left-[8%] hidden h-[115vh] w-[26vw] max-w-[340px] origin-top will-change-transform transition-opacity duration-700 md:block"
        style={{
          x: prefersReducedMotion ? 0 : counterTranslateX,
          rotate: -16,
          opacity: isEvening ? 0.44 : 0.48,
          background: isEvening
            ? 'linear-gradient(180deg, rgba(234, 176, 106, 0.14) 0%, rgba(212, 104, 63, 0.04) 44%, transparent 72%)'
            : 'linear-gradient(180deg, rgba(255, 249, 238, 0.65) 0%, rgba(200, 90, 50, 0.05) 42%, transparent 74%)',
          clipPath: 'polygon(26% 0%, 74% 0%, 96% 100%, 6% 100%)',
        }}
      />

      {/* Evening Bottom Hearth Vignette / Daylight Horizon Glow */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background: isEvening
            ? 'radial-gradient(ellipse 85% 65% at 50% 0%, rgba(234, 176, 106, 0.13) 0%, transparent 62%), radial-gradient(ellipse 75% 45% at 15% 100%, rgba(212, 104, 63, 0.1) 0%, transparent 68%)'
            : 'radial-gradient(ellipse 90% 55% at 78% 6%, rgba(255, 252, 245, 0.55) 0%, transparent 62%)',
        }}
      />

      {/* Subtle Golden Light Wave Easter Egg (triggered on light toggle or studio sun mark) */}
      {lightWaveKey > 0 && !prefersReducedMotion && (
        <motion.div
          key={lightWaveKey}
          initial={{ opacity: 0.45, scale: 0.65 }}
          animate={{ opacity: 0, scale: 1.55 }}
          transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-12 right-12 h-[420px] w-[420px] rounded-full will-change-transform"
          style={{
            background: isEvening
              ? 'radial-gradient(circle, rgba(234, 176, 106, 0.36) 0%, rgba(212, 104, 63, 0.12) 45%, transparent 70%)'
              : 'radial-gradient(circle, rgba(255, 248, 232, 0.65) 0%, rgba(223, 154, 87, 0.18) 45%, transparent 70%)',
          }}
        />
      )}
    </div>
  );
}
