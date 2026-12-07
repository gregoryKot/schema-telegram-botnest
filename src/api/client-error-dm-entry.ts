import type { ClientErrorDto } from './dto/client-error.dto';
import { stripUrlSecrets, stripUrlSecretsInText } from './telemetry-url.util';

// Подробности отчёта «нашей стороны» для лички владельца. Ручка открыта без
// входа (инвариант H0/H6, client-errors.controller.ts), поэтому каждое поле —
// через очистку: секреты из ссылок (stripUrlSecretsInText), ссылки на свои
// хосты — только путём, чужие — заглушкой, домены без автоссылки, длина
// обрезана, переводы строк схлопнуты (чужой текст не рисует свои «пункты»).

const OUR_HOSTS = /(^|\.)(schemehappens\.ru|kotlarewski\.gr)$/i;
const URL_IN_TEXT = /\b[a-z][a-z0-9+.-]*:\/\/[^\s)'"<>]+/gi;
// Telegram сам делает ссылкой «слово.домен»; точка-заменитель (U+2024) это гасит.
const DOMAIN_LIKE = /\b([a-z0-9-]+)\.([a-z]{2,24})\b/gi;
const ID_SEGMENT = /^(?:[A-Za-z0-9_-]{16,}|.*\d{4,}.*)$/;

export interface ClientErrorDmEntry {
  /** Сырой `section` клиента, если он похож на литерал из кода. */
  rawSection?: string;
  message: string;
  /** Первая строка стека с местом (`at foo (…)` или `foo@…`). */
  frame?: string;
  /** Первый компонент из стека React. */
  component?: string;
  path?: string;
  source: 'webapp' | 'miniapp';
  at: Date;
}

function ourPath(url: string): string | null {
  try {
    const u = new URL(url);
    return OUR_HOSTS.test(u.hostname) ? u.pathname : null;
  } catch {
    return null;
  }
}

/** Свободный текст клиента → строка, безопасная для лички. */
export function dmSafe(text: string, max: number): string {
  const clean = stripUrlSecretsInText(text)
    .replace(URL_IN_TEXT, (url) => ourPath(url) ?? '[чужая ссылка]')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(DOMAIN_LIKE, '$1․$2');
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

/** Путь страницы без хоста, query и фрагмента; длинные id — `:id`. */
export function dmPath(url: string | undefined): string | undefined {
  const cut = stripUrlSecrets(url);
  if (!cut) return undefined;
  const path = cut.startsWith('/') ? cut : ourPath(cut);
  if (path === null) return '[чужой адрес]';
  const masked = path
    .split('/')
    .map((s) => (ID_SEGMENT.test(s) ? ':id' : s))
    .join('/');
  return dmSafe(masked, 80);
}

function firstFrame(
  stack: string | undefined,
  max: number,
): string | undefined {
  const lines = (stack ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const frame = lines.find((l) => /^(at|in) /.test(l) || l.includes('@'));
  return frame ? dmSafe(frame, max) : undefined;
}

export function buildClientErrorDmEntry(
  body: ClientErrorDto,
  at: Date,
): ClientErrorDmEntry {
  const raw = body.section.trim();
  return {
    rawSection: /^[\w.-]{1,40}$/.test(raw) ? dmSafe(raw, 40) : undefined,
    message: dmSafe(body.message, 180),
    frame: firstFrame(body.stack, 140),
    component: firstFrame(body.componentStack, 80),
    path: dmPath(body.url),
    source: body.source,
    at,
  };
}
