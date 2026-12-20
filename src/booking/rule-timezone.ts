import { localDate, wallClockIn, zonedWallClockToUtc } from '../utils/tz';
import { addDaysToDateString, weekdayOf } from './rule-expand';

// Перевод недельного окна AvailabilityRule в другой пояс с сохранением
// реального момента приёма: 06:00 по Москве → 05:00 по Израилю зимой.
// Смещение берётся на ближайшее вхождение окна — клиенты не видят сдвига
// в момент переключения; дальше окно живёт по часам нового пояса (его DST).

export interface RuleWindow {
  dayOfWeek: number;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
}

const DAY_MIN = 24 * 60;

function toWindow(
  dayOfWeek: number,
  startMin: number,
  endMin: number,
): RuleWindow {
  return {
    dayOfWeek,
    startHour: Math.floor(startMin / 60),
    startMinute: startMin % 60,
    endHour: Math.floor(endMin / 60),
    endMinute: endMin % 60,
  };
}

/**
 * Окно rule (стенные часы fromTz) → окно(а) в toTz. Если после перевода
 * окно пересекает полночь, оно делится на два: до 24:00 и с 00:00 следующего дня.
 */
export function convertRuleWindow(
  rule: RuleWindow,
  fromTz: string,
  toTz: string,
  now: Date = new Date(),
): RuleWindow[] {
  const startMin = rule.startHour * 60 + rule.startMinute;
  const lengthMin = rule.endHour * 60 + rule.endMinute - startMin;
  if (fromTz === toTz)
    return [toWindow(rule.dayOfWeek, startMin, startMin + lengthMin)];

  const today = localDate(fromTz, now);
  const date = addDaysToDateString(
    today,
    (rule.dayOfWeek - weekdayOf(today) + 7) % 7,
  );
  const hh = String(rule.startHour).padStart(2, '0');
  const mm = String(rule.startMinute).padStart(2, '0');
  const startUtc = zonedWallClockToUtc(`${date}T${hh}:${mm}:00`, fromTz);

  const local = wallClockIn(toTz, startUtc);
  const day = weekdayOf(local.date);
  const end = local.minuteOfDay + lengthMin;
  if (end <= DAY_MIN) return [toWindow(day, local.minuteOfDay, end)];
  return [
    toWindow(day, local.minuteOfDay, DAY_MIN),
    toWindow((day + 1) % 7, 0, end - DAY_MIN),
  ];
}
