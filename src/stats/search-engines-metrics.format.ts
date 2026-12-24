import { escapeHtml } from '../utils/escape-html';
import { plural } from '../bot/plural';
import {
  SOURCE_ENV,
  type SearchSnapshot,
  type SearchSource,
  type SiteStats,
  type SourceSnapshot,
} from '../search-console/search-console.types';

// Блок «Поисковики» для /stats: снимок, который раз в сутки кладёт
// src/search-console. Чистые функции; любое неизвестное число — «—».

const SOURCES: { id: SearchSource; label: string }[] = [
  { id: 'yandex', label: 'Яндекс' },
  { id: 'google', label: 'Google' },
  { id: 'bing', label: 'Bing' },
];
const DASH = '—';
const n = (v: number | null) => (v === null ? DASH : String(v));

function pair(shows: number | null, clicks: number | null): string {
  const s =
    shows === null
      ? DASH
      : `${shows} ${plural(shows, 'показ', 'показа', 'показов')}`;
  const c =
    clicks === null
      ? DASH
      : `${clicks} ${plural(clicks, 'клик', 'клика', 'кликов')}`;
  return `${s} / ${c}`;
}

function siteLines(s: SiteStats): string[] {
  const name = escapeHtml(s.site);
  if (s.missing)
    return [`${name}: ${DASH} (${escapeHtml(s.note ?? 'нет данных')})`];
  const lines = [
    `${name}: в индексе ${n(s.indexed)} · ошибок обхода ${n(s.crawlErrors)} · ` +
      `7 дней: ${pair(s.shows7, s.clicks7)} · 28 дней: ${pair(s.shows28, s.clicks28)}`,
  ];
  if (s.top.length > 0) {
    const top = s.top
      .map((q) => `«${escapeHtml(q.query)}» ${q.shows}/${q.clicks}`)
      .join('; ');
    lines.push(`   Запросы (показы/клики): ${top}`);
  }
  return lines;
}

function sourceLines(label: string, s: SourceSnapshot): string[] {
  if (s.status === 'error')
    return [`<b>${label}</b>: ${DASH} ${escapeHtml(s.error ?? 'ошибка')}`];
  if (s.status === 'no-key') return [`<b>${label}</b>: ${DASH}`];
  return [`<b>${label}</b>`, ...s.sites.flatMap(siteLines)];
}

/** `missingKeys` — имена env-переменных, которых нет в окружении. */
export function formatSearchEngines(
  snapshot: SearchSnapshot | null,
  missingKeys: string[],
): string {
  const lines = ['🔎 <b>Поисковики</b>'];
  lines.push(
    snapshot
      ? `Снимок от ${snapshot.fetchedAt.slice(0, 16).replace('T', ' ')} (UTC), обновляется раз в сутки.`
      : `${DASH} снимок появится после ночного обновления.`,
  );
  for (const { id, label } of SOURCES) {
    const env = SOURCE_ENV[id];
    if (missingKeys.includes(env)) {
      lines.push(
        `<b>${label}</b>: ${DASH} не хватает ${env}, инструкция в docs/open/owner.md`,
      );
      continue;
    }
    const s = snapshot?.sources.find((x) => x.source === id);
    if (s) lines.push(...sourceLines(label, s));
    else if (snapshot) lines.push(`<b>${label}</b>: ${DASH} в снимке нет`);
  }
  lines.push('Показ — сайт увидели в выдаче, клик — по нему перешли.');
  return lines.join('\n');
}
