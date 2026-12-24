import { STUDIO_INFO } from '../data/studioData';
import { LightModeToggle } from './LightModeToggle';

export type NavSectionId = 'instructors' | 'schedule' | 'passes' | 'survey';

interface TopBarProps {
  isEvening: boolean;
  onToggleLightMode: () => void;
  activeSection: NavSectionId | null;
  onSelectSection?: (section: NavSectionId) => void;
  onTriggerLightWave?: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSectionId;
  href: string;
  label: string;
  compactLabel: string;
}> = [
  { id: 'instructors', href: '#instructors', label: 'Преподаватели', compactLabel: 'Мастера' },
  { id: 'schedule', href: '#schedule', label: 'Расписание', compactLabel: 'Расписание' },
  { id: 'passes', href: '#passes', label: 'Абонементы', compactLabel: 'Абонементы' },
  { id: 'survey', href: '#survey', label: 'Опрос', compactLabel: 'Опрос' },
];

export function TopBar({
  isEvening,
  onToggleLightMode,
  activeSection,
  onSelectSection,
  onTriggerLightWave,
}: TopBarProps) {
  return (
    <header
      id="top"
      className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-primary)]/95 backdrop-blur-md transition-colors duration-500"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-[var(--accent-terracotta)] focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-[#FFFFFF]"
      >
        Перейти к основному содержанию
      </a>
      <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-2 px-4 sm:h-[72px] sm:gap-4 sm:px-6 lg:px-12">
        {/* Wordmark + subtle city/hours meta (double-click sends a soft light wave) */}
        <div className="flex min-w-0 items-baseline gap-3 sm:gap-4">
          <a
            href="#top"
            onDoubleClick={() => onTriggerLightWave?.()}
            title="Наверх (двойной клик — волна света)"
            className="font-editorial text-xl font-normal tracking-[0.12em] text-[var(--text-primary)] whitespace-nowrap transition-opacity hover:opacity-80 sm:text-[25px] sm:tracking-[0.14em]"
          >
            {STUDIO_INFO.wordmark}
          </a>
          <span
            aria-hidden="true"
            className="hidden h-3.5 w-px bg-[var(--border-hairline-strong)] xl:inline-block"
          />
          <span className="hidden text-xs tracking-[0.04em] text-[var(--text-muted)] whitespace-nowrap xl:inline">
            {STUDIO_INFO.city} · {STUDIO_INFO.hoursShort}
          </span>
        </div>

        {/* Desktop 4-module anchor navigation */}
        <nav
          aria-label="Разделы центра практик"
          className="hidden items-center gap-5 md:flex lg:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => onSelectSection?.(item.id)}
                aria-current={isActive ? 'location' : undefined}
                data-nav-id={item.id}
                data-active={isActive ? 'true' : 'false'}
                className={`relative py-2 text-xs uppercase tracking-[0.1em] whitespace-nowrap transition-colors lg:tracking-[0.12em] ${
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

      {/* Compact Mobile Anchor Bar — fits 320px–767px cleanly with zero clipping or overflow */}
      <nav
        aria-label="Навигация по разделам"
        className="flex h-10 w-full items-center justify-between gap-1.5 border-t border-[var(--border-hairline)] px-3 sm:px-6 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              onClick={() => onSelectSection?.(item.id)}
              aria-current={isActive ? 'location' : undefined}
              data-nav-id={item.id}
              data-active={isActive ? 'true' : 'false'}
              className={`relative flex h-full min-w-0 shrink items-center text-[10px] uppercase tracking-[0.04em] whitespace-nowrap transition-colors min-[390px]:text-[11px] min-[390px]:tracking-[0.06em] ${
                isActive
                  ? 'font-medium text-[var(--accent-terracotta)] dark:text-[var(--accent-amber)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <span className="min-[420px]:hidden">{item.compactLabel}</span>
              <span className="hidden min-[420px]:inline">{item.label}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-[var(--accent-terracotta)] dark:bg-[var(--accent-amber)]"
                />
              )}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
