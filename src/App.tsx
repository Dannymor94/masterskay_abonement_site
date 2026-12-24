import { useEffect, useRef, useState } from 'react';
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
import { MobileStickyCta } from './components/MobileStickyCta';
import { PageIntro } from './components/PageIntro';
import { PassesSection } from './components/PassesSection';
import { ScheduleSection } from './components/ScheduleSection';
import { StudioFooter } from './components/StudioFooter';
import { TopBar, type NavSectionId } from './components/TopBar';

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

  // Capture original landing URL once so clicking instructors never spoofs deep-link attribution
  const landingUrlRef = useRef({
    search: typeof window !== 'undefined' ? window.location.search : '',
    hash: typeof window !== 'undefined' ? window.location.hash : '',
    pathname: typeof window !== 'undefined' ? window.location.pathname : '',
  });

  const [isEvening, setIsEvening] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'evening';
    } catch {
      return false;
    }
  });

  const [lightWaveKey, setLightWaveKey] = useState<number>(0);

  const [activeSection, setActiveSection] = useState<NavSectionId | null>('instructors');
  const [activeInstructorIndex, setActiveInstructorIndex] = useState<number>(
    getInitialInstructorIndex
  );
  // Tracks ONLY explicit visitor instructor switches (null on direct load so default master is never falsely attributed)
  const [userSelectedMasterId, setUserSelectedMasterId] = useState<string | null>(null);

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

  const handleToggleLightMode = () => {
    setIsEvening((prev) => !prev);
    setLightWaveKey((prev) => prev + 1);
  };

  // Explicit visitor selection of an instructor (updates personal deep link & marks explicit selection)
  const handleSelectInstructorIndex = (nextIndex: number) => {
    if (CORE_INSTRUCTORS.length === 0) return;
    const bounded =
      nextIndex >= 0 && nextIndex < CORE_INSTRUCTORS.length ? nextIndex : 0;
    setActiveInstructorIndex(bounded);

    const instructor = CORE_INSTRUCTORS[bounded];
    if (instructor) {
      setUserSelectedMasterId(instructor.id);
      if (typeof window !== 'undefined') {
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

  // Accurate scroll-spy across Instructors, Schedule, Passes, Survey, and Footer:
  // «Абонементы» NEVER erroneously lights up when viewing the Demand Survey or Footer.
  useEffect(() => {
    const sectionIds: NavSectionId[] = ['instructors', 'schedule', 'passes', 'survey'];
    let rafId: number | null = null;

    const updateActiveSection = () => {
      rafId = null;

      const triggerLine = Math.max(
        window.innerWidth < 768 ? 140 : 120,
        Math.round(window.innerHeight * 0.36)
      );

      const footerEl = document.getElementById('studio-footer');
      const surveyEl = document.getElementById('survey');

      if (footerEl) {
        const footerRect = footerEl.getBoundingClientRect();
        const surveyBottom = surveyEl ? surveyEl.getBoundingClientRect().bottom : 0;
        const footerDominates =
          footerRect.top <= triggerLine ||
          (surveyEl !== null && surveyBottom <= Math.min(triggerLine, 160));
        if (window.scrollY > 120 && footerDominates) {
          setActiveSection(null);
          return;
        }
      }

      if (surveyEl) {
        const surveyRect = surveyEl.getBoundingClientRect();
        const scrollBottom = window.scrollY + window.innerHeight;
        const docHeight = document.documentElement.scrollHeight;
        const nearBottomWithSurveyVisible =
          window.scrollY > 120 &&
          docHeight - scrollBottom <= 140 &&
          surveyRect.top < window.innerHeight * 0.72 &&
          surveyRect.bottom > 120;

        if (surveyRect.top <= triggerLine || nearBottomWithSurveyVisible) {
          setActiveSection('survey');
          return;
        }
      }

      let current: NavSectionId = 'instructors';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= triggerLine) {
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
      if (drawerOpen || CORE_INSTRUCTORS.length <= 1) return;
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
      userSelectedMasterId !== null
        ? CORE_INSTRUCTORS.find((i) => i.id === userSelectedMasterId)
        : undefined;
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
        lightWaveKey={lightWaveKey}
      />

      {/* Desktop Contextual Tactile Cursor */}
      <CustomCursor />

      {/* Minimal Top Bar */}
      <TopBar
        isEvening={isEvening}
        onToggleLightMode={handleToggleLightMode}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onTriggerLightWave={() => setLightWaveKey((prev) => prev + 1)}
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
          onBookSlot={handleBookSlot}
          onShowInstructorSchedule={handleShowInstructorSchedule}
          onOpenConsult={handleOpenConsult}
        />

        <ScheduleSection
          filters={scheduleFilters}
          onChangeFilters={setScheduleFilters}
          onSelectSlot={handleBookSlot}
        />

        <PassesSection onSelectPass={handleBookPass} />

        <DemandSurveySection
          selectedMasterId={userSelectedMasterId}
          landingSearch={landingUrlRef.current.search}
          landingHash={landingUrlRef.current.hash}
          landingPathname={landingUrlRef.current.pathname}
        />
      </main>

      {/* Minimal Architectural Footer */}
      <div className="relative z-10">
        <StudioFooter />
      </div>

      {/* Compact Mobile Sticky CTA (auto-hides in Hero, Survey, Footer, and when Drawer is open) */}
      <MobileStickyCta
        onOpenTrialPass={handleOpenTrialPass}
        drawerOpen={drawerOpen}
      />

      {/* Direct Telegram Sales Drawer (Zero Fake Submissions, Zero localStorage Leads) */}
      <BookingDrawer
        isOpen={drawerOpen}
        target={bookingTarget}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
