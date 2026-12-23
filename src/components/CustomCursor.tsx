import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

export function CustomCursor() {
  const prefersReducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState<string>('');
  const [isPressed, setIsPressed] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);
  const springX = useSpring(mouseX, { stiffness: 420, damping: 34, mass: 0.35 });
  const springY = useSpring(mouseY, { stiffness: 420, damping: 34, mass: 0.35 });

  const visibleRef = useRef(false);
  const labelRef = useRef('');

  useEffect(() => {
    if (prefersReducedMotion) {
      setEnabled(false);
      return;
    }

    const mediaQuery = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (min-width: 1024px)'
    );
    const update = () => {
      const next = mediaQuery.matches;
      setEnabled(next);
      if (!next) {
        visibleRef.current = false;
        setVisible(false);
        labelRef.current = '';
        setLabel('');
      }
    };
    update();
    mediaQuery.addEventListener('change', update);
    return () => mediaQuery.removeEventListener('change', update);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!enabled) return;

    const handleLeave = () => {
      visibleRef.current = false;
      setVisible(false);
      labelRef.current = '';
      setLabel('');
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        handleLeave();
        return;
      }
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }

      const target = e.target as HTMLElement | null;
      const cursorHost = target?.closest<HTMLElement>('[data-cursor]');
      const nextLabel = cursorHost?.dataset.cursor ?? '';
      if (nextLabel !== labelRef.current) {
        labelRef.current = nextLabel;
        setLabel(nextLabel);
      }
    };

    const handleDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        handleLeave();
        return;
      }
      setIsPressed(true);
    };

    const handleUp = (e: PointerEvent) => {
      setIsPressed(false);
      if (e.pointerType !== 'mouse') {
        handleLeave();
        return;
      }
      window.requestAnimationFrame(() => {
        const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
        const nextLabel = el?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? '';
        if (nextLabel !== labelRef.current) {
          labelRef.current = nextLabel;
          setLabel(nextLabel);
        }
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    window.addEventListener('touchstart', handleLeave, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('touchstart', handleLeave);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled) return null;

  const hasLabel = label.length > 0;

  return (
    <motion.div
      aria-hidden="true"
      data-testid="custom-cursor"
      className="pointer-events-none fixed left-0 top-0 z-[90] hidden select-none lg:block"
      style={{
        x: springX,
        y: springY,
      }}
      animate={{
        opacity: visible ? 1 : 0,
        scale: isPressed ? 0.88 : 1,
      }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Exact Pointer Warm Dot */}
      <div className="h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent-terracotta)]/85 shadow-sm dark:bg-[var(--accent-amber)]" />

      {/* Offset Tactile Contextual Label (never covers hovered button text) */}
      <motion.div
        className="absolute left-3.5 top-3.5 flex items-center justify-center rounded-full border border-[#F4EFE6]/30 bg-[#1B1714]/86 px-3 py-1 text-[11px] font-medium tracking-[0.03em] text-[#F4EFE6] whitespace-nowrap shadow-md dark:border-[#DF9A57]/35 dark:bg-[#2A241F]/92"
        animate={{
          opacity: hasLabel ? 1 : 0,
          scale: hasLabel ? 1 : 0.86,
          y: hasLabel ? 0 : 4,
        }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      >
        {label}
      </motion.div>
    </motion.div>
  );
}
