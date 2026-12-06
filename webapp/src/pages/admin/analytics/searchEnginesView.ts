import {
  SEARCH_PROBE_IDS, SOURCE_ENV, type AdminSearchEngines, type SearchSource, type SiteStats,
} from '../../../../../shared/src/analytics/searchEngines';

// Вкладка «Поиск и роботы»: что показать по снимку и пробам. Неизвестное число — «—».

export const DASH = '—';

export const SOURCE_CARDS: { id: SearchSource; label: string }[] = [
  { id: 'yandex', label: 'Яндекс.Вебмастер' },
  { id: 'google', label: 'Google Search Console' },
  { id: 'bing', label: 'Bing' },
];

const PROBE_LABELS: Record<(typeof SEARCH_PROBE_IDS)[number], string> = {
  indexNow: 'IndexNow',
  'yandex-webmaster': 'Яндекс.Вебмастер',
  'google-search-console': 'Google Search Console',
  'bing-webmaster': 'Bing Webmaster',
};

export const numText = (v: number | null) => (v === null ? DASH : v.toLocaleString('ru-RU'));
export const pairText = (a: number | null, b: number | null) => `${numText(a)} / ${numText(b)}`;

const MSK = 'Europe/Moscow';
const dateFmt = new Intl.DateTimeFormat('ru-RU', { timeZone: MSK, day: 'numeric', month: 'long' });
const timeFmt = new Intl.DateTimeFormat('ru-RU', { timeZone: MSK, hour: '2-digit', minute: '2-digit' });

/** «4 декабря, 07:40» по Москве; дата и время отдельно — склейка ICU разная по версиям. */
export function snapshotTime(iso: string): string {
  const d = new Date(iso);
  return `${dateFmt.format(d)}, ${timeFmt.format(d)}`;
}
export const probeTime = (ms: number) => timeFmt.format(new Date(ms));

export type SourceView =
  | { kind: 'sites'; sites: SiteStats[] }
  | { kind: 'note'; text: string };

export function sourceView(data: AdminSearchEngines, id: SearchSource): SourceView {
  const env = SOURCE_ENV[id];
  if (data.missingKeys.includes(env)) return { kind: 'note', text: `${DASH} не задана переменная ${env}` };
  if (!data.snapshot) return { kind: 'note', text: `${DASH} снимок появится после ночного обновления` };
  const s = data.snapshot.sources.find((x) => x.source === id);
  if (!s) return { kind: 'note', text: `${DASH} в снимке нет` };
  if (s.status === 'error') return { kind: 'note', text: `${DASH} ${s.error ?? 'ошибка'}` };
  if (s.status === 'no-key') return { kind: 'note', text: `${DASH} ключа не было в момент снимка` };
  return s.sites.length ? { kind: 'sites', sites: s.sites } : { kind: 'note', text: `${DASH} сайтов нет` };
}

export interface ProbeRow { id: string; label: string; state: 'ok' | 'fail' | 'none'; detail: string }

/** Четыре строки в постоянном порядке; пробы ещё не было — знак «—» без подробностей. */
export function probeRows(data: AdminSearchEngines): ProbeRow[] {
  return SEARCH_PROBE_IDS.map((id) => {
    const p = data.probes.find((x) => x.id === id);
    return p
      ? { id, label: PROBE_LABELS[id], state: p.ok ? 'ok' : 'fail', detail: p.detail }
      : { id, label: PROBE_LABELS[id], state: 'none', detail: '' };
  });
}
