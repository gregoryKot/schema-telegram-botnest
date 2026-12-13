// Свободные слоты записи — одна механика на оба входа (правило №3): визитка
// (BookingPicker, страницы / и /book) и запись клиента («Мой терапевт» →
// ClientBookingSheet). Источник — GET /api/booking/slots (`load` от вызывающего).
import { useEffect, useState } from 'react';
import { localDayKey } from './clientTimeZone';
import { retryOnce } from './retryOnce';
import { isCalendarUnavailable } from './calendarUnavailable';

export interface SlotLike {
  startsAt: string;
}

/** Дубли startsAt — вон: два правила расписания давали один слот дважды (инцидент 2026-09-29). */
export function uniqueSlots<T extends SlotLike>(raw: readonly T[]): T[] {
  const seen = new Set<string>();
  return raw.filter((s) => {
    if (seen.has(s.startsAt)) return false;
    seen.add(s.startsAt);
    return true;
  });
}

/** День, открытый по умолчанию: день первого слота в зоне посетителя; слотов нет — ''. */
export function firstSlotDay(
  slots: readonly SlotLike[] | null,
  tz: string,
): string {
  return slots && slots.length > 0 ? localDayKey(slots[0].startsAt, tz) : '';
}

export interface BookingSlotsState<T> {
  /** null — ещё грузится или загрузка не удалась (см. `failed`). */
  slots: T[] | null;
  failed: false | 'error' | 'calendar'; // 'calendar' — сервер не смог проверить занятость (503)
}

/** Загрузка слотов на маунт с одним повтором; `load` — стабильная функция api
 * (`api.getSlots`): новая ссылка на каждый рендер перезапускала бы запрос. */
export function useBookingSlots<T extends SlotLike>(
  load: () => Promise<T[]>,
): BookingSlotsState<T> {
  const [state, setState] = useState<BookingSlotsState<T>>({
    slots: null,
    failed: false,
  });
  useEffect(() => {
    let alive = true;
    retryOnce(load)
      .then((raw) => {
        if (alive) setState({ slots: uniqueSlots(raw), failed: false });
      })
      .catch((e: unknown) => {
        const failed = isCalendarUnavailable(e) ? 'calendar' : 'error';
        if (alive) setState({ slots: null, failed });
      });
    return () => {
      alive = false;
    };
  }, [load]);
  return state;
}
