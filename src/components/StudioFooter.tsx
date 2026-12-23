import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Send } from 'lucide-react';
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
    <footer
      id="studio-footer"
      className="overflow-x-clip bg-[var(--bg-primary)] py-10 transition-colors duration-500 sm:py-14"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Rostov-on-Don Address, Hours & Official Contacts */}
          <div className="min-w-0 lg:col-span-7">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              {STUDIO_INFO.fullName} · {STUDIO_INFO.hoursFull}
            </p>
            <p className="mt-2.5 font-editorial text-2xl font-light text-[var(--text-primary)] sm:text-3xl">
              {STUDIO_INFO.address}
            </p>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              {STUDIO_INFO.bookingNote}
            </p>

            {/* Primary Telegram Channels */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={STUDIO_INFO.telegramSalesUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-telegram-sales"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-4 py-2 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#b24d28]"
              >
                <Send size={13} aria-hidden="true" />
                <span>Запись в Telegram {STUDIO_INFO.telegramSalesHandle}</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>

              <a
                href={STUDIO_INFO.telegramChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-telegram-channel"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--border-hairline-strong)] px-4 py-2 text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--accent-terracotta)] hover:text-[var(--accent-terracotta)] dark:hover:border-[var(--accent-amber)] dark:hover:text-[var(--accent-amber)]"
              >
                <span>Канал {STUDIO_INFO.telegramChannelHandle}</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </div>

            <div className="mt-5 flex flex-col gap-3 text-sm text-[var(--text-secondary)]">
              <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                <a
                  href={STUDIO_INFO.adminPhoneHref}
                  className="inline-flex items-baseline gap-2 transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
                >
                  <span className="text-xs text-[var(--text-muted)]">Администратор:</span>
                  <span className="tabular-figures font-medium text-[var(--text-primary)]">
                    {STUDIO_INFO.adminPhoneDisplay}
                  </span>
                </a>
                <a
                  href={STUDIO_INFO.altPhoneHref}
                  className="inline-flex items-baseline gap-2 transition-colors hover:text-[var(--accent-terracotta)] dark:hover:text-[var(--accent-amber)]"
                >
                  <span className="text-xs text-[var(--text-muted)]">Александр Исаев:</span>
                  <span className="tabular-figures text-[var(--text-secondary)]">
                    {STUDIO_INFO.altPhoneDisplay}
                  </span>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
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
          </div>

          {/* Quiet Hidden Light-Mark Easter Egg (Native Semantic Button) */}
          <div className="w-full min-w-0 lg:col-span-5">
            <button
              type="button"
              onPointerEnter={() => setPhraseLit(true)}
              onClick={() => setPhraseLit((prev) => !prev)}
              aria-expanded={phraseLit}
              data-cursor="Свет"
              data-testid="footer-light-mark"
              className="relative box-border block w-full max-w-full overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-secondary)]/55 p-4 text-left transition-colors duration-300 hover:border-[var(--accent-amber)]/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)] sm:p-5"
            >
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="absolute inset-0 block h-full w-full"
              />
              <div className="pointer-events-none relative z-10 flex min-w-0 items-start gap-3">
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
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] leading-snug tracking-[0.04em] text-[var(--text-muted)] sm:tracking-[0.06em]">
                    {FOOTER_EASTER_EGG.prompt}
                  </p>
                  <p
                    className={`mt-2 font-editorial text-[17px] italic leading-snug transition-opacity duration-500 sm:text-lg ${
                      phraseLit
                        ? 'opacity-100 text-[var(--text-primary)]'
                        : 'opacity-25 text-[var(--text-muted)]'
                    }`}
                  >
                    {FOOTER_EASTER_EGG.phrase}
                  </p>
                </div>
              </div>
            </button>
          </div>
        </div>

        <div className="mt-9 flex flex-col items-start justify-between gap-3 border-t border-[var(--border-hairline)] pt-5 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <p>
              © 2026 {STUDIO_INFO.fullName} · {STUDIO_INFO.city}
            </p>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <a
              href={STUDIO_INFO.telegramSupportUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="footer-telegram-support"
              className="inline-flex items-center gap-1 transition-colors hover:text-[var(--text-primary)]"
            >
              <span>Предложения по сайту и техподдержка ({STUDIO_INFO.telegramSupportHandle})</span>
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          </div>
          <a href="#top" className="shrink-0 transition-colors hover:text-[var(--text-primary)]">
            Наверх ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
