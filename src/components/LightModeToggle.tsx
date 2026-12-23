import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

interface LightModeToggleProps {
  isEvening: boolean;
  onToggle: () => void;
}

const HOLD_DURATION_MS = 1200;
const RING_RADIUS = 17;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function LightModeToggle({ isEvening, onToggle }: LightModeToggleProps) {
  const prefersReducedMotion = useReducedMotion();
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const triggeredByHoldRef = useRef<boolean>(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.4 });
  const springY = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.4 });

  const stopHold = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsHolding(false);
    setHoldProgress(0);
  };

  useEffect(() => stopHold, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    triggeredByHoldRef.current = false;
    setIsHolding(true);
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const ratio = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(ratio);

      if (ratio >= 1) {
        triggeredByHoldRef.current = true;
        stopHold();
        onToggle();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handlePointerUp = () => stopHold();

  const handleClick = () => {
    if (triggeredByHoldRef.current) {
      triggeredByHoldRef.current = false;
      return;
    }
    onToggle();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse') return;
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    rawX.set((e.clientX - (rect.left + rect.width / 2)) * 0.22);
    rawY.set((e.clientY - (rect.top + rect.height / 2)) * 0.22);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
    stopHold();
  };

  const statusLabel = isEvening ? 'Вечерняя лампа' : 'Дневной свет';
  const ariaLabel = isEvening
    ? 'Переключить свет: вернуть дневной свет'
    : 'Переключить свет: включить вечернюю лампу';

  return (
    <motion.div
      ref={wrapperRef}
      style={prefersReducedMotion ? undefined : { x: springX, y: springY }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="inline-flex shrink-0 items-center"
    >
      <button
        type="button"
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-pressed={isEvening}
        aria-label={ariaLabel}
        data-cursor="Свет"
        data-testid="light-mode-toggle"
        className="group inline-flex min-h-[44px] items-center gap-2.5 rounded-full py-1 sm:pl-1 sm:pr-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)]"
      >
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)] transition-colors duration-300 group-hover:border-[var(--accent-amber)]">
          <svg
            width="40"
            height="40"
            viewBox="0 0 40 40"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -rotate-90"
          >
            <circle
              cx="20"
              cy="20"
              r={RING_RADIUS}
              fill="none"
              stroke="var(--accent-amber)"
              strokeWidth="1.75"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - holdProgress)}
              style={{ opacity: isHolding ? 1 : 0 }}
            />
          </svg>

          <motion.svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            animate={{ rotate: isEvening ? 180 : 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]"
          >
            {isEvening ? (
              <>
                <path
                  d="M12 4.5C9 4.5 7 6.8 7 9.8C7 11.9 8.2 13.4 9.5 14.5C9.8 14.8 10 15.2 10 15.7V17H14V15.7C14 15.2 14.2 14.8 14.5 14.5C15.8 13.4 17 11.9 17 9.8C17 6.8 15 4.5 12 4.5Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
                <path d="M10 19.5H14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                <circle cx="12" cy="10" r="1.5" fill="currentColor" />
              </>
            ) : (
              <>
                <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.4" />
                <path
                  d="M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7.1 7.1M16.9 16.9L18.7 18.7M18.7 5.3L16.9 7.1M7.1 16.9L5.3 18.7"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                />
              </>
            )}
          </motion.svg>
        </span>

        <span className="hidden flex-col leading-tight sm:flex">
          <span className="text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
            {statusLabel}
          </span>
          <span className="hidden text-[11px] text-[var(--text-muted)] whitespace-nowrap lg:block">
            {isEvening ? 'Клик или удержание · день' : 'Клик или удержание · вечер'}
          </span>
        </span>
      </button>
    </motion.div>
  );
}
