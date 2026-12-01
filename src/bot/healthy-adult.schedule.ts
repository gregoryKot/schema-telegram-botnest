/**
 * Расписание публикаций канала «Здоровый Взрослый» с «дрожанием» (jitter).
 *
 * Слоты задаёт владелец (дни недели, до четырёх времён ЧЧ:ММ МСК, пауза,
 * «ровно» или «в случайную минуту часа»). Регулярность до минуты выдаёт бота,
 * поэтому в режиме не-«ровно» минута внутри часа гуляет ото дня ко дню.
 *
 * Почему минута ВЫЧИСЛЯЕТСЯ из даты, а не берётся setTimeout-задержкой: на
 * Amvera каждый деплой перезапускает процесс, и таймер на «через N минут»
 * потерялся бы вместе с постом. Детерминированная минута от даты переживает
 * рестарт — после перезапуска пересчитается та же, и если время уже прошло,
 * ближайший тик крона наверстает (catch-up).
 */

import { fnv1a } from '../utils/hash';

export interface ChannelScheduleSettings {
  paused: boolean;
  /** ISO-дни недели 1 (пн) … 7 (вс) по МСК. */
  days: number[];
  /** ЧЧ:ММ по МСК, отсортированные, 1–4 штуки. */
  times: string[];
  /** true — ровно в указанное время, false — случайная минута в [время, +55). */
  exact: boolean;
}

export const DEFAULT_SCHEDULE: ChannelScheduleSettings = {
  paused: false,
  days: [1, 2, 3, 4, 5, 6, 7],
  times: ['09:00', '18:00'],
  exact: false,
};

/** Длина окна публикации слота (потолок): позже тик слот уже не публикует. */
const WINDOW_MINUTES = 120;
/** Размах случайной минуты от начала слота. */
const JITTER_MINUTES = 55;
/** Ночью (раньше этого часа МСК) досылку не делаем: подписчики спят. */
const CATCH_UP_FROM_HOUR = 8;
const DAY_MINUTES = 24 * 60;

/** МСК = UTC+3 круглый год (Россия не переводит часы с 2014). */
const MSK_OFFSET_MIN = 3 * 60;

interface MskParts {
  hour: number;
  minute: number;
  /** YYYY-MM-DD по МСК — сид для минуты дня и ключ «этот день». */
  dateKey: string;
  /** ISO-день недели 1..7. */
  isoDay: number;
}

/** Разложить момент в часы/минуты/дату по московскому времени. */
export function mskParts(now: Date): MskParts {
  const shifted = new Date(now.getTime() + MSK_OFFSET_MIN * 60_000);
  return {
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    dateKey: shifted.toISOString().slice(0, 10),
    isoDay: shifted.getUTCDay() || 7,
  };
}

const toMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

const sortedTimes = (s: ChannelScheduleSettings): string[] =>
  [...s.times].sort((a, b) => toMinutes(a) - toMinutes(b));

/** Начало слота `time` в день `dateKey` (МСК) как момент UTC. */
function slotMoment(dateKey: string, minutes: number): Date {
  const [y, mo, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, d, 0, minutes - MSK_OFFSET_MIN));
}

/** Начало слота `time` в тот МСК-день, к которому относится `now`. */
export function slotStartAt(now: Date, time: string): Date {
  return slotMoment(mskParts(now).dateKey, toMinutes(time));
}

/** Конец окна публикации слота: следующий слот, полночь или start+2ч — что раньше. */
function windowEnd(times: string[], i: number): number {
  const start = toMinutes(times[i]);
  const next = i + 1 < times.length ? toMinutes(times[i + 1]) : DAY_MINUTES;
  return Math.min(next, start + WINDOW_MINUTES);
}

/**
 * Детерминированная псевдослучайная минута публикации после начала слота.
 * Одинаковая весь день (сид = дата+время слота), поэтому переживает рестарт;
 * разная ото дня ко дню. Не больше окна слота, чтобы пост не выпал из него.
 */
export function plannedOffset(
  dateKey: string,
  time: string,
  windowLen = JITTER_MINUTES,
): number {
  return fnv1a(`${dateKey}:${time}`) % Math.min(JITTER_MINUTES, windowLen);
}

