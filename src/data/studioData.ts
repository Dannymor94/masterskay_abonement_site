export type CoreInstructorId = string;

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface MediaAsset {
  src: string;
  alt: string;
  width: number;
  height: number;
  objectPosition?: string;
}

export interface InstructorLink {
  label: string;
  href: string;
  kind: 'phone' | 'email' | 'telegram' | 'external';
}

export interface CoreInstructor {
  id: CoreInstructorId;
  aliases: string[];
  firstName: string;
  name: string;
  dativeName: string;
  initials: string;
  specialtyLine: string;
  experience: string;
  credentials: string;
  quote: string;
  quoteSource?: string;
  bio: string;
  approach?: string;
  passSlotsSummary: string;
  extraNote?: string;
  links: InstructorLink[];
  mediaKey: keyof typeof MEDIA_ASSETS;
}

export interface ScheduleSlot {
  id: string;
  dayKey: DayKey;
  dayShort: string;
  dayName: string;
  timeRange: string;
  title: string;
  instructorName: string;
  instructorId?: CoreInstructorId;
  pass: boolean;
}

export interface PassOption {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  classesCount: number;
  priceLabel: string;
  perClassLabel: string;
  highlighted?: boolean;
  ctaLabel: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface DemandSurveyOption {
  id: string;
  label: string;
}

export interface DemandSurveyQuestion {
  id: 'practices' | 'goals' | 'conditions';
  stepNumber: string;
  title: string;
  hint: string;
  customPlaceholder: string;
  options: DemandSurveyOption[];
}

export function formatRub(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')}\u00A0₽`;
}

/** Single source of truth for all studio pass & class prices */
export const PRICING = {
  trialClasses: 2,
  trialPrice: 1000,
  trialValidDays: 14,
  singleClass: 900,
  pack4: { classes: 4, price: 2700 },
  pack8: { classes: 8, price: 4800 },
  pack12: { classes: 12, price: 6000 },
} as const;

export const MEDIA_ASSETS = {
  alexanderIsaev: {
    src: '/assets/instructors/alexander-isaev.webp',
    alt: 'Александр Исаев — преподаватель хатха-йоги, медитации и психолог центра практик Мастерская',
    width: 960,
    height: 887,
    objectPosition: '22% 18%',
  },
  vladimirDogadaylo: {
    src: '/assets/instructors/vladimir-dogadaylo.webp',
    alt: 'Владимир Догадайло — преподаватель хатха-йоги, йога-нидры и медитации центра практик Мастерская',
    width: 960,
    height: 876,
    objectPosition: '54% 14%',
  },
  elenaMedvedeva: {
    src: '/assets/instructors/elena-medvedeva.webp',
    alt: 'Елена Медведева — преподаватель кундалини-йоги, хатха-йоги и йога-нидры центра практик Мастерская',
    width: 960,
    height: 894,
    objectPosition: '48% 10%',
  },
} as const satisfies Record<string, MediaAsset>;

export const STUDIO_INFO = {
  fullName: 'Центр практик «Мастерская»',
  wordmark: 'МАСТЕРСКАЯ',
  city: 'Ростов-на-Дону',
  hoursShort: '07:00–22:00',
  hoursFull: 'Ежедневно 07:00–22:00',
  address: 'г. Ростов-на-Дону, ул. Фурмановская, 79/41',
  adminPhoneDisplay: '8 (938) 100-57-57',
  adminPhoneHref: 'tel:+79381005757',
  altPhoneDisplay: '8 918 534 03 11',
  altPhoneHref: 'tel:+79185340311',
  email: 'aisaev20@mail.ru',
  emailHref: 'mailto:aisaev20@mail.ru',
  bookingNote: 'Запись и подбор практики — через администратора в Telegram',
  mapUrl:
    'https://yandex.ru/maps/?text=%D0%A0%D0%BE%D1%81%D1%82%D0%BE%D0%B2-%D0%BD%D0%B0-%D0%94%D0%BE%D0%BD%D1%83%2C%20%D1%83%D0%BB.%20%D0%A4%D1%83%D1%80%D0%BC%D0%B0%D0%BD%D0%BE%D0%B2%D1%81%D0%BA%D0%B0%D1%8F%2C%2079%2F41',
  schedulePeriod: 'Постоянное расписание',
  telegramSalesUrl: 'https://t.me/masterskayayogi',
  telegramSalesHandle: '@masterskayayogi',
  telegramChannelUrl: 'https://t.me/yoga_rostov_mst',
  telegramChannelHandle: '@yoga_rostov_mst',
  telegramSupportUrl: 'https://t.me/danavrata_deva',
  telegramSupportHandle: '@danavrata_deva',
} as const;

export const PAGE_INTRO = {
  eyebrow: 'МАСТЕРА · РАСПИСАНИЕ · ЕДИНЫЙ АБОНЕМЕНТ',
  headlinePrefix: 'Мастера,',
  headlineItalic: 'одно',
  headlineSuffix: 'пространство практики',
  lead: `Единый абонемент открывает групповые занятия мастеров «Мастерской» — хатха-йогу, медитацию, нидру и кундалини-йогу в одном камерном зале. Начать удобно с ${PRICING.trialClasses} пробных занятий за ${formatRub(PRICING.trialPrice)}.`,
};

export const CORE_INSTRUCTORS: CoreInstructor[] = [
  {
    id: 'alexander-isaev',
    aliases: ['isaev', 'alexander'],
    firstName: 'Александр',
    name: 'Александр Исаев',
    dativeName: 'Александру',
    initials: 'АИ',
    specialtyLine: 'Хатха-йога · Медитация · Йога-нидра под поющие чаши',
    experience: 'Преподаёт йогу более 20 лет · ведущий семинаров и йога-туров с 2008 г.',
    credentials:
      'Преподаватель Федерации Йоги России · специалист по аюрведе, йогатерапии и психосоматике PSY 2.0 · психолог-консультант, гештальт-терапевт · автор метода «Древо жизни» и книги «Ты не поломан».',
    quote:
      '«В основе моей практики — передача живого, интуитивного знания, которое возвращает телу здоровье, чувствам — спокойствие, а уму — ясность.»',
    bio: '«Мой путь начался с ясного ощущения, что привычная гонка за внешними целями приводит к внутренней пустоте. В поисках были спорт, альпинизм, восточная философия, психология, ретриты и время в ашраме. Постепенно стало понятно: искать нужно не вовне, а внутри — в живом восприятии момента «здесь и сейчас». На занятиях хатха-йога раскрывается целиком: тело, дыхание и медитация.»',
    passSlotsSummary:
      'Пн, Ср, Пт 07:00–09:00 и 20:00–22:00 (Хатха-йога + Медитация) · Вс 09:30–11:00 (Хатха-йога + Нидра) · Вс 11:00–13:00 (Медитация).',
    extraNote:
      'Пт 18:30–20:00 «Чай с психологом», индивидуальные консультации «Древо жизни», холотропное дыхание, авторские йога-туры.',
    links: [
      { label: 'Telegram @isaev_psy', href: 'https://t.me/isaev_psy', kind: 'telegram' },
      { label: STUDIO_INFO.altPhoneDisplay, href: STUDIO_INFO.altPhoneHref, kind: 'phone' },
      { label: STUDIO_INFO.email, href: STUDIO_INFO.emailHref, kind: 'email' },
    ],
    mediaKey: 'alexanderIsaev',
  },
  {
    id: 'vladimir-dogadaylo',
    aliases: ['dogadaylo', 'vladimir'],
    firstName: 'Владимир',
    name: 'Владимир Догадайло',
    dativeName: 'Владимиру',
    initials: 'ВД',
    specialtyLine: 'Хатха-йога · Йога-нидра · Медитация',
    experience: '7 лет преподавания · личная практика с 2017 г.',
    credentials:
      'Сертифицированный инструктор хатха-йоги клуба OUM.RU · ранее преподавал в клубе «Йога Даром» (Донецк).',
    quote:
      '«Когда человек понимает суть метода, освоение даётся легче и спокойнее. Отпадают лишние вопросы, и остаётся чистая практика, дающая плоды в обычной жизни.»',
    bio: '«В йогу я пришёл в 2017 году, когда увидел, что погоня за внешними целями приносит лишь истощение и внутренний разлад. Начал заниматься самостоятельно, а приведя в порядок тело, чувства и мысли — стал делиться этим опытом. Классы строятся вокруг ясного баланса физической нагрузки, вытяжения, концентрации и расслабления — подходят и для старта, и для регулярной практики.»',
    approach:
      'Сильное и живое тело · ясность внимания · эмоциональное равновесие · тихая дисциплина без давления.',
    passSlotsSummary: 'Вт, Чт, Сб 18:30–20:00 (Хатха-йога для начинающих).',
    links: [
      { label: 'Telegram @svobodaveli', href: 'https://t.me/svobodaveli', kind: 'telegram' },
      {
        label: 'Профиль на OUM.RU',
        href: 'https://www.oum.ru/regions/teachers/vladimir-dogadaylo/',
        kind: 'external',
      },
    ],
    mediaKey: 'vladimirDogadaylo',
  },
  {
    id: 'elena-medvedeva',
    aliases: ['medvedeva', 'elena'],
    firstName: 'Елена',
    name: 'Елена Медведева',
    dativeName: 'Елене',
    initials: 'ЕМ',
    specialtyLine: 'Кундалини-йога · Хатха-йога · Йога-нидра',
    experience: 'Личная практика с 2018 г. · преподаёт с 2021 г.',
    credentials:
      'Преподаватель кундалини-йоги, хатха-йоги и йога-нидры · энерготерапевт (Универсальная энерготерапия Целительными Лучами) · гипнолог, регрессолог.',
    quote: '«Через любое препятствие можно пройти»',
    quoteSource: 'сутра Кундалини-йоги',
    bio: '«Путь преподавателя для меня невозможен без движения, путешествий и постоянного обучения. Самое ценное в практике — видеть живые перемены в людях: когда тело расправляется, волны ума стихают и появляется способность осознавать внутренние процессы, спокойно управлять эмоциями и опираться на собственную силу.»',
    approach:
      'Работа с нервной и эндокринной системами через крии (комплексы для тела и сознания), пранаямы (дыхание и энергия), медитации и мантры (снятие стресса, раскрытие сердечного центра и ясность).',
    passSlotsSummary: 'Чт 20:00–21:00 и Вс 11:00–12:30 (Кундалини-йога).',
    extraNote:
      'Индивидуальные сессии энерготерапии (Целительные Лучи), гипнотерапии и регрессии.',
    links: [
      {
        label: 'Группа в Telegram',
        href: 'https://t.me/kundalini_rnd',
        kind: 'telegram',
      },
    ],
    mediaKey: 'elenaMedvedeva',
  },
];

export const SCHEDULE_DAYS: Array<{ key: 'all' | DayKey; label: string }> = [
  { key: 'all', label: 'Все дни' },
  { key: 'mon', label: 'Пн' },
  { key: 'tue', label: 'Вт' },
  { key: 'wed', label: 'Ср' },
  { key: 'thu', label: 'Чт' },
  { key: 'fri', label: 'Пт' },
  { key: 'sat', label: 'Сб' },
  { key: 'sun', label: 'Вс' },
];

export const WEEKLY_SCHEDULE: ScheduleSlot[] = [
  // Понедельник
  {
    id: 'mon-0700-isaev',
    dayKey: 'mon',
    dayShort: 'Пн',
    dayName: 'Понедельник',
    timeRange: '07:00–09:00',
    title: 'Хатха-йога + Медитация',
    instructorName: 'Александр Исаев',
    instructorId: 'alexander-isaev',
    pass: true,
  },
  {
    id: 'mon-0900-gorshkova',
    dayKey: 'mon',
    dayShort: 'Пн',
    dayName: 'Понедельник',
    timeRange: '09:00–10:00',
    title: 'Нейрободифлекс',
    instructorName: 'Ксения Горшкова',
    pass: false,
  },
  {
    id: 'mon-1800-radetsky',
    dayKey: 'mon',
    dayShort: 'Пн',
    dayName: 'Понедельник',
    timeRange: '18:00–19:30',
    title: 'Хатха-йога',
    instructorName: 'Владимир Радецкий',
    pass: false,
  },
  {
    id: 'mon-1830-zvyagintseva',
    dayKey: 'mon',
    dayShort: 'Пн',
    dayName: 'Понедельник',
    timeRange: '18:30–19:30',
    title: 'Мягкий фитнес для женщин 45+',
    instructorName: 'Ольга Звягинцева',
    pass: false,
  },
  {
    id: 'mon-1930-gorshkova',
    dayKey: 'mon',
    dayShort: 'Пн',
    dayName: 'Понедельник',
    timeRange: '19:30–20:30',
    title: 'Нейрободифлекс',
    instructorName: 'Ксения Горшкова',
    pass: false,
  },
  {
    id: 'mon-2000-isaev',
    dayKey: 'mon',
    dayShort: 'Пн',
    dayName: 'Понедельник',
    timeRange: '20:00–22:00',
    title: 'Хатха-йога + Медитация',
    instructorName: 'Александр Исаев',
    instructorId: 'alexander-isaev',
    pass: true,
  },

  // Вторник
  {
    id: 'tue-1100-babadzhanova',
    dayKey: 'tue',
    dayShort: 'Вт',
    dayName: 'Вторник',
    timeRange: '11:00–12:30',
    title: 'Йога для беременных',
    instructorName: 'Марина Бабаджанова',
    pass: false,
  },
  {
    id: 'tue-1830-dogadaylo',
    dayKey: 'tue',
    dayShort: 'Вт',
    dayName: 'Вторник',
    timeRange: '18:30–20:00',
    title: 'Хатха-йога для начинающих',
    instructorName: 'Владимир Догадайло',
    instructorId: 'vladimir-dogadaylo',
    pass: true,
  },
  {
    id: 'tue-1900-volovik',
    dayKey: 'tue',
    dayShort: 'Вт',
    dayName: 'Вторник',
    timeRange: '19:00–20:30',
    title: 'Телесно-танцевальная практика',
    instructorName: 'Людмила Воловик',
    pass: false,
  },
  {
    id: 'tue-2000-kulish',
    dayKey: 'tue',
    dayShort: 'Вт',
    dayName: 'Вторник',
    timeRange: '20:00–21:30',
    title: 'Йога Айенгара',
    instructorName: 'Анна Кулиш',
    pass: false,
  },

  // Среда
  {
    id: 'wed-0700-isaev',
    dayKey: 'wed',
    dayShort: 'Ср',
    dayName: 'Среда',
    timeRange: '07:00–09:00',
    title: 'Хатха-йога + Медитация',
    instructorName: 'Александр Исаев',
    instructorId: 'alexander-isaev',
    pass: true,
  },
  {
    id: 'wed-0900-gorshkova',
    dayKey: 'wed',
    dayShort: 'Ср',
    dayName: 'Среда',
    timeRange: '09:00–10:00',
    title: 'Нейрободифлекс',
    instructorName: 'Ксения Горшкова',
    pass: false,
  },
  {
    id: 'wed-0930-kulish',
    dayKey: 'wed',
    dayShort: 'Ср',
    dayName: 'Среда',
    timeRange: '09:30–11:00',
    title: 'Йога Айенгара',
    instructorName: 'Анна Кулиш',
    pass: false,
  },
  {
    id: 'wed-1800-radetsky',
    dayKey: 'wed',
    dayShort: 'Ср',
    dayName: 'Среда',
    timeRange: '18:00–19:30',
    title: 'Хатха-йога',
    instructorName: 'Владимир Радецкий',
    pass: false,
  },
  {
    id: 'wed-1830-zvyagintseva',
    dayKey: 'wed',
    dayShort: 'Ср',
    dayName: 'Среда',
    timeRange: '18:30–19:30',
    title: 'Мягкий фитнес для женщин 45+',
    instructorName: 'Ольга Звягинцева',
    pass: false,
  },
  {
    id: 'wed-1930-gorshkova',
    dayKey: 'wed',
    dayShort: 'Ср',
    dayName: 'Среда',
    timeRange: '19:30–20:30',
    title: 'Нейрободифлекс',
    instructorName: 'Ксения Горшкова',
    pass: false,
  },
  {
    id: 'wed-2000-isaev',
    dayKey: 'wed',
    dayShort: 'Ср',
    dayName: 'Среда',
    timeRange: '20:00–22:00',
    title: 'Хатха-йога + Медитация',
    instructorName: 'Александр Исаев',
    instructorId: 'alexander-isaev',
    pass: true,
  },

  // Четверг
  {
    id: 'thu-0930-bruk',
    dayKey: 'thu',
    dayShort: 'Чт',
    dayName: 'Четверг',
    timeRange: '09:30–11:00',
    title: 'Женская йога',
    instructorName: 'Светлана Брук',
    pass: false,
  },
  {
    id: 'thu-1100-babadzhanova',
    dayKey: 'thu',
    dayShort: 'Чт',
    dayName: 'Четверг',
    timeRange: '11:00–12:30',
    title: 'Йога для беременных',
    instructorName: 'Марина Бабаджанова',
    pass: false,
  },
  {
    id: 'thu-1830-dogadaylo',
    dayKey: 'thu',
    dayShort: 'Чт',
    dayName: 'Четверг',
    timeRange: '18:30–20:00',
    title: 'Хатха-йога для начинающих',
    instructorName: 'Владимир Догадайло',
    instructorId: 'vladimir-dogadaylo',
    pass: true,
  },
  {
    id: 'thu-2000-medvedeva',
    dayKey: 'thu',
    dayShort: 'Чт',
    dayName: 'Четверг',
    timeRange: '20:00–21:00',
    title: 'Кундалини-йога',
    instructorName: 'Елена Медведева',
    instructorId: 'elena-medvedeva',
    pass: true,
  },
  {
    id: 'thu-2000-kulish',
    dayKey: 'thu',
    dayShort: 'Чт',
    dayName: 'Четверг',
    timeRange: '20:00–21:30',
    title: 'Йога Айенгара',
    instructorName: 'Анна Кулиш',
    pass: false,
  },

  // Пятница
  {
    id: 'fri-0700-isaev',
    dayKey: 'fri',
    dayShort: 'Пт',
    dayName: 'Пятница',
    timeRange: '07:00–09:00',
    title: 'Хатха-йога + Медитация',
    instructorName: 'Александр Исаев',
    instructorId: 'alexander-isaev',
    pass: true,
  },
  {
    id: 'fri-0900-gorshkova',
    dayKey: 'fri',
    dayShort: 'Пт',
    dayName: 'Пятница',
    timeRange: '09:00–10:00',
    title: 'Нейрободифлекс',
    instructorName: 'Ксения Горшкова',
    pass: false,
  },
  {
    id: 'fri-0930-kulish',
    dayKey: 'fri',
    dayShort: 'Пт',
    dayName: 'Пятница',
    timeRange: '09:30–11:00',
    title: 'Йога Айенгара',
    instructorName: 'Анна Кулиш',
    pass: false,
  },
  {
    id: 'fri-1800-radetsky',
    dayKey: 'fri',
    dayShort: 'Пт',
    dayName: 'Пятница',
    timeRange: '18:00–19:30',
    title: 'Хатха-йога',
    instructorName: 'Владимир Радецкий',
    pass: false,
  },
  {
    id: 'fri-1830-isaev-tea',
    dayKey: 'fri',
    dayShort: 'Пт',
    dayName: 'Пятница',
    timeRange: '18:30–20:00',
    title: 'Чай с психологом',
    instructorName: 'Александр Исаев',
    instructorId: 'alexander-isaev',
    pass: false,
  },
  {
    id: 'fri-1930-gorshkova',
    dayKey: 'fri',
    dayShort: 'Пт',
    dayName: 'Пятница',
    timeRange: '19:30–20:30',
    title: 'Нейрободифлекс',
    instructorName: 'Ксения Горшкова',
    pass: false,
  },
  {
    id: 'fri-2000-isaev',
    dayKey: 'fri',
    dayShort: 'Пт',
    dayName: 'Пятница',
    timeRange: '20:00–22:00',
    title: 'Хатха-йога + Медитация',
    instructorName: 'Александр Исаев',
    instructorId: 'alexander-isaev',
    pass: true,
  },

  // Суббота
  {
    id: 'sat-1000-nepritvorennaya',
    dayKey: 'sat',
    dayShort: 'Сб',
    dayName: 'Суббота',
    timeRange: '10:00–11:00',
    title: 'Телесно-голосовые практики',
    instructorName: 'Юлия Непритворенная',
    pass: false,
  },
  {
    id: 'sat-1200-trehsvoyakova',
    dayKey: 'sat',
    dayShort: 'Сб',
    dayName: 'Суббота',
    timeRange: '12:00–14:00',
    title: 'ОШО Чакровое дыхание · медитация',
    instructorName: 'Анна Трехсвоякова',
    pass: false,
  },
  {
    id: 'sat-1600-korchin',
    dayKey: 'sat',
    dayShort: 'Сб',
    dayName: 'Суббота',
    timeRange: '16:00–18:00',
    title: 'Практика «Возврат осколков Души»',
    instructorName: 'Юрий Корчин',
    pass: false,
  },
  {
    id: 'sat-1830-dogadaylo',
    dayKey: 'sat',
    dayShort: 'Сб',
    dayName: 'Суббота',
    timeRange: '18:30–20:00',
    title: 'Хатха-йога для начинающих',
    instructorName: 'Владимир Догадайло',
    instructorId: 'vladimir-dogadaylo',
    pass: true,
  },
  {
    id: 'sat-1900-chernenko',
    dayKey: 'sat',
    dayShort: 'Сб',
    dayName: 'Суббота',
    timeRange: '19:00–23:00',
    title: 'Новогодняя Тантра-встреча',
    instructorName: 'Людмила Черненко',
    pass: false,
  },

  // Воскресенье
  {
    id: 'sun-0830-marinov',
    dayKey: 'sun',
    dayShort: 'Вс',
    dayName: 'Воскресенье',
    timeRange: '08:30–09:30',
    title: 'Цигун',
    instructorName: 'Михаил Маринов',
    pass: false,
  },
  {
    id: 'sun-0900-gorshkova',
    dayKey: 'sun',
    dayShort: 'Вс',
    dayName: 'Воскресенье',
    timeRange: '09:00–10:00',
    title: 'Нейрободифлекс',
    instructorName: 'Ксения Горшкова',
    pass: false,
  },
  {
    id: 'sun-0930-isaev',
    dayKey: 'sun',
    dayShort: 'Вс',
    dayName: 'Воскресенье',
    timeRange: '09:30–11:00',
    title: 'Хатха-йога + Нидра',
    instructorName: 'Александр Исаев',
    instructorId: 'alexander-isaev',
    pass: true,
  },
  {
    id: 'sun-1100-isaev',
    dayKey: 'sun',
    dayShort: 'Вс',
    dayName: 'Воскресенье',
    timeRange: '11:00–13:00',
    title: 'Медитация',
    instructorName: 'Александр Исаев',
    instructorId: 'alexander-isaev',
    pass: true,
  },
  {
    id: 'sun-1100-medvedeva',
    dayKey: 'sun',
    dayShort: 'Вс',
    dayName: 'Воскресенье',
    timeRange: '11:00–12:30',
    title: 'Кундалини-йога',
    instructorName: 'Елена Медведева',
    instructorId: 'elena-medvedeva',
    pass: true,
  },
  {
    id: 'sun-1900-serebryakov',
    dayKey: 'sun',
    dayShort: 'Вс',
    dayName: 'Воскресенье',
    timeRange: '19:00–20:00',
    title: 'Йога',
    instructorName: 'Сергей Серебряков',
    pass: false,
  },
];

export const PASS_OPTIONS: PassOption[] = [
  {
    id: 'trial-2',
    title: `${PRICING.trialClasses} пробных занятия`,
    subtitle: `Для новых гостей · действует ${PRICING.trialValidDays} дней с покупки`,
    price: PRICING.trialPrice,
    classesCount: PRICING.trialClasses,
    priceLabel: formatRub(PRICING.trialPrice),
    perClassLabel: `${formatRub(Math.round(PRICING.trialPrice / PRICING.trialClasses))} / занятие`,
    highlighted: true,
    ctaLabel: `Попробовать ${PRICING.trialClasses} занятия за ${formatRub(PRICING.trialPrice)}`,
  },
  {
    id: 'single-1',
    title: 'Разовое занятие',
    subtitle: 'Любая групповая практика по единому абонементу',
    price: PRICING.singleClass,
    classesCount: 1,
    priceLabel: formatRub(PRICING.singleClass),
    perClassLabel: `${formatRub(PRICING.singleClass)} / занятие`,
    ctaLabel: 'Записаться в Telegram',
  },
  {
    id: 'pack-4',
    title: `${PRICING.pack4.classes} занятия в месяц`,
    subtitle: 'Спокойный ритм — раз в неделю у любого мастера абонемента',
    price: PRICING.pack4.price,
    classesCount: PRICING.pack4.classes,
    priceLabel: formatRub(PRICING.pack4.price),
    perClassLabel: `${formatRub(Math.round(PRICING.pack4.price / PRICING.pack4.classes))} / занятие`,
    ctaLabel: 'Оформить в Telegram',
  },
  {
    id: 'pack-8',
    title: `${PRICING.pack8.classes} занятий в месяц`,
    subtitle: 'Регулярная практика дважды в неделю · хатха, нидра, кундалини',
    price: PRICING.pack8.price,
    classesCount: PRICING.pack8.classes,
    priceLabel: formatRub(PRICING.pack8.price),
    perClassLabel: `${formatRub(Math.round(PRICING.pack8.price / PRICING.pack8.classes))} / занятие`,
    ctaLabel: 'Оформить в Telegram',
  },
  {
    id: 'pack-12',
    title: `${PRICING.pack12.classes} занятий в месяц`,
    subtitle: 'Глубокое погружение трижды в неделю по лучшей стоимости',
    price: PRICING.pack12.price,
    classesCount: PRICING.pack12.classes,
    priceLabel: formatRub(PRICING.pack12.price),
    perClassLabel: `${formatRub(Math.round(PRICING.pack12.price / PRICING.pack12.classes))} / занятие`,
    ctaLabel: 'Оформить в Telegram',
  },
];

export const PASS_TERMS: Array<{ index: string; title: string; text: string }> = [
  {
    index: '01',
    title: 'Активация и срок',
    text: 'Абонемент активируется в течение 30 дней с момента покупки и действует 30 дней с первого посещения.',
  },
  {
    index: '02',
    title: 'Заморозка',
    text: 'Можно заморозить на 7 или 14 дней — достаточно заранее написать администратору до окончания срока действия, иначе неиспользованные занятия сгорают.',
  },
  {
    index: '03',
    title: 'Граница абонемента',
    text: 'В единый абонемент входят все классы с терракотовой меткой. Практики без метки оплачиваются и бронируются отдельно через преподавателя.',
  },
  {
    index: '04',
    title: 'Предварительная запись',
    text: `Зал камерный, поэтому записываем заранее через Telegram ${STUDIO_INFO.telegramSalesHandle} или по телефону администратора ${STUDIO_INFO.adminPhoneDisplay}.`,
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'first-class',
    question: 'На какую йогу прийти первый раз и как выбрать преподавателя?',
    answer: `Для мягкого и понятного старта подойдёт «Хатха-йога для начинающих» у Владимира Догадайло или утренние/вечерние классы «Хатха-йога + Медитация» у Александра Исаева — оба преподавателя подробно объясняют отстройку и дают варианты для разного уровня. Если хочется сделать акцент на дыхании, снятии эмоционального напряжения и работе с энергией — попробуйте «Кундалини-йогу» у Елены Медведевой. Пробный абонемент на ${PRICING.trialClasses} занятия за ${formatRub(PRICING.trialPrice)} как раз позволяет познакомиться с разными мастерами.`,
  },
  {
    id: 'what-to-bring',
    question: 'Что взять с собой на занятие?',
    answer:
      'Удобную свободную одежду, не сковывающую дыхание и движения, и тёплые носки для шавасаны или йога-нидры — занимаемся мы обычно босиком. Коврики, пледы, подушки для медитации и питьевая вода уже есть в зале; при желании можно приходить со своим ковриком.',
  },
  {
    id: 'before-practice',
    question: 'Рекомендации перед практикой',
    answer:
      'Приходите за 10–15 минут до начала, чтобы спокойно переодеться и переключиться из городского ритма. Старайтесь не есть плотно за 2–3 часа до занятия (лёгкий перекус или травяной чай допустимы за час). Если есть особенности здоровья или травмы, просто скажите об этом преподавателю до начала класса — он подберёт безопасные замены.',
  },
  {
    id: 'contraindications',
    question: 'Какие есть противопоказания и когда лучше перенести занятие?',
    answer:
      'Занятие стоит перенести при повышенной температуре, острой фазе простуды или вирусной инфекции, обострении хронических воспалений, резких болях в спине или суставах, а также в первые недели после операций и свежих травм. При гипертонии, грыжах позвоночника или беременности обязательно предупредите мастера заранее — часть практик требует бережной адаптации или специализированного класса.',
  },
];

export const DEMAND_SURVEY_QUESTIONS: DemandSurveyQuestion[] = [
  {
    id: 'practices',
    stepNumber: '01',
    title: 'Какие конкретные практики вас интересуют?',
    hint: 'Можно выбрать несколько вариантов и добавить свой',
    customPlaceholder: 'Например: пранаяма, гвоздестояние, звуковая ванна',
    options: [
      { id: 'hatha-beginner', label: 'Хатха-йога для начинающих' },
      { id: 'hatha-meditation', label: 'Хатха-йога + медитация' },
      { id: 'yoga-nidra', label: 'Йога-нидра и глубокое расслабление' },
      { id: 'kundalini', label: 'Кундалини-йога и дыхание' },
      { id: 'meditation', label: 'Медитация и практики внимания' },
      { id: 'back-mobility', label: 'Мягкая йога для спины и суставов' },
      { id: 'singing-bowls', label: 'Практики под поющие чаши / антистресс' },
      { id: 'individual', label: 'Индивидуальные занятия и консультации' },
    ],
  },
  {
    id: 'goals',
    stepNumber: '02',
    title: 'Что вы хотите получить от занятий?',
    hint: 'Отметьте главные задачи, с которыми приходите в зал',
    customPlaceholder: 'Например: восстановиться после перегруза, улучшить осанку...',
    options: [
      { id: 'stress-sleep', label: 'Снять стресс, тревожность и выровнять сон' },
      { id: 'back-strength', label: 'Укрепить спину, гибкость и силу тела' },
      { id: 'breath-calm', label: 'Освоить дыхание и научиться замедляться' },
      { id: 'gentle-start', label: 'Мягко войти в йогу с нуля без травм' },
      { id: 'energy-balance', label: 'Восстановить энергию и внутреннюю опору' },
      { id: 'regular-rhythm', label: 'Выстроить устойчивый регулярный ритм' },
      { id: 'deep-practice', label: 'Углубить личную практику и медитацию' },
    ],
  },
  {
    id: 'conditions',
    stepNumber: '03',
    title: 'Какие условия посещения для вас важны?',
    hint: 'Поможет нам развивать расписание и форматы абонементов',
    customPlaceholder: 'Например: парковка рядом, дневная мини-группа, абонемент на 6 занятий...',
    options: [
      { id: 'early-morning', label: 'Раннее утро (07:00–09:00)' },
      { id: 'daytime', label: 'Дневные слоты (10:00–16:00)' },
      { id: 'evening', label: 'Вечер после работы (18:30–22:00)' },
      { id: 'weekend', label: 'Выходные дни (Сб–Вс)' },
      { id: 'small-group', label: 'Камерная группа и внимание мастера' },
      { id: 'unified-pass', label: 'Единый абонемент на разных мастеров' },
      { id: 'trial-entry', label: `Пробный вход (${PRICING.trialClasses} занятия за ${formatRub(PRICING.trialPrice)})` },
      { id: 'pass-freeze', label: 'Возможность заморозки абонемента' },
    ],
  },
];

export const FOOTER_EASTER_EGG = {
  prompt: 'Наведите на знак света или нажмите, чтобы проявить строку зала',
  phrase: '«Тишина и внимание — точка, из которой практика переходит в обычную жизнь.»',
};
