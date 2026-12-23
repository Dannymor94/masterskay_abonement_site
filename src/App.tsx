import { useEffect, useState } from 'react';
import {
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import {
  CORE_INSTRUCTORS,
  PASS_OPTIONS,
  type CoreInstructor,
  type CoreInstructorId,
  type PassOption,
  type ScheduleSlot,
} from './data/studioData';
import {
  DEFAULT_SCHEDULE_FILTERS,
  getNextInstructorIndex,
  resolveInstructorIndexFromUrl,
  type ScheduleFilterState,
  type TelegramBookingTarget,
} from './utils/studioLogic';
import { AmbientLightVeil } from './components/AmbientLightVeil';
import { BookingDrawer } from './components/BookingDrawer';
import { CustomCursor } from './components/CustomCursor';
import { DemandSurveySection } from './components/DemandSurveySection';
import { InstructorsShowcase } from './components/InstructorsShowcase';
import { PageIntro } from './components/PageIntro';
import { PassesSection } from './components/PassesSection';
import { ScheduleSection } from './components/ScheduleSection';
import { StudioFooter } from './components/StudioFooter';
import { TopBar } from './components/TopBar';

const THEME_STORAGE_KEY = 'masterskaya_rostov_theme_v1';

function getInitialInstructorIndex(): number {
  if (typeof window === 'undefined') return 0;
  return resolveInstructorIndexFromUrl(
    window.location.search,
    window.location.hash,
    window.location.pathname,
    CORE_INSTRUCTORS
  );
}

export default function App() {
  const prefersReducedMotion = useReducedMotion();

  const [isEvening, setIsEvening] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'evening';
    } catch {
      return false;
    }
  });

  const [activeSection, setActiveSection] = useState<
    'instructors' | 'schedule' | 'passes'
  >('instructors');
  const [activeInstructorIndex, setActiveInstructorIndex] = useState<number>(
    getInitialInstructorIndex
  );

  const [scheduleFilters, setScheduleFilters] = useState<ScheduleFilterState>(
    DEFAULT_SCHEDULE_FILTERS
  );

  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [bookingTarget, setBookingTarget] = useState<TelegramBookingTarget | null>(null);

  // Ambient cursor spotlight via pure GPU transform MotionValues (never useState on mousemove)
  const pointerX = useMotionValue(520);
  const pointerY = useMotionValue(260);
  const smoothX = useSpring(pointerX, { stiffness: 140, damping: 26, mass: 0.5 });
  const smoothY = useSpring(pointerY, { stiffness: 140, damping: 26, mass: 0.5 });

  useEffect(() => {
    const root = document.documentElement;
    if (isEvening) {
      root.classList.add('dark');
      root.dataset.theme = 'evening';
    } else {
      root.classList.remove('dark');
      root.dataset.theme = 'daylight';
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isEvening ? 'evening' : 'daylight');
    } catch {
      // ignore storage failure
    }
  }, [isEvening]);

  // Keep personal instructor deep link (?master=<id>) in sync and survive browser back/forward
  const handleSelectInstructorIndex = (nextIndex: number) => {
    const bounded =
      nextIndex >= 0 && nextIndex < CORE_INSTRUCTORS.length ? nextIndex : 0;
    setActiveInstructorIndex(bounded);

    if (typeof window !== 'undefined') {
      const instructor = CORE_INSTRUCTORS[bounded];
      if (instructor) {
        try {
          const url = new URL(window.location.href);
          url.searchParams.set('master', instructor.id);
          window.history.replaceState(null, '', url.toString());
        } catch {
          // ignore history errors in constrained frames
        }
      }
    }
  };

  useEffect(() => {
    const syncFromLocation = () => {
      const idx = resolveInstructorIndexFromUrl(
        window.location.search,
        window.location.hash,
        window.location.pathname,
        CORE_INSTRUCTORS
      );
      setActiveInstructorIndex(idx);
    };

    window.addEventListener('popstate', syncFromLocation);
    return () => window.removeEventListener('popstate', syncFromLocation);
  }, []);

  // Track active module reliably across tariffs, survey, FAQ, and footer on all viewports
  useEffect(() => {
    const ids: Array<'instructors' | 'schedule' | 'passes'> = [
      'instructors',
      'schedule',
      'passes',
    ];

    let rafId: number | null = null;

    const updateActiveSection = () => {
      rafId = null;
      const footerEl = document.getElementById('studio-footer');
      const passesEl = document.getElementById('passes');

      const triggerLine = Math.max(
        window.innerWidth < 768 ? 140 : 120,
        Math.round(window.innerHeight * 0.42)
      );

      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      const footerInView =
        window.scrollY > 120 &&
        footerEl !== null &&
        footerEl.getBoundingClientRect().top <= window.innerHeight - 40;
      const passesInFocus =
        passesEl !== null && passesEl.getBoundingClientRect().top <= triggerLine;

      if (
        (window.scrollY > 120 && docHeight - scrollBottom <= 160) ||
        footerInView ||
        passesInFocus
      ) {
        setActiveSection('passes');
        return;
      }

      let current: 'instructors' | 'schedule' | 'passes' = 'instructors';

      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerLine) {
          current = id;
        }
      }

      setActiveSection(current);
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('hashchange', scheduleUpdate);
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('hashchange', scheduleUpdate);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Global ← / → keyboard navigation between instructors when drawer is closed
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (drawerOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowRight') {
        handleSelectInstructorIndex(
          getNextInstructorIndex(activeInstructorIndex, 'next', CORE_INSTRUCTORS.length)
        );
      } else if (e.key === 'ArrowLeft') {
        handleSelectInstructorIndex(
          getNextInstructorIndex(activeInstructorIndex, 'prev', CORE_INSTRUCTORS.length)
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, activeInstructorIndex]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse') return;
    pointerX.set(e.clientX);
    pointerY.set(e.clientY);
  };

  const handleBookInstructor = (instructor: CoreInstructor) => {
    setBookingTarget({ kind: 'instructor', instructor });
    setDrawerOpen(true);
  };

  const handleBookSlot = (slot: ScheduleSlot) => {
    setBookingTarget({ kind: 'slot', slot });
    setDrawerOpen(true);
  };

  const handleBookPass = (pass: PassOption) => {
    setBookingTarget({ kind: 'pass', pass });
    setDrawerOpen(true);
  };

  const handleOpenTrialPass = () => {
    const trial = PASS_OPTIONS.find((p) => p.highlighted) ?? PASS_OPTIONS[0];
    handleBookPass(trial);
  };

  const handleOpenConsult = () => {
    const activeInstructor =
      CORE_INSTRUCTORS[activeInstructorIndex] ?? CORE_INSTRUCTORS[0];
    setBookingTarget({ kind: 'consult', sourceInstructor: activeInstructor });
    setDrawerOpen(true);
  };

  const handleShowInstructorSchedule = (instructorId: CoreInstructorId) => {
    setScheduleFilters({
      ...DEFAULT_SCHEDULE_FILTERS,
      instructorId,
    });
    setActiveSection('schedule');
    const scheduleEl = document.getElementById('schedule');
    if (scheduleEl) {
      scheduleEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  const activeInstructorId =
    CORE_INSTRUCTORS[activeInstructorIndex]?.id ?? CORE_INSTRUCTORS[0]?.id ?? 'unknown';

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative flex min-h-screen flex-col overflow-x-clip bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors duration-500"
    >
      {/* Subtle Tactile Paper / Plaster Grain Overlay */}
      <div aria-hidden="true" className="paper-grain-overlay" />

      {/* Signature Architectural Studio Sunlight / Evening Lamp Veil */}
      <AmbientLightVeil
        isEvening={isEvening}
        smoothX={smoothX}
        smoothY={smoothY}
      />

      {/* Desktop Contextual Tactile Cursor */}
      <CustomCursor />

      {/* Minimal Top Bar */}
      <TopBar
        isEvening={isEvening}
        onToggleLightMode={() => setIsEvening((prev) => !prev)}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
      />

      {/* Connected Modules: Преподаватели · Расписание · Абонементы · Опрос спроса */}
      <main id="main-content" className="relative z-10 flex-1">
        <PageIntro
          onOpenTrialPass={handleOpenTrialPass}
          onOpenConsult={handleOpenConsult}
        />

        <InstructorsShowcase
          activeIndex={activeInstructorIndex}
          onSelectIndex={handleSelectInstructorIndex}
          isEvening={isEvening}
          onBookInstructor={handleBookInstructor}
          onShowInstructorSchedule={handleShowInstructorSchedule}
        />

        <ScheduleSection
          filters={scheduleFilters}
          onChangeFilters={setScheduleFilters}
          onSelectSlot={handleBookSlot}
        />

        <PassesSection onSelectPass={handleBookPass} />

        <DemandSurveySection activeInstructorId={activeInstructorId} />
      </main>

      {/* Minimal Architectural Footer */}
      <div className="relative z-10">
        <StudioFooter />
      </div>

      {/* Direct Telegram Sales Drawer (Zero Fake Submissions, Zero localStorage Leads) */}
      <BookingDrawer
        isOpen={drawerOpen}
        target={bookingTarget}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