function offsetFor(
  s: ChannelScheduleSettings,
  dateKey: string,
  times: string[],
  i: number,
): number {
  if (s.exact) return 0;
  const len = windowEnd(times, i) - toMinutes(times[i]);
  return plannedOffset(dateKey, times[i], len);
}

const dayOn = (s: ChannelScheduleSettings, isoDay: number): boolean =>
  s.days.includes(isoDay);

/**
 * Вышел ли сегодня пост в слот `time` — по времени последнего поста: он
 * попадает в окно слота того же дня. Тот же признак у `dueSlot` и досылки;
 * он же ловит ручную публикацию, чтобы не выходило два подряд.
 */
export function postedInSlot(
  now: Date,
  lastPostAt: Date | null,
  time: string,
  settings: ChannelScheduleSettings,
): boolean {
  if (!lastPostAt) return false;
  const times = sortedTimes(settings);
  const i = times.indexOf(time);
  if (i < 0) return false;
  const today = mskParts(now).dateKey;
  if (mskParts(lastPostAt).dateKey !== today) return false;
  const start = slotMoment(today, toMinutes(time)).getTime();
  const end = slotMoment(today, windowEnd(times, i)).getTime();
  return lastPostAt.getTime() >= start && lastPostAt.getTime() < end;
}

/**
 * Решает, пора ли публиковать прямо сейчас, и возвращает время слота ('09:00').
 *
 * Пора, если: не пауза, день включён, `now` в окне слота и запланированная
 * минута уже наступила, и в этот слот сегодня ещё не публиковали. Иначе null —
 * тик просто ничего не делает.
 */
export function dueSlot(
  now: Date,
  lastPostAt: Date | null,
  settings: ChannelScheduleSettings,
): string | null {
  if (settings.paused) return null;
  const parts = mskParts(now);
  if (!dayOn(settings, parts.isoDay)) return null;
  const times = sortedTimes(settings);
  const nowMin = parts.hour * 60 + parts.minute;
  for (let i = 0; i < times.length; i++) {
    const start = toMinutes(times[i]);
    if (nowMin < start || nowMin >= windowEnd(times, i)) continue;
    if (nowMin - start < offsetFor(settings, parts.dateKey, times, i))
      return null; // ещё рано
    return postedInSlot(now, lastPostAt, times[i], settings) ? null : times[i];
  }
  return null;
}

/**
 * Слот, долг которого ещё имеет смысл досылать: от начала слота до начала
 * следующего (последнего — до конца суток). Ночью не досылаем, на паузе и в
 * неотмеченный день тоже.
 */
export function catchUpSlot(
  now: Date,
  settings: ChannelScheduleSettings,
): string | null {
  if (settings.paused) return null;
  const parts = mskParts(now);
  if (parts.hour < CATCH_UP_FROM_HOUR || !dayOn(settings, parts.isoDay))
    return null;
  const times = sortedTimes(settings);
  const nowMin = parts.hour * 60 + parts.minute;
  for (let i = 0; i < times.length; i++) {
    const next = i + 1 < times.length ? toMinutes(times[i + 1]) : DAY_MINUTES;
    if (nowMin >= toMinutes(times[i]) && nowMin < next) return times[i];
  }
  return null;
}

/** Ближайшая запланированная публикация после `now` (null — пауза или нет дней). */
export function nextPostAt(
  now: Date,
  settings: ChannelScheduleSettings,
): Date | null {
  if (settings.paused || settings.days.length === 0) return null;
  const times = sortedTimes(settings);
  const base = mskParts(now).dateKey;
  for (let ahead = 0; ahead <= 7; ahead++) {
    const dayStart = new Date(slotMoment(base, 0).getTime() + ahead * 864e5);
    const { dateKey, isoDay } = mskParts(dayStart);
    if (!dayOn(settings, isoDay)) continue;
    for (let i = 0; i < times.length; i++) {
      const at = slotMoment(
        dateKey,
        toMinutes(times[i]) + offsetFor(settings, dateKey, times, i),
      );
      if (at.getTime() > now.getTime()) return at;
    }
  }
  return null;
}
