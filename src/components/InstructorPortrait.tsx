import { useEffect, useState } from 'react';
import {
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
}

export function InstructorPortrait({
  instructor,
  index,
  totalCount,
  isEvening,
}: InstructorPortraitProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hasError, setHasError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(35);
  const smoothSheenX = useSpring(sheenX, { stiffness: 180, damping: 28 });
  const smoothSheenY = useSpring(sheenY, { stiffness: 180, damping: 28 });
  const lightSheenBg = useMotionTemplate`radial-gradient(280px circle at ${smoothSheenX}% ${smoothSheenY}%, ${
    isEvening ? 'rgba(223, 154, 87, 0.22)' : 'rgba(255, 250, 240, 0.32)'
  } 0%, transparent 68%)`;

  useEffect(() => {
    setHasError(false);
  }, [instructor.id]);

  const asset = MEDIA_ASSETS[instructor.mediaKey];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    sheenX.set(((e.clientX - rect.left) / rect.width) * 100);
    sheenY.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  return (
    <div className="relative mx-auto w-full max-w-[400px] md:mx-0 md:max-w-none">
      <div
        onPointerMove={handlePointerMove}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setIsHovered(true);
        }}
        onPointerLeave={() => setIsHovered(false)}
        className="relative aspect-[4/4.6] w-full overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-secondary)] sm:aspect-[4/5]"
        data-cursor="Мастер"
      >
        <motion.div
          key={instructor.id}
          initial={
            prefersReducedMotion
              ? { opacity: 0 }
              : {
                  clipPath: 'inset(6% 0% 0% 0%)',
                  opacity: 0,
                  scale: 1.03,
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
          transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full"
        >
          {!hasError ? (
            <img
              src={asset.src}
              alt={asset.alt}
              width={asset.width}
              height={asset.height}
              onError={() => setHasError(true)}
              loading="eager"
              decoding="async"
              style={{ objectPosition: asset.objectPosition ?? '50% 0%' }}
              className="portrait-grade block h-full w-full object-cover object-top transition-transform duration-700"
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

        {/* Subtle warm veil in evening mode so portrait blends naturally into dark ink */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{
            opacity: isEvening ? 1 : 0,
            background:
              'linear-gradient(180deg, rgba(27,23,20,0.06) 0%, rgba(27,23,20,0.28) 100%)',
          }}
        />
      </div>

      {/* Minimal archival caption below portrait */}
      <div className="mt-2.5 flex items-start justify-between gap-4 border-t border-[var(--border-hairline)] pt-2 text-[11px] leading-snug text-[var(--text-muted)]">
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
