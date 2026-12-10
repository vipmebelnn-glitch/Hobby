export type Locale = 'ru' | 'en';

export interface LocalizedText {
  ru: string;
  en: string;
}

const STORAGE_KEY = 'solar-system-lang';

const UI_STRINGS = {
  appTitle: { ru: 'Солнечная система', en: 'Solar System' },
  loadingTitle: { ru: 'Солнечная система', en: 'Solar System' },
  loadingText: { ru: 'Загрузка текстур космоса...', en: 'Loading cosmic textures...' },
  pause: { ru: 'Пауза', en: 'Pause' },
  play: { ru: 'Старт', en: 'Play' },
  pausedBadge: { ru: 'Пауза', en: 'Paused' },
  speed: { ru: 'Скорость', en: 'Speed' },
  orbits: { ru: 'Орбиты', en: 'Orbits' },
  labels: { ru: 'Подписи', en: 'Labels' },
  overview: { ru: 'Общий вид', en: 'Overview' },
  tour: { ru: 'Экскурсия', en: 'Tour' },
  tourStop: { ru: 'Стоп', en: 'Stop Tour' },
  tourTooltip: { ru: 'Авто-экскурсия (T)', en: 'Auto Tour (T)' },
  planetarium: { ru: 'Планетарий', en: 'Planetarium' },
  planetariumTitle: { ru: 'Режимы планетария', en: 'Planetarium Modes' },
  constellations: { ru: 'Созвездия', en: 'Constellations' },
  compareSizes: { ru: 'Сравнение размеров', en: 'Size Comparison' },
  compareExit: { ru: 'Обычные орбиты', en: 'Orbital View' },
  compareBanner: {
    ru: 'Линейка реальных диаметров (Солнце и планеты)',
    en: 'True Relative Diameter Lineup (Sun & Planets)',
  },
  quiz: { ru: 'Викторина', en: 'Space Quiz' },
  quizTitle: { ru: 'Найди объект!', en: 'Find the World!' },
  quizHint: { ru: 'Подсказка', en: 'Hint' },
  quizNext: { ru: 'Дальше →', en: 'Next →' },
  quizRestart: { ru: 'Сыграть ещё', en: 'Play Again' },
  quizCorrect: { ru: 'Верно! ★', en: 'Correct! ★' },
  quizWrongPrefix: { ru: 'Это', en: 'That is' },
  quizWrongSuffix: { ru: '— попробуй ещё!', en: '— try again!' },
  quizFinish: { ru: 'Викторина завершена!', en: 'Quiz Complete!' },
  voiceSpeak: { ru: 'Озвучить', en: 'Narrate' },
  voiceStop: { ru: 'Стоп', en: 'Stop' },
  voiceAutoTour: { ru: 'Голосовой гид в экскурсии', en: 'Voice Guide in Auto-Tour' },
  soundOn: { ru: 'Эмбиент вкл.', en: 'Ambient On' },
  soundOff: { ru: 'Эмбиент', en: 'Ambient' },
  soundTitle: { ru: 'Космический эмбиент', en: 'Cosmic Ambient' },
  volume: { ru: 'Громкость', en: 'Volume' },
  audioSettings: { ru: 'Настройки звука', en: 'Audio Settings' },
  audioTrackLabel: { ru: 'Трек', en: 'Track' },
  audioDefaultTrack: { ru: 'Стандартный трек (Eternity)', en: 'Default Track (Eternity)' },
  audioLicenseNote: {
    ru: 'Музыка: Stellardrone — Eternity (CC BY 3.0)',
    en: 'Music: Stellardrone — Eternity (CC BY 3.0)',
  },
  audioCustomTrack: { ru: 'Загрузить свой трек', en: 'Load Custom Track' },
  audioCustomActive: { ru: 'Свой трек', en: 'Custom Track' },
  ephemerisTitle: { ru: 'Дата симуляции (эфемериды)', en: 'Simulation Date (Ephemeris)' },
  ephemerisToday: { ru: 'Сегодня', en: 'Today' },
  ephemerisApollo: { ru: 'Аполлон-11 (1969)', en: 'Apollo 11 (1969)' },
  ephemerisAlignment: { ru: 'Парад планет (2040)', en: 'Grand Alignment (2040)' },
  solarEclipse: { ru: 'Солнечное затмение (2026)', en: 'Solar Eclipse (2026)' },
  lunarEclipse: { ru: 'Лунное затмение (2026)', en: 'Lunar Eclipse (2026)' },
  ephemerisHint: {
    ru: 'Реальные долготы планет по J2000',
    en: 'Real J2000 heliocentric longitudes',
  },
  langSwitch: { ru: 'EN', en: 'RU' },
  langTooltip: { ru: 'Switch to English', en: 'Переключить на русский' },
  qualityTooltip: { ru: 'Качество текстур (4K / 2K)', en: 'Texture quality (4K / 2K)' },
  vrEnter: { ru: 'Войти в VR (WebXR)', en: 'Enter VR (WebXR)' },
  vrExit: { ru: 'Выйти из VR', en: 'Exit VR' },
  vrUnavailableTooltip: { ru: 'Откройте в VR-шлеме по HTTPS', en: 'Open in a VR headset over HTTPS' },
  vrPopoverTitle: { ru: 'VR-режим (WebXR)', en: 'VR Mode (WebXR)' },
  vrUnavailableMessage: {
    ru: 'Откройте эту страницу в браузере VR-шлема по HTTPS, чтобы войти в 360° VR и летать между планетами.',
    en: 'Open this page in a VR headset browser over HTTPS to enter 360° VR and fly among the planets.',
  },
  vrPopoverHint: {
    ru: 'В VR-шлеме кнопка VR станет активной автоматически. Поддерживается любой WebXR-браузер.',
    en: 'The VR button activates automatically inside a VR headset. Works in any WebXR-compatible browser.',
  },
  vrCopyLink: { ru: 'Скопировать HTTPS-ссылку', en: 'Copy HTTPS Link' },
  vrLinkCopied: { ru: 'Ссылка скопирована ✓', en: 'Link copied ✓' },
  vrHelpTitle: { ru: 'Управление в VR', en: 'VR Controls' },
  vrHelpSubtitle: {
    ru: 'Наведите лазерный луч на планету или кнопку и нажмите курок',
    en: 'Point a laser ray at any planet or button and pull the trigger',
  },
  vrHelpClose: { ru: 'Понятно, закрыть', en: 'Got it, Close' },
  vrHelpBtn: { ru: '? Справка', en: '? Help' },
  vrCtrlTriggerKey: { ru: 'Курок', en: 'Trigger' },
  vrCtrlTriggerDesc: { ru: 'Выбрать планету / нажать кнопку', en: 'Select planet / press panel button' },
  vrCtrlLeftStickKey: { ru: 'Левый стик', en: 'Left Stick' },
  vrCtrlLeftStickDesc: { ru: 'Полёт вперёд, назад и в стороны', en: 'Fly forward, backward & strafe' },
  vrCtrlRightStickKey: { ru: 'Правый стик', en: 'Right Stick' },
  vrCtrlRightStickDesc: { ru: 'Поворот и полёт вверх / вниз', en: 'Turn left/right & fly up / down' },
  vrCtrlXKey: { ru: 'X (левый)', en: 'X (Left)' },
  vrCtrlXDesc: { ru: 'Вкл / выкл авто-экскурсию', en: 'Toggle Auto-Tour' },
  vrCtrlYKey: { ru: 'Y (левый)', en: 'Y (Left)' },
  vrCtrlYDesc: { ru: 'Вкл / выкл линии орбит', en: 'Toggle orbit lines' },
  vrCtrlLeftGripKey: { ru: 'Левый Grip', en: 'Left Grip' },
  vrCtrlLeftGripDesc: { ru: 'Вкл / выкл названия планет', en: 'Toggle planet labels' },
  vrCtrlAKey: { ru: 'A (правый)', en: 'A (Right)' },
  vrCtrlADesc: { ru: 'Пауза / старт симуляции', en: 'Pause / resume simulation' },
  vrCtrlBKey: { ru: 'B (правый)', en: 'B (Right)' },
  vrCtrlBDesc: { ru: 'Вернуться к общему виду', en: 'Return to overview' },
  vrCtrlRightGripKey: { ru: 'Правый Grip', en: 'Right Grip' },
  vrCtrlRightGripDesc: { ru: 'Показать / скрыть эту справку', en: 'Show / hide this help panel' },
  close: { ru: 'Закрыть', en: 'Close' },
  prevBody: { ru: 'Назад', en: 'Prev' },
  nextBody: { ru: 'Далее', en: 'Next' },
  detailsExpand: { ru: 'Подробнее', en: 'Details' },
  detailsCollapse: { ru: 'Свернуть', en: 'Collapse' },
  moreDetails: { ru: 'Подробно', en: 'More Details' },
  hideDetails: { ru: 'Скрыть подробности', en: 'Hide Details' },
  vrBriefBtn: { ru: '← Кратко', en: '← Brief' },
  detailOverviewTitle: { ru: 'Подробное описание', en: 'In-Depth Overview' },
  detailAtmosphereTitle: { ru: 'Атмосфера и поверхность', en: 'Atmosphere & Surface' },
  detailStructureTitle: { ru: 'Внутреннее строение', en: 'Internal Structure' },
  detailExplorationTitle: { ru: 'Исследования и миссии', en: 'Exploration & Missions' },
  detailFactsTitle: { ru: 'Интересные факты', en: 'Fascinating Facts' },
  detailCraftDesignTitle: { ru: 'Конструкция и орбита', en: 'Design & Orbit' },
  detailCraftInstrumentsTitle: { ru: 'Оборудование и задачи', en: 'Instruments & Role' },
  detailCraftHistoryTitle: { ru: 'История и эксплуатация', en: 'History & Operations' },
  moonsInScene: { ru: 'Спутники в сцене', en: 'Moons in Scene' },
  spacecraftInOrbit: { ru: 'Космические аппараты на орбите', en: 'Spacecraft in Orbit' },
  backToParent: { ru: 'К планете', en: 'Back to' },
  hintText: {
    ru: 'Нажмите на планету или подпись · Space — пауза · T — экскурсия',
    en: 'Click any planet or label · Space to pause · T for Tour',
  },
  hintTextMobile: {
    ru: 'Коснитесь планеты · 1 палец — обзор, 2 — зум',
    en: 'Tap a planet · 1 finger to orbit, 2 to zoom',
  },
  statType: { ru: 'Тип', en: 'Type' },
  statDiameter: { ru: 'Диаметр', en: 'Diameter' },
  statDistance: { ru: 'От Солнца', en: 'From Sun' },
  statOrbitalPeriod: { ru: 'Год (орбита)', en: 'Orbital Period' },
  statRotationPeriod: { ru: 'Сутки', en: 'Day Length' },
  statTemperature: { ru: 'Температура', en: 'Temperature' },
  statMoons: { ru: 'Спутники', en: 'Moons' },
  statSpacecraftSize: { ru: 'Размеры', en: 'Dimensions' },
  statSpacecraftAltitude: { ru: 'Высота орбиты', en: 'Orbit Altitude' },
  statSpacecraftPeriod: { ru: 'Период витка', en: 'Orbital Period' },
  statSpacecraftSpeed: { ru: 'Скорость', en: 'Orbital Speed' },
  statSpacecraftMass: { ru: 'Масса', en: 'Mass' },
  statSpacecraftLaunch: { ru: 'Запуск / статус', en: 'Launch / Status' },
  factTitle: { ru: 'Космический факт', en: 'Cosmic Fact' },
  meOnPlanetTitle: { ru: 'Я на этой планете', en: 'Me on This World' },
  meAgeLabel: { ru: 'Возраст (лет)', en: 'Age (yrs)' },
  meWeightLabel: { ru: 'Вес (кг)', en: 'Weight (kg)' },
  meYourAge: { ru: 'Возраст здесь', en: 'Age Here' },
  meYourWeight: { ru: 'Вес здесь', en: 'Weight Here' },
  meYourJump: { ru: 'Прыжок', en: 'Jump Height' },
  meYearsUnit: { ru: 'лет', en: 'yrs' },
  meKgUnit: { ru: 'кг', en: 'kg' },
  meHigherUnit: { ru: 'выше', en: 'higher' },
  orbitScaleTitle: { ru: 'Масштаб орбит', en: 'Orbit Scale' },
  orbitScaleCompact: { ru: 'Компактные', en: 'Compact' },
  orbitScaleReal: { ru: 'Реальные (1:1)', en: 'Real (1:1)' },
  credits: {
    ru: 'Текстуры: Solar System Scope (NASA, CC BY 4.0)',
    en: 'Textures: Solar System Scope (NASA, CC BY 4.0)',
  },
} as const;

