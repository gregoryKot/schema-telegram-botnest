import { CalendarBusyService } from '../booking/calendar-busy.service';

/** Настоящий CalendarBusyService поверх подменённых источников; Google по умолчанию выключен. */
export function calendarOver(
  calDav: unknown,
  google: Record<string, unknown> = {},
): CalendarBusyService {
  const g = {
    enabled: false,
    lastError: null,
    getBusyTimes: async () => [],
    ...google,
  };
  return new CalendarBusyService(calDav as never, g as never);
}
