import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { FOOTER_EASTER_EGG, STUDIO_INFO } from '../data/studioData';

interface TrailDot {
  x: number;
  y: number;
  life: number;
  radius: number;
}

export function StudioFooter() {
  const [phraseLit, setPhraseLit] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const trailRef = useRef<TrailDot[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      const dots = trailRef.current;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = dots.length - 1; i >= 0; i--) {
        const dot = dots[i];
        dot.life -= 0.025;
        if (dot.life <= 0) {
          dots.splice(i, 1);
          continue;
        }
        const grad = ctx.createRadialGradient(dot.x, dot.y, 0, dot.x, dot.y, dot.radius);
        grad.addColorStop(0, `rgba(223, 154, 87, ${dot.life * 0.34})`);
        grad.addColorStop(1, 'rgba(223, 154, 87, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (dots.length > 0) {
        rafRef.current = requestAnimationFrame(render);
      } else {
        rafRef.current = null;
      }
    };

    const handleMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      trailRef.current.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        life: 1,
        radius: 42,
      });
      if (trailRef.current.length > 24) {
        trailRef.current.shift();
      }
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(render);
      }
    };

    canvas.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', handleMove);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <footer className="bg-[var(--bg-primary)] py-12 transition-colors duration-500 sm:py-16">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Rostov-on-Don Address, Hours & Contacts */}
          <div className="lg:col-span-7">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              {STUDIO_INFO.fullName} · {STUDIO_INFO.hoursFull}
            </p>
            <p className="mt-3 font-editorial text-2xl font-light text-[var(--text-primary)] sm:text-3xl">
              {STUDIO_INFO.address}
            </p>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              {STUDIO_INFO.bookingNote}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--text-secondary)]">
              <a
                href={STUDIO_INFO.adminPhoneHref}
                className="tabular-figures font-medium text-[var(--text-primary)] transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
              >
                {STUDIO_INFO.adminPhoneDisplay}
              </a>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <a
                href={STUDIO_INFO.altPhoneHref}
                className="tabular-figures transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
              >
                {STUDIO_INFO.altPhoneDisplay}
              </a>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <a
                href={STUDIO_INFO.emailHref}
                className="transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
              >
                {STUDIO_INFO.email}
              </a>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <a
                href={STUDIO_INFO.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
              >
                На карте
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Quiet Hidden Light-Mark Easter Egg */}
          <div className="lg:col-span-5">
            <div
              onPointerEnter={() => setPhraseLit(true)}
              onClick={() => setPhraseLit((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPhraseLit((prev) => !prev);
                }
              }}
              role="button"
              tabIndex={0}
              aria-expanded={phraseLit}
              data-cursor="Свет"
              className="relative overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-secondary)]/55 p-5 text-left transition-colors duration-300 hover:border-[var(--accent-amber)]/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)]"
            >
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="absolute inset-0 h-full w-full"
              />
              <div className="pointer-events-none relative z-10 flex items-start gap-3.5">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className={`mt-0.5 shrink-0 transition-transform duration-500 ${
                    phraseLit
                      ? 'rotate-45 text-[var(--accent-amber)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <path
                    d="M12 2V22M2 12H22M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5"
                    stroke="currentColor"
                    strokeWidth="1.1"
                  />
                </svg>
                <div>
                  <p className="text-[11px] tracking-[0.06em] text-[var(--text-muted)]">
                    {FOOTER_EASTER_EGG.prompt}
                  </p>
                  <p
                    className={`mt-2 font-editorial text-lg italic leading-snug transition-opacity duration-500 ${
                      phraseLit
                        ? 'opacity-100 text-[var(--text-primary)]'
                        : 'opacity-25 text-[var(--text-muted)]'
                    }`}
                  >
                    {FOOTER_EASTER_EGG.phrase}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[var(--border-hairline)] pt-5 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>
            © 2026 {STUDIO_INFO.fullName} · {STUDIO_INFO.city}
          </p>
          <a href="#top" className="transition-colors hover:text-[var(--text-primary)]">
            Наверх ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
