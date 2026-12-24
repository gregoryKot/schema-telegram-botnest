import { SECTION_LABELS } from '../stats/client-error-metrics.format';
import type { ClientErrorSection } from '../utils/client-error-section';
import {
  CAUSE_LABELS,
  sideLabel,
  type ClientErrorCause,
  type ClientErrorSide,
} from '../utils/client-error-side';
import type { ClientErrorDmEntry } from './client-error-dm-entry';

// Текст часовой сводки отчётов «нашей стороны» (client-errors-digest.ts).
// Объём ограничен: до MAX_SHOWN групп по ~700 знаков, остальное — числом,
// итог — не длиннее одного сообщения Telegram.

export const MAX_SHOWN = 5;
const TG_LIMIT = 4000;

export interface ClientErrorReport {
  section: ClientErrorSection;
  side: ClientErrorSide;
  entry: ClientErrorDmEntry;
}

export interface DigestGroup extends ClientErrorReport {
  count: number;
}

const sectionLabel = (s: ClientErrorSection) =>
  s === 'auth' ? 'Вход в мессенджере' : SECTION_LABELS[s];

const MSK = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  hour: '2-digit',
  minute: '2-digit',
});

function formatGroup(g: DigestGroup, n: number): string {
  const e = g.entry;
  const where = e.rawSection
    ? `${sectionLabel(g.section)} (${e.rawSection})`
    : sectionLabel(g.section);
  const source = e.source === 'webapp' ? 'сайт' : 'старое приложение';
  const times = g.count > 1 ? `, ×${g.count}` : '';
  return [
    `${n}) ${where} — ${sideLabel(g.side)}`,
    `Текст: ${e.message || '—'}`,
    e.frame ? `Место: ${e.frame}` : null,
    e.component ? `Компонент: ${e.component}` : null,
    `Страница: ${e.path ?? '—'} · ${source} · ${MSK.format(e.at)} МСК${times}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Текст сводки. Чистая функция; `null` — будить не за что. */
export function formatClientErrorDigest(
  groups: readonly DigestGroup[],
  oursTotal: number,
  theirs: ReadonlyMap<ClientErrorCause, number>,
): string | null {
  if (oursTotal === 0) return null;
  const shown = groups.slice(0, MAX_SHOWN);
  const shownCount = shown.reduce((s, g) => s + g.count, 0);
  const parts = [
    `🧯 Сбой на нашей стороне: ${oursTotal} за час.`,
    ...shown.map((g, i) => formatGroup(g, i + 1)),
  ];
  if (oursTotal > shownCount) {
    parts.push(
      `Ещё отчётов: ${oursTotal - shownCount} — в логах (ClientError).`,
    );
  }
  const theirsTotal = [...theirs.values()].reduce((s, n) => s + n, 0);
  if (theirsTotal > 0) {
    const byCause = [...theirs]
      .sort((a, b) => b[1] - a[1])
      .map(([c, n]) => `${CAUSE_LABELS[c]} — ${n}`)
      .join(', ');
    parts.push(`Не наша сторона за тот же час: ${theirsTotal} (${byCause}).`);
  }
  parts.push('Счётчики за сутки и неделю — /stats, «Поломки на клиенте».');
  const text = parts.join('\n\n');
  return text.length > TG_LIMIT ? `${text.slice(0, TG_LIMIT - 1)}…` : text;
}
