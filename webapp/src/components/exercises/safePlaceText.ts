import { SAFE_PLACE_TEXT_MAX } from '../../../../shared/src/limits/textLimits';

// На сервер уходит одна строка (предел SAFE_PLACE_TEXT_MAX): предел поля — доля общего за вычетом
// подписей, чтобы пять полей до края всё равно проходили `@MaxLength`, а не упирались в 400.
export const SENSES = [
  {
    k: 'see',
    label: 'Что я вижу',
    ph: 'высокие сосны, солнце сквозь ветки, мхом покрытый камень…',
  },
  {
    k: 'hear',
    label: 'Что я слышу',
    ph: 'шорох листьев, где-то птица, тишина…',
  },
  {
    k: 'feel',
    label: 'Что я чувствую телом',
    ph: 'тёплый ветер, шершавая кора под рукой, мягкая земля…',
  },
  {
    k: 'smell',
    label: 'Что я обоняю',
    ph: 'хвоя, дождь, дым от далёкого костра…',
  },
] as const;

const senseLine = (label: string, text: string) => `${label}: ${text}`;

const OVERHEAD = SENSES.reduce((n, s) => n + senseLine(s.label, '').length + 1, 0);

export const SAFE_PLACE_FIELD_MAX =
  Math.floor((SAFE_PLACE_TEXT_MAX - OVERHEAD) / (SENSES.length + 1) / 100) * 100;

export function buildSafePlaceDescription(
  overview: string,
  senses: Record<string, string>,
): string {
  return [
    overview,
    ...SENSES.filter((s) => senses[s.k]?.trim()).map((s) =>
      senseLine(s.label, senses[s.k]),
    ),
  ].join('\n');
}

/** Почему «Сохранить» ещё серая: чего не хватает; пусто — всё на месте. */
export function safePlaceMissing(overview: string, senses: Record<string, string>): string {
  const sense = Object.values(senses).some((s) => s.trim());
  if (overview.trim()) return sense ? '' : 'Чтобы сохранить, не хватает одного чувства: что там видно, слышно, ощущается или пахнет.';
  return sense ? 'Чтобы сохранить, не хватает первого ответа — что это за место.' : 'Чтобы сохранить, нужны описание места и хотя бы одно чувство.';
}
