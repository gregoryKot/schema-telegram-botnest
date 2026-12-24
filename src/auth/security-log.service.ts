import { Injectable, Logger, Optional } from '@nestjs/common';
import { notifyAdminWithFallback } from '../utils/admin-alert';
import { AlertBudget } from '../utils/alert-throttle';
import { redactSecurityLogData } from './security-log-redact';
import { securityAlertText } from './security-log-alert';

// Аудит безопасности: DM админу + лог (лог не троттлится). Бюджет DM — здесь, в канале, а не у вызывающих:
// шквал = замьюченный чат. Бюджет на имя события (не один слот): редкие важные события доходят все.

export type SecurityEvent =
  | 'login_success'
  | 'login_failed'
  | 'merge_initiated'
  | 'merge_confirmed'
  | 'merge_subscription_conflict'
  | 'provider_linked'
  | 'provider_unlinked'
  // Выгрузка всех данных аккаунта (152-ФЗ / GDPR, src/account/data-export.service.ts).
  // Только след в логах: в ALERT_EVENTS не входит — законная выгрузка не повод для DM.
  | 'data_exported'
  | 'role_changed'
  | 'therapist_request_submitted'
  | 'therapist_request_decided'
  | 'csrf_blocked'
  | 'rate_limited'
  | 'suspicious_initdata'
  // Пустая подпись в мессенджере — сломан клиент, а не пользователь (иначе неотличимо от шума без входа).
  | 'empty_signature'
  | 'refresh_token_reuse'
  // «Это не я» и перебор кодов через бота. Намеренно НЕ в ALERT_EVENTS: шквал DM = замьюченный чат, картину
  // даёт счётчик в /stats.
  | 'login_ticket_denied'
  // Карточку сверки входа нажал не тот, кому её показали (только лог, не DM).
  | 'login_ticket_cross_user'
  // Неверный код 2FA/recovery: только лог, НЕ в ALERT_EVENTS (шум и замьюченный чат); перебор режет @Throttle.
  | 'totp_failed'
  | 'totp_locked' // 10 промахов 2FA за сутки на аккаунт (S11): подбор, DM
  // Отказ по ключу админки (x-admin-key: неверный/слабый/не задан), см.
  // booking/admin-key.guard.ts. Только лог, не DM.
  | 'admin_key_rejected'
  | 'account_deleted' // DELETE /api/user (после 2FA, если включена); только лог
  | 'email_link_conflict'; // адрес занят: ответ как у свободного (B-16), только лог

// Events we DM the admin about. Verbose events (success login etc) only
// go to server logs.
const ALERT_EVENTS = new Set<SecurityEvent>([
  'merge_confirmed',
  // Живые подписки с обеих сторон слияния: деньги, разбирается руками.
  // Порождается живым подтверждением человека, но бюджет всё равно нужен —
  // правило №14: сигнализация без троттлинга мьютит чат в аварии.
  'merge_subscription_conflict',
  'role_changed',
  'therapist_request_submitted',
  'csrf_blocked',
  'suspicious_initdata',
  'empty_signature',
  'refresh_token_reuse',
  'totp_locked',
]);

/** Сколько DM одного и того же события пропускаем за окно, прежде чем
 *  начать глушить счётчиком. Редкие события (merge_confirmed и т.п.) сюда
 *  никогда не упираются — потолок бьёт только по шквалу. */
const ALERT_BUDGET_MAX_PER_WINDOW = 3;
/** Ширина окна бюджета — 15 минут (см. заголовок файла). */
const ALERT_BUDGET_WINDOW_MS = 15 * 60_000;

@Injectable()
export class SecurityLogService {
  private readonly logger = new Logger('SecurityAudit');
  private readonly budget = new AlertBudget(
    ALERT_BUDGET_WINDOW_MS,
    ALERT_BUDGET_MAX_PER_WINDOW,
  );

  // Инжектируемые часы — по образцу auth-failure.report.ts: тесты бюджета
  // обязаны быть детерминированными, без реальных таймеров. @Optional(),
  // потому что Nest не знает провайдера для типа `() => number` — без него
  // DI бросил бы UnknownDependenciesException при сборке модуля.
  constructor(@Optional() private readonly now: () => number = Date.now) {}

  log(event: SecurityEvent, data: Record<string, unknown>): void {
    const line = `[${event}] ${JSON.stringify(redactSecurityLogData(data))}`;
    // Структурный лог — ВСЕГДА без троттлинга: логи дёшевы, а бюджет ниже
    // защищает только скудный канал (DM админу).
    this.logger.log(line);
    if (ALERT_EVENTS.has(event)) {
      const { allow, suppressed } = this.budget.take(event, this.now());
      // Недоставленный DM виден хоть в логе: warn не уходит в DM/e-mail, рекурсии с admin-alert.ts нет.
      if (allow)
        this.alertAdmin(event, data, suppressed).catch((err) =>
          this.logger.warn(
            `не удалось отправить DM админу про ${event}: ${(err as Error)?.message}`,
          ),
        );
    }
  }

  private async alertAdmin(
    event: SecurityEvent,
    data: Record<string, unknown>,
    suppressed: number,
  ): Promise<void> {
    const redacted = redactSecurityLogData(data);
    const at = new Date(this.now());
    const text = securityAlertText(event, redacted, suppressed, at);
    // Telegram first, e-mail fallback so security events are never lost.
    await notifyAdminWithFallback(text, `🔐 Security: ${event}`);
  }
}