export type UiStringKey = keyof typeof UI_STRINGS;

let currentLocale: Locale = readInitialLocale();
const listeners = new Set<(locale: Locale) => void>();

export function parseLocaleFromSearch(search: string): Locale | null {
  try {
    const params = new URLSearchParams(search);
    const param = params.get('lang')?.trim().toLowerCase();
    if (param === 'en' || param === 'ru') {
      return param;
    }
  } catch {
    // Ignore malformed query strings
  }
  return null;
}

function readInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'ru';
  const queryLocale = parseLocaleFromSearch(window.location.search);
  if (queryLocale) {
    try {
      window.localStorage.setItem(STORAGE_KEY, queryLocale);
    } catch {
      // Ignore storage access errors in restricted contexts
    }
    return queryLocale;
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ru' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return 'ru';
}

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(locale: Locale): void {
  if (currentLocale === locale) return;
  currentLocale = locale;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // Ignore storage access errors
    }
    document.documentElement.lang = locale;
    document.title = locale === 'en' ? 'Solar System 3D' : 'Солнечная система 3D';
  }
  for (const listener of listeners) {
    listener(locale);
  }
}

export function toggleLocale(): Locale {
  const next: Locale = currentLocale === 'ru' ? 'en' : 'ru';
  setLocale(next);
  return next;
}

export function onLocaleChange(callback: (locale: Locale) => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function t(key: UiStringKey, locale: Locale = currentLocale): string {
  return UI_STRINGS[key][locale];
}

export function pickText(text: LocalizedText, locale: Locale = currentLocale): string {
  return text[locale];
}

export function getAllUiKeys(): UiStringKey[] {
  return Object.keys(UI_STRINGS) as UiStringKey[];
}

export function getUiStringsDictionary() {
  return UI_STRINGS;
}
