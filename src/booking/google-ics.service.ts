import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Interval } from './caldav-busy';
import { BusyCache } from './caldav-busy-cache';
import { parseIcsBusy } from './google-ics-busy';
import { readFailureImpact } from './calendar-unavailable';

export const GOOGLE_ICS_TIMEOUT_MS = 8_000;

/** Лента займёт мегабайты только у очень старого календаря; больше — аномалия. */
const MAX_FEED_BYTES = 20_000_000;

/** URL — секрет, а fetch может процитировать его часть: наружу только класс ошибки. */
export function icsErrorClass(e: unknown): string {
  const msg = e instanceof Error ? e.message : '';
  if (e instanceof Error && /timeout|abort/i.test(e.name)) return 'таймаут';
  if (/^HTTP \d{3}$/.test(msg) || msg === 'лента слишком велика') return msg;
  return 'сетевая ошибка';
}

/**
 * Занятость из основного Google-календаря владельца по «Секретному адресу в
 * формате iCal» (env GOOGLE_CALENDAR_ICS_URL — секрет: адрес сам даёт доступ).
 * Нет env — источник пуст без ошибок. Кэш 60 с (BusyCache); сбой даёт [] и
 * отметку времени — свежесть проверяет CalendarBusyService. Алерт — по смене состояния.
 */
@Injectable()
export class GoogleIcsService {
  private readonly logger = new Logger(GoogleIcsService.name);
  private readonly url: string;
  lastError: string | null = null; // текст последнего сбоя; null — чтение удалось
  lastOkAt: number | null = null;
  lastFailAt: number | null = null;
  private readonly busyCache = new BusyCache((f, t) => this.read(f, t));

  constructor(config: ConfigService) {
    this.url = (config.get<string>('GOOGLE_CALENDAR_ICS_URL') ?? '').trim();
  }

  get enabled(): boolean {
    return Boolean(this.url);
  }

  async getBusyTimes(from: Date, to: Date): Promise<Interval[]> {
    if (!this.enabled) return [];
    return this.busyCache.get(from, to);
  }

  private async read(from: Date, to: Date): Promise<Interval[]> {
    try {
      const res = await fetch(this.url, {
        signal: AbortSignal.timeout(GOOGLE_ICS_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (text.length > MAX_FEED_BYTES) throw new Error('лента слишком велика');
      const { intervals, skipped } = parseIcsBusy(text, from, to);
      if (skipped)
        this.logger.warn(`Google iCal: пропущено событий ${skipped}`);
      this.note(null);
      return intervals;
    } catch (e) {
      this.note(icsErrorClass(e));
      return [];
    }
  }

  /** Лог по смене состояния, не на каждое чтение (как caldav-health.ts). */
  private note(err: string | null): void {
    const was = this.lastError;
    this.lastError = err;
    if (err) this.lastFailAt = Date.now();
    else this.lastOkAt = Date.now();
    if (err && !was)
      this.logger.error(
        `Google-календарь не читается (${err}). ${readFailureImpact()}`,
      );
    else if (!err && was) this.logger.error('Google-календарь снова читается');
  }
}
