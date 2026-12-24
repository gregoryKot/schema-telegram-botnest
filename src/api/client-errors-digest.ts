import { Logger } from '@nestjs/common';
import { notifyAdminWithFallback } from '../utils/admin-alert';
import type { ClientErrorCause } from '../utils/client-error-side';
import {
  formatClientErrorDigest,
  type ClientErrorReport,
  type DigestGroup,
} from './client-errors-digest.format';

// Сводка отчётов фронтенда владельцу — одним DM не чаще раза в час на инстанс
// (аудит 2026-11, S13: DM на каждый отчёт выжигал бюджет алертов). Будит только
// «наша сторона» (client-error-side.ts), и по каждому её отчёту — раздел,
// причина, текст, место в стеке, страница, площадка и время; одинаковые
// отчёты склеены в строку «×N». «Не наша» (сеть, таймаут, 4xx, старая вкладка)
// личку не открывает: одной строкой в сводке, если она и так идёт, и в /stats.
// Текст и его объём — client-errors-digest.format.ts. Окно открывает первый отчёт;
// таймер unref — при остановке недосланное окно теряется (отчёты уже в логах).

export const DIGEST_PERIOD_MS = 3_600_000;
/** Сколько разных групп держать в памяти за окно; дальше — только счёт. */
const MAX_GROUPS = 50;
const SUBJECT = '🧯 Сбой на нашей стороне — SchemeHappens';

export class ClientErrorDigest {
  private readonly logger = new Logger(ClientErrorDigest.name);
  private oursTotal = 0;
  private readonly groups = new Map<string, DigestGroup>();
  private readonly theirs = new Map<ClientErrorCause, number>();
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly send: (
      text: string,
      subject: string,
    ) => Promise<void> = notifyAdminWithFallback,
  ) {}

  /** Учесть отчёт; первый в окне заводит таймер сводки. */
  note(report: ClientErrorReport): void {
    if (report.side.ours) this.noteOurs(report);
    else {
      const c = report.side.cause;
      this.theirs.set(c, (this.theirs.get(c) ?? 0) + 1);
    }
    if (this.timer) return;
    this.timer = setTimeout(() => this.flush(), DIGEST_PERIOD_MS);
    this.timer.unref?.();
  }

  private noteOurs(r: ClientErrorReport): void {
    this.oursTotal += 1;
    const key = `${r.section}|${r.side.cause}|${r.side.status ?? ''}|${r.entry.rawSection ?? ''}|${r.entry.message}`;
    const group = this.groups.get(key);
    if (group) group.count += 1;
    else if (this.groups.size < MAX_GROUPS)
      this.groups.set(key, { ...r, count: 1 });
  }

  private flush(): void {
    this.timer = null;
    const text = formatClientErrorDigest(
      [...this.groups.values()],
      this.oursTotal,
      this.theirs,
    );
    this.oursTotal = 0;
    this.groups.clear();
    this.theirs.clear();
    if (!text) return;
    // Telegram, при отказе — письмо. Не доставилось — warn в лог (не error:
    // error ушёл бы в AlertLogger тем же каналом, что сейчас не работает).
    void this.send(text, SUBJECT).catch((e: unknown) =>
      this.logger.warn(`сводка ошибок фронтенда не доставлена: ${String(e)}`),
    );
  }
}
