// Кэш форматтеров по зоне: localDate зовётся на каждые сутки построения слотов, а конструктор Intl дорог.
// Неизвестная зона бросает RangeError до .set() — мусор в кэш не попадает.
const dateFormatterCache = new Map<string, Intl.DateTimeFormat>();

/** YYYY-MM-DD in the given IANA timezone */
export function localDate(tz: string, base = new Date()): string {
  let fmt = dateFormatterCache.get(tz);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('sv', { timeZone: tz });
    dateFormatterCache.set(tz, fmt);
  }
  return fmt.format(base);
}

/**
 * Стенные часы `YYYY-MM-DD[THH:mm:ss]` в IANA-зоне tz → момент UTC; неизвестный tz бросает RangeError.
 * Суффикс `Z` при разборе обязателен: без него в смещение подмешивается зона процесса. */
export function zonedWallClockToUtc(localIso: string, tz: string): Date {
  const naive = new Date(
    (localIso.includes('T') ? localIso : `${localIso}T00:00:00`) + 'Z',
  );
  const fmt = zoneFormatter(tz); // бросает RangeError на неизвестной зоне
  // Считаем стенные часы за UTC и вычитаем смещение зоны в этот момент.
  // Второй проход — на случай перехода на летнее время, когда смещение в
  // угаданный момент отличается от смещения в настоящий.
  const once = new Date(naive.getTime() - zoneOffsetMs(fmt, naive));
  return new Date(naive.getTime() - zoneOffsetMs(fmt, once));
}

/** UTC Date corresponding to midnight of localDateStr in timezone tz */
export function localMidnightUTC(localDateStr: string, tz: string): Date {
  return zonedWallClockToUtc(localDateStr, tz);
}

/** Смещение зоны в момент `at`, мс (восточнее UTC — положительное). */
function zoneOffsetMs(fmt: Intl.DateTimeFormat, at: Date): number {
  const wall = new Date(fmt.format(at).replace(' ', 'T') + 'Z');
  return wall.getTime() - at.getTime();
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

/** Кэширующий форматтер зоны. Бросает RangeError, если зона неизвестна. */
function zoneFormatter(tz: string): Intl.DateTimeFormat {
  const cached = formatterCache.get(tz);
  if (cached) return cached;
  const fmt = new Intl.DateTimeFormat('sv', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  formatterCache.set(tz, fmt);
  return fmt;
}

/** Момент `at` на стенных часах зоны tz: календарная дата и минута суток. */
export function wallClockIn(
  tz: string,
  at: Date,
): { date: string; minuteOfDay: number } {
  const [date, time] = zoneFormatter(tz).format(at).split(' ');
  const [h, m] = time.split(':').map(Number);
  return { date, minuteOfDay: (h % 24) * 60 + m };
}
