import { Injectable } from '@nestjs/common';
import { Interval } from './caldav-busy';
import { calDavHealth } from './caldav-health';
import { CalDavService } from './caldav.service';
import { GoogleIcsService } from './google-ics.service';
import {
  CalendarUnavailableException,
  staleSourcesText,
} from './calendar-unavailable';

/** Единая занятость: iCloud (CalDAV) + Google (iCal). getBusyTimes — fail-open (админка);
 * getVerifiedBusyTimes — слоты и запись при CALENDAR_BLOCK_SLOTS: непрочитанный источник = 503. */
@Injectable()
export class CalendarBusyService {
  constructor(
    private readonly calDav: CalDavService,
    private readonly google: GoogleIcsService,
  ) {}

  get calDavEnabled(): boolean {
    return this.calDav.enabled;
  }

  /** Названия календарей iCloud в скане (диагностика админки). */
  debugCalendars(): Promise<string[]> {
    return this.calDav.debugCalendars();
  }

  /** Подключён хотя бы один источник занятости. */
  get enabled(): boolean {
    return this.calDav.enabled || this.google.enabled;
  }

  async getBusyTimes(from: Date, to: Date): Promise<Interval[]> {
    const parts = await Promise.all([
      this.calDav.getBusyTimes(from, to).catch(() => [] as Interval[]),
      this.google.getBusyTimes(from, to).catch(() => [] as Interval[]),
    ]);
    return parts.flat();
  }

  /** Занятость только при свежем удачном чтении каждого подключённого источника. */
  async getVerifiedBusyTimes(from: Date, to: Date): Promise<Interval[]> {
    const busy = await Promise.all([
      this.calDav.getBusyTimes(from, to),
      this.google.getBusyTimes(from, to),
    ]).catch(() => {
      throw new CalendarUnavailableException();
    });
    if (this.readErrorText() !== null) throw new CalendarUnavailableException();
    return busy.flat();
  }

  /** Источники без свежего удачного чтения строкой (админка); null — всё читается.
   * Звать ПОСЛЕ getBusyTimes: чтение обновляет состояния источников. */
  readErrorText(now: number = Date.now()): string | null {
    return staleSourcesText(
      this.calDav.enabled,
      calDavHealth.snapshot(),
      this.google,
      now,
    );
  }
}
