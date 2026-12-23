import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { MEDIA_ASSETS, type CoreInstructor } from '../data/studioData';

interface InstructorPortraitProps {
  instructor: CoreInstructor;
  totalCount: number;
  isEvening: boolean;
}

export function InstructorPortrait({
  instructor,
  totalCount,
  isEvening,
}: InstructorPortraitProps) {
  const prefersReducedMotion = useReducedMotion();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [instructor.id]);

  const asset = MEDIA_ASSETS[instructor.mediaKey];

  return (
    <div className="relative mx-auto w-full max-w-[440px] md:mx-0 md:max-w-none">
      <div
        className="relative aspect-[4/5] w-full overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-secondary)]"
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
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full"
        >
          {!hasError ? (
            <img
              src={asset.src}
              alt={asset.alt}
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
      <div className="mt-3 flex items-start justify-between gap-4 border-t border-[var(--border-hairline)] pt-2.5 text-[11px] leading-snug text-[var(--text-muted)]">
        <span data-testid="instructor-experience-caption" className="min-w-0 flex-1">
          {instructor.experience}
        </span>
        <span className="tabular-figures whitespace-nowrap shrink-0 tracking-[0.12em]">
          {instructor.number} / 0{totalCount}
        </span>
      </div>
    </div>
  );
}
