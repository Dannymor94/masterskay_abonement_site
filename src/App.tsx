import { useEffect, useState } from 'react';
import {
  motion,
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
  type BookingSubmissionRecord,
  type ScheduleFilterState,
} from './utils/studioLogic';
import { BookingDrawer, type BookingTarget } from './components/BookingDrawer';
import { CustomCursor } from './components/CustomCursor';
import { InstructorsShowcase } from './components/InstructorsShowcase';
import { PageIntro } from './components/PageIntro';
import { PassesSection } from './components/PassesSection';
import { ScheduleSection } from './components/ScheduleSection';
import { StudioFooter } from './components/StudioFooter';
import { TopBar } from './components/TopBar';

const THEME_STORAGE_KEY = 'masterskaya_rostov_theme_v1';
const BOOKINGS_STORAGE_KEY = 'masterskaya_rostov_bookings_v1';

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
  const [activeInstructorIndex, setActiveInstructorIndex] = useState<number>(0);

  const [scheduleFilters, setScheduleFilters] = useState<ScheduleFilterState>(
    DEFAULT_SCHEDULE_FILTERS
  );

  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);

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

  // Track active module for crisp top navigation highlight
  useEffect(() => {
    const ids: Array<'instructors' | 'schedule' | 'passes'> = [
      'instructors',
      'schedule',
      'passes',
    ];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(
            visible[0].target.id as 'instructors' | 'schedule' | 'passes'
          );
        }
      },
      { rootMargin: '-24% 0px -55% 0px', threshold: [0.1, 0.35] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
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
        setActiveInstructorIndex((prev) =>
          getNextInstructorIndex(prev, 'next', CORE_INSTRUCTORS.length)
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveInstructorIndex((prev) =>
          getNextInstructorIndex(prev, 'prev', CORE_INSTRUCTORS.length)
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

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

  const handleShowInstructorSchedule = (instructorId: CoreInstructorId) => {
    setScheduleFilters({
      ...DEFAULT_SCHEDULE_FILTERS,
      instructorId,
    });
    const scheduleEl = document.getElementById('schedule');
    if (scheduleEl) {
      scheduleEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  const handleSaveBooking = (record: BookingSubmissionRecord) => {
    try {
      const existingRaw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
      const existing = existingRaw
        ? (JSON.parse(existingRaw) as BookingSubmissionRecord[])
        : [];
      localStorage.setItem(
        BOOKINGS_STORAGE_KEY,
        JSON.stringify([record, ...(Array.isArray(existing) ? existing : [])])
      );
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative flex min-h-screen flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors duration-500"
    >
      {/* Subtle Tactile Paper / Plaster Grain Overlay */}
      <div aria-hidden="true" className="paper-grain-overlay" />

      {/* GPU-Composited Warm Ambient Spotlight Following Pointer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <motion.div
          className="h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-90 will-change-transform"
          style={{
            x: prefersReducedMotion ? 420 : smoothX,
            y: prefersReducedMotion ? 240 : smoothY,
            background: 'radial-gradient(circle, var(--light-pool) 0%, transparent 68%)',
          }}
        />
      </div>

      {/* Desktop Contextual Tactile Cursor */}
      <CustomCursor />

      {/* Minimal Top Bar */}
      <TopBar
        isEvening={isEvening}
        onToggleLightMode={() => setIsEvening((prev) => !prev)}
        activeSection={activeSection}
      />

      {/* 3 Tightly Connected Modules: Преподаватели · Расписание · Абонементы */}
      <main className="relative z-10 flex-1">
        <PageIntro onOpenTrialPass={handleOpenTrialPass} />

        <InstructorsShowcase
          activeIndex={activeInstructorIndex}
          onSelectIndex={setActiveInstructorIndex}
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
      </main>

      {/* Minimal Architectural Footer */}
      <div className="relative z-10">
        <StudioFooter />
      </div>

      {/* Unified Slide-Over Booking Drawer */}
      <BookingDrawer
        isOpen={drawerOpen}
        target={bookingTarget}
        onClose={() => setDrawerOpen(false)}
        onSubmitBooking={handleSaveBooking}
      />
    </div>
  );
}
