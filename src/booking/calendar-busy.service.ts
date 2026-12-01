import { Injectable } from '@nestjs/common';
import { Interval } from './caldav-busy';
import { calDavHealth } from './caldav-health';
import { CalDavService } from './caldav.service';
import { GoogleIcsService } from './google-ics.service';

export interface CalendarSourceError {
  source: 'icloud' | 'google';
  detail: string;
}

/**
 * Единая занятость для записи: iCloud (CalDAV) + Google (iCal-лента).
 * Контракт getBusyTimes тот же, что был у CalDavService; каждый источник
 * fail-open со своим кэшем, упавший не мешает другому. Флаг
 * CALENDAR_BLOCK_SLOTS проверяют потребители — он один на оба источника.
 */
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

  /** Упавшие источники; читать ПОСЛЕ getBusyTimes — он обновляет состояния. */
  readErrors(): CalendarSourceError[] {
    const out: CalendarSourceError[] = [];
    const snap = calDavHealth.snapshot();
    if (this.calDav.enabled && snap.open)
      out.push({ source: 'icloud', detail: snap.lastFailDetail ?? 'сбой' });
    if (this.google.enabled && this.google.lastError)
      out.push({ source: 'google', detail: this.google.lastError });
    return out;
  }

  /** Одна строка для админки с названием источника; null — всё читается. */
  readErrorText(): string | null {
    const errs = this.readErrors();
    if (!errs.length) return null;
    return errs
      .map((e) => `${e.source === 'icloud' ? 'iCloud' : 'Google'}: ${e.detail}`)
      .join('; ');
  }
}
