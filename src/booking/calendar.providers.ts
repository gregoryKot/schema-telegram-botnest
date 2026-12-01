import { CalDavService } from './caldav.service';
import { GoogleIcsService } from './google-ics.service';
import { CalendarBusyService } from './calendar-busy.service';

/** Источники занятости личных календарей и их слияние (как MEETING_PROVIDERS). */
export const CALENDAR_PROVIDERS = [
  CalDavService,
  GoogleIcsService,
  CalendarBusyService,
];
