import { useEffect, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { MEDIA_ASSETS, type CoreInstructor } from '../data/studioData';
import { formatOrdinal } from '../utils/studioLogic';

interface InstructorPortraitProps {
  instructor: CoreInstructor;
  index: number;
  totalCount: number;
  isEvening: boolean;
  direction?: 1 | -1;
}

export function InstructorPortrait({
  instructor,
  index,
  totalCount,
  isEvening,
  direction = 1,
}: InstructorPortraitProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hasError, setHasError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(35);
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const parallaxX = useMotionValue(0);
  const parallaxY = useMotionValue(0);

  const smoothSheenX = useSpring(sheenX, { stiffness: 180, damping: 28 });
  const smoothSheenY = useSpring(sheenY, { stiffness: 180, damping: 28 });
  const smoothTiltX = useSpring(tiltX, { stiffness: 200, damping: 26 });
  const smoothTiltY = useSpring(tiltY, { stiffness: 200, damping: 26 });
  const smoothParallaxX = useSpring(parallaxX, { stiffness: 170, damping: 24 });
  const smoothParallaxY = useSpring(parallaxY, { stiffness: 170, damping: 24 });

  const lightSheenBg = useMotionTemplate`radial-gradient(290px circle at ${smoothSheenX}% ${smoothSheenY}%, ${
    isEvening ? 'rgba(234, 176, 106, 0.28)' : 'rgba(255, 250, 240, 0.36)'
  } 0%, transparent 66%)`;

  useEffect(() => {
    setHasError(false);
  }, [instructor.id]);

  const asset = MEDIA_ASSETS[instructor.mediaKey];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    sheenX.set(nx * 100);
    sheenY.set(ny * 100);

    // Delicate architectural depth tilt (±3.2deg) & micro-parallax (±5px)
    tiltX.set((0.5 - ny) * 6.4);
    tiltY.set((nx - 0.5) * 6.4);
    parallaxX.set((0.5 - nx) * 8);
    parallaxY.set((0.5 - ny) * 8);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    tiltX.set(0);
    tiltY.set(0);
    parallaxX.set(0);
    parallaxY.set(0);
  };

  return (
    <div className="relative mx-auto w-full max-w-[420px] md:mx-0 md:max-w-none [perspective:950px]">
      <motion.div
        onPointerMove={handlePointerMove}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setIsHovered(true);
        }}
        onPointerLeave={handlePointerLeave}
        style={
          prefersReducedMotion
            ? undefined
            : {
                rotateX: smoothTiltX,
                rotateY: smoothTiltY,
                transformStyle: 'preserve-3d',
              }
        }
        className={`relative aspect-[4/3.65] w-full overflow-hidden border bg-[var(--bg-secondary)] transition-[border-color,box-shadow] duration-500 sm:aspect-[4/4.6] lg:aspect-[4/5] ${
          isEvening
            ? 'border-[var(--border-hairline-strong)] shadow-[0_18px_46px_-22px_rgba(234,176,106,0.22)]'
            : 'border-[var(--border-hairline)] shadow-[0_16px_38px_-26px_rgba(31,26,23,0.28)]'
        }`}
        data-cursor="Мастер"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={instructor.id}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    clipPath:
                      direction > 0
                        ? 'inset(0% 0% 0% 8%)'
                        : 'inset(0% 8% 0% 0%)',
                    opacity: 0,
                    scale: 1.04,
                  }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : {
                    clipPath: 'inset(0% 0% 0% 0%)',
                    opacity: 1,
                    scale: 1,
                  }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    scale: 0.985,
                  }
            }
            transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full"
          >
            {!hasError ? (
              <motion.img
                src={asset.src}
                alt={asset.alt}
                width={asset.width}
                height={asset.height}
                referrerPolicy="no-referrer"
                onError={() => setHasError(true)}
                loading="eager"
                decoding="async"
                style={{
                  objectPosition: asset.objectPosition ?? '50% 0%',
                  x: prefersReducedMotion ? 0 : smoothParallaxX,
                  y: prefersReducedMotion ? 0 : smoothParallaxY,
                  scale: !prefersReducedMotion && isHovered ? 1.04 : 1.01,
                }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="portrait-grade block h-full w-full object-cover object-top will-change-transform"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--bg-secondary)] p-8 text-center">
                <span className="font-editorial text-7xl font-light italic text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
                  {instructor.initials}
                </span>
                <span className="mt-3 text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {instructor.name}
                </span>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Subtle interactive studio light-sheen sweep on desktop hover */}
        {!prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: isHovered ? 1 : 0,
              background: lightSheenBg,
            }}
          />
        )}

        {/* Warm architectural rim veil in evening mode */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: isEvening ? 1 : 0,
            background:
              'linear-gradient(180deg, rgba(234,176,106,0.08) 0%, rgba(19,16,14,0.04) 40%, rgba(19,16,14,0.34) 100%)',
          }}
        />
      </motion.div>

      {/* Minimal archival caption below portrait */}
      <div className="mt-2 flex items-start justify-between gap-4 border-t border-[var(--border-hairline)] pt-2 text-[11px] leading-snug text-[var(--text-muted)]">
        <span data-testid="instructor-experience-caption" className="min-w-0 flex-1">
          {instructor.experience}
        </span>
        <span className="tabular-figures shrink-0 whitespace-nowrap tracking-[0.12em]">
          {formatOrdinal(index + 1)} / {formatOrdinal(totalCount)}
        </span>
      </div>
    </div>
  );
}
