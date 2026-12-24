import { useEffect, useState } from 'react';
import { ArrowUpRight, Send } from 'lucide-react';
import { formatRub, PRICING } from '../data/studioData';

interface MobileStickyCtaProps {
  onOpenTrialPass: () => void;
  drawerOpen: boolean;
}

export function MobileStickyCta({ onOpenTrialPass, drawerOpen }: MobileStickyCtaProps) {
  const [pastHero, setPastHero] = useState(false);
  const [overProtectedSection, setOverProtectedSection] = useState(false);

  useEffect(() => {
    const checkScroll = () => {
      setPastHero(window.scrollY > 260);
    };

    checkScroll();
    window.addEventListener('scroll', checkScroll, { passive: true });
    return () => window.removeEventListener('scroll', checkScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const protectedIds = ['survey', 'studio-footer'];
    const visibilityMap = new Map<string, boolean>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibilityMap.set(entry.target.id, entry.isIntersecting);
        }
        setOverProtectedSection(
          Array.from(visibilityMap.values()).some((visible) => visible)
        );
      },
      {
        rootMargin: '0px 0px 40px 0px',
        threshold: 0.02,
      }
    );

    for (const id of protectedIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const isVisible = pastHero && !overProtectedSection && !drawerOpen;

  return (
    <div
      data-testid="mobile-sticky-cta-bar"
      data-visible={isVisible ? 'true' : 'false'}
      aria-hidden={!isVisible}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-hairline-strong)] bg-[var(--bg-primary)]/95 px-4 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] backdrop-blur-md transition-all duration-300 md:hidden ${
        isVisible
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-full opacity-0'
      }`}
    >
      <div className="mx-auto flex max-w-md items-center justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.11em] text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]">
            Пробный старт
          </p>
          <p className="tabular-figures text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
            500&nbsp;₽ / занятие
          </p>
        </div>

        <button
          type="button"
          tabIndex={isVisible ? 0 : -1}
          onClick={onOpenTrialPass}
          data-testid="mobile-sticky-trial-cta"
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--accent-terracotta)] px-4 py-2 text-xs font-medium whitespace-nowrap text-[#FFFFFF] shadow-[0_8px_22px_-8px_rgba(200,90,50,0.65)] transition-colors hover:bg-[#b24d28] dark:bg-[var(--accent-amber)] dark:text-[#14100d]"
        >
          <Send size={12} aria-hidden="true" />
          <span>
            {PRICING.trialClasses} занятия за {formatRub(PRICING.trialPrice)}
          </span>
          <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
