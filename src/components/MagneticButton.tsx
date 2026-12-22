import { useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

interface MagneticButtonProps {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: 'primary' | 'secondary';
  className?: string;
  cursorLabel?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  ariaLabel?: string;
  strength?: number;
}

export function MagneticButton({
  children,
  onClick,
  href,
  variant = 'primary',
  className = '',
  cursorLabel,
  type = 'button',
  disabled = false,
  ariaLabel,
  strength = 0.2,
}: MagneticButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.4 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || disabled || e.pointerType !== 'mouse') return;
    if (typeof window !== 'undefined' && window.innerWidth < 768) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    rawX.set((e.clientX - (rect.left + rect.width / 2)) * strength);
    rawY.set((e.clientY - (rect.top + rect.height / 2)) * strength);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const variantClasses =
    variant === 'primary'
      ? 'border border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-[#F4EFE6] hover:border-[var(--surface-inverted)]'
      : 'border border-[var(--border-hairline-strong)] bg-transparent text-[var(--text-primary)] hover:border-[var(--accent-terracotta)]';

  const fillBgClass =
    variant === 'primary'
      ? 'bg-[var(--surface-inverted)]'
      : 'bg-[var(--accent-terracotta)]';

  const hoverTextClass =
    variant === 'primary'
      ? 'group-hover:text-[var(--ink-inverted)]'
      : 'group-hover:text-[#F4EFE6]';

  const sharedClasses = `group relative inline-flex min-h-[46px] items-center justify-center overflow-hidden rounded-full px-6 py-2.5 text-sm font-medium tracking-[0.02em] whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses} ${className}`;

  const innerContent = (
    <>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 origin-bottom scale-y-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100 ${fillBgClass}`}
      />
      <span
        className={`relative z-10 inline-flex items-center gap-2 transition-colors duration-200 ${hoverTextClass}`}
      >
        {children}
      </span>
    </>
  );

  return (
    <motion.div
      ref={containerRef}
      style={prefersReducedMotion ? undefined : { x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="inline-block"
    >
      {href ? (
        <a
          href={href}
          onClick={onClick}
          data-cursor={cursorLabel}
          aria-label={ariaLabel}
          className={sharedClasses}
        >
          {innerContent}
        </a>
      ) : (
        <button
          type={type}
          onClick={onClick}
          disabled={disabled}
          data-cursor={cursorLabel}
          aria-label={ariaLabel}
          className={sharedClasses}
        >
          {innerContent}
        </button>
      )}
    </motion.div>
  );
}
