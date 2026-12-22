import { STUDIO_INFO } from '../data/studioData';
import { LightModeToggle } from './LightModeToggle';

interface TopBarProps {
  isEvening: boolean;
  onToggleLightMode: () => void;
  activeSection: 'instructors' | 'schedule' | 'passes';
}

const NAV_ITEMS: Array<{
  id: 'instructors' | 'schedule' | 'passes';
  href: string;
  label: string;
}> = [
  { id: 'instructors', href: '#instructors', label: 'Преподаватели' },
  { id: 'schedule', href: '#schedule', label: 'Расписание' },
  { id: 'passes', href: '#passes', label: 'Абонементы' },
];

export function TopBar({ isEvening, onToggleLightMode, activeSection }: TopBarProps) {
  return (
    <header
      id="top"
      className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-primary)] transition-colors duration-500"
    >
      <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-3 px-4 sm:h-[74px] sm:px-8 lg:px-12">
        {/* Wordmark + subtle city/hours meta */}
        <div className="flex min-w-0 items-baseline gap-3 sm:gap-4">
          <a
            href="#top"
            className="font-editorial text-xl font-normal tracking-[0.14em] text-[var(--text-primary)] whitespace-nowrap transition-opacity hover:opacity-80 sm:text-[26px]"
          >
            {STUDIO_INFO.wordmark}
          </a>
          <span
            aria-hidden="true"
            className="hidden h-3.5 w-px bg-[var(--border-hairline-strong)] lg:inline-block"
          />
          <span className="hidden text-xs tracking-[0.04em] text-[var(--text-muted)] whitespace-nowrap lg:inline">
            {STUDIO_INFO.city} · {STUDIO_INFO.hoursShort}
          </span>
        </div>

        {/* Desktop 3-module anchor navigation */}
        <nav aria-label="Разделы центра практик" className="hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className={`relative py-2 text-xs uppercase tracking-[0.12em] whitespace-nowrap transition-colors ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0.5 left-0 h-px bg-[var(--accent-terracotta)] dark:bg-[var(--accent-amber)]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Day / Evening light toggle */}
        <LightModeToggle isEvening={isEvening} onToggle={onToggleLightMode} />
      </div>

      {/* Compact Mobile Anchor Bar (keeps total sticky height <= 94px on 390x844) */}
      <nav
        aria-label="Навигация по разделам"
        className="flex h-9 items-center justify-between border-t border-[var(--border-hairline)] px-4 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              className={`relative flex h-full items-center text-[11px] uppercase tracking-[0.1em] whitespace-nowrap transition-colors ${
                isActive
                  ? 'font-medium text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 left-0 h-px bg-[var(--accent-terracotta)] dark:bg-[var(--accent-amber)]"
                />
              )}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
