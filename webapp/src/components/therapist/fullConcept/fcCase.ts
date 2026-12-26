// «Весь случай»: всё записанное одной моделью — из неё экран, печать и текст.
// Пустое сюда не попадает; `to` — вопрос, где это записано.
import { FC_NEEDS, FC_SPHERES } from '../../../../../shared/src/therapy/fullConcept/ids';
import type { FcChapterKey } from '../../../../../shared/src/therapy/fullConcept/types';
import { FC_SCREEN_CHAPTERS } from './fcChapters';
import { filled, lines, modeName, schemaName, type FcCaseModel, type FcItem } from './fcCaseBase';
import { caseRest } from './fcCaseRest';
import { SPHERE_NAMES } from './questionsLife';
import { IMPRESSIONS } from './questionsPerson';
import { NEED_NAMES, TEMPERAMENT } from './questionsRoots';
import type { Doc } from './fcTypes';

const FC_SCALES = 'Потребности — 0–5, сферы — 1–6, сотрудничество и связь — 1–5; чем больше, тем лучше.';

const labels = (ids: string[] | undefined, options: { id: string; label: string }[]) =>
  (ids ?? []).flatMap((id) => options.find((o) => o.id === id)?.label ?? []).join(', ');

function person(d: Doc): FcItem[] {
  const p = d.person ?? {};
  return filled([
    { to: 'person', lines: lines(['Возраст', p.age], ['Семья и близкие', p.family], ['Работа', p.work], ['Учёба', p.education], ['Как и с кем живёт', p.surroundings]) },
    { to: 'reason', lines: lines(['С чем пришли тогда', p.reasonFirst], ['С чем сейчас', p.reasonNow]) },
    { to: 'impression', lines: lines(['Впечатление поначалу', labels(p.impressionFirst, IMPRESSIONS)], ['Впечатление сейчас', labels(p.impressionNow, IMPRESSIONS)], ['Подробнее', p.impressionNote]) },
    { to: 'diagnosis', lines: lines(['Диагноз', p.diagnosis]) },
  ]);
}

function life(d: Doc): FcItem[] {
  return filled([
    ...FC_SPHERES.map((id): FcItem => {
      const s = d.life?.spheres?.[id];
      const score = s?.score ? `${s.score} из 6` : '';
      return { to: `sphere-${id}`, lines: lines([SPHERE_NAMES[id], [score, s?.note?.trim()].filter(Boolean).join(' · ')]) };
    }),
    { to: 'problems', head: 'Трудности', lines: (d.life?.problems ?? []).flatMap((x) => lines(['', x.text])) },
  ]);
}

function roots(d: Doc): FcItem[] {
  const r = d.roots ?? {};
  const needs = FC_NEEDS.map((id): FcItem => {
    const n = r.needs?.[id];
    const score = n?.score === undefined ? '' : n.score < 0 ? 'мало данных' : `${n.score} из 5`;
    return {
      to: `need-${id}`, head: NEED_NAMES[id], tags: (n?.schemaIds ?? []).map(schemaName),
      lines: lines(['Хватало в детстве', score], ['Что привело', n?.why]),
    };
  });
  const temper = labels(r.temperament, TEMPERAMENT.flat());
  return filled([
    { to: 'childhood', lines: lines(['Детство', r.childhood]) },
    ...needs,
    { to: 'temperament', lines: lines(['Темперамент', temper], ['Подробнее', r.temperamentNote]) },
    { to: 'culture', lines: lines(['Культура и окружение', r.culture]) },
  ]);
}

/** Пояснение шкал нужно, только когда есть хоть одна оценка. */
const scales = (d: Doc) => ([
  ...FC_SPHERES.map((id) => d.life?.spheres?.[id]?.score),
  ...FC_NEEDS.map((id) => d.roots?.needs?.[id]?.score),
  d.relation?.alliance?.score, d.relation?.bond?.score,
].some((s) => s !== undefined && s >= 0) ? FC_SCALES : '');

export function fcCase(d: Doc): FcCaseModel {
  const main = d.schemas?.main ?? [];
  const items: Record<FcChapterKey, FcItem[]> = {
    person: person(d),
    life: life(d),
    roots: roots(d),
    // Выбранная схема — уже запись, даже без описания.
    schemas: main.map((m) => ({ to: `schema-${m.schemaId}`, head: schemaName(m.schemaId), lines: lines(['', m.experience]) })),
    ...caseRest(d),
  };
  return {
    schemas: main.map((m) => ({ to: `schema-${m.schemaId}`, name: schemaName(m.schemaId) })),
    copings: (d.modes?.copings ?? []).map((c) => ({ to: `coping-${c.modeId}`, name: modeName(c.modeId) })),
    parts: FC_SCREEN_CHAPTERS.flatMap(({ id, title, hue }) => (items[id].length ? [{ id, title, hue, items: items[id] }] : [])),
    scales: scales(d),
  };
}
