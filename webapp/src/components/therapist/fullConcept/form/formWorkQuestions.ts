// Вопросы глав 4–6: жизнь, работа, супервизия.
import { FC_LONG, FC_MAX, FC_MID } from '../../../../../../shared/src/therapy/fullConcept/model';
import type { FcSupervisionItem } from '../../../../../../shared/src/therapy/fullConcept/types';
import { formatDateString } from '../../../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../../../../../shared/src/utils/format';
import { patchChapter } from '../fcDoc';
import { idList } from '../fcItems';
import { hasValue, newId } from '../fcLists';
import { suggestions } from '../fcSources';
import type { AnyQuestion, Doc, FcTextField } from '../fcTypes';
import { DONE_FIELDS } from './formPlan';
import { FORM_HELP as H } from './formHelp';
import { FROM_FULL, tabField, textBlock, workField } from './formQuestions';

export const supervisions = idList<FcSupervisionItem>(
  (d) => d.supervision?.items, (d, items) => patchChapter(d, 'supervision', { items }),
);
const written = (item: FcSupervisionItem | undefined) => Object.entries(item ?? {}).some(([k, v]) => k !== 'id' && k !== 'date' && hasValue(v));
export const supervisionDay = (date: string | undefined, month: 'short' | 'long' = 'long') =>
  (date ? formatDateString(date, { day: 'numeric', month }) : '');

function supervisionQuestions(doc: Doc, draftId: string): AnyQuestion[] {
  const chapter = 'f-super';
  const items = supervisions.all(doc);
  // Пока супервизий нет, пустой вопрос уже перед глазами: запись появится с первым ответом.
  const ids = items.length ? items.map((x) => x.id) : [draftId];
  const nextId = newId();
  return ids.flatMap((id, i): AnyQuestion[] => {
    const field = (key: 'request' | 'reframed' | 'solution' | 'advice' | 'actions', label: string, max = FC_MID): FcTextField => {
      const own = supervisions.field(id, key, '');
      return { id: `${key}-${id}`, label, max, value: own.value, set: (d, v) => own.set(supervisions.add(d, { id, date: todayStr() }), v) };
    };
    const tabs = items.map((x, n) => ({ to: `f-super-${x.id}`, label: [items.length > 1 || !x.date ? n + 1 : '', supervisionDay(x.date, 'short')].filter(Boolean).join(' · '), current: x.id === id }));
    const common = {
      chapter, group: items.length > 1 ? `№ ${i + 1}` : undefined,
      tabs: items.length === 0 ? undefined : items.length < FC_MAX.supervisions
        ? [...tabs, { to: `f-super-${nextId}`, label: '+ супервизия', current: false, add: true, create: (d: Doc) => supervisions.add(d, { id: nextId, date: todayStr() }) }] : tabs,
      remove: items.length ? {
        label: 'Удалить супервизию', title: `Удалить супервизию ${i + 1}?`, written: written(items[i]),
        run: (d: Doc) => supervisions.remove(d, id), to: `f-super-${ids[i + 1] ?? ids[i - 1] ?? draftId}`,
      } : undefined,
    };
    return [
      { ...common, id: `f-super-${id}`, help: H.before, title: 'С чем идти на супервизию?', blocks: [textBlock(
        field('request', 'Запрос'), field('solution', 'Что хочется попробовать'),
      )] },
      { ...common, id: `f-super-after-${id}`, help: H.after, title: 'Что вынесли с супервизии?', blocks: [textBlock(
        field('reframed', 'Как уточнился запрос'), field('advice', 'Рекомендации', FC_LONG), field('actions', 'Что сделано после', FC_LONG),
      )] },
    ];
  });
}

export function workQuestions(doc: Doc, draftId: string): AnyQuestion[] {
  const cycles = doc.cycles?.items ?? [];
  const from = (key: 'event' | 'effect' | 'why') => suggestions(...cycles.map((c): [string | undefined, string] => [c[key], FROM_FULL]));
  return [
    { id: 'f-behavior', chapter: 'f-life', help: H.behavior, title: 'Что происходит в трудной ситуации?', blocks: [textBlock(
      tabField('triggers', 'Что запускает', { suggest: from('event') }),
      workField('behavior', 'Как клиент обычно поступает', FC_LONG),
      tabField('modeTransitions', 'Как сменяются режимы', { suggest: suggestions(...cycles.map((c): [string | undefined, string] => [c.sequence, FROM_FULL])) }),
    )] },
    { id: 'f-result', chapter: 'f-life', help: H.result, title: 'Чем это заканчивается?', blocks: [textBlock(
      workField('resultSelf', 'Для клиента: получает ли нужное', FC_MID, from('why')),
      workField('resultOthers', 'Для людей рядом', FC_MID, from('effect')),
    )] },
    { id: 'f-client', chapter: 'f-work', help: H.client, title: 'Что клиент делает сам?', blocks: [textBlock(
      workField('clientDid', 'Уже сделано', FC_MID), workField('clientCan', 'Может сделать', FC_MID),
    )] },
    { id: 'f-goal', chapter: 'f-work', help: H.goal, title: 'Куда идём и как?', blocks: [textBlock(tabField('goals', 'Цель'), workField('plan', 'План терапевта', FC_LONG))] },
    { id: 'f-done', chapter: 'f-work', help: H.done, title: 'Что уже сделано в терапии?', blocks: [textBlock(...DONE_FIELDS.map((f) => workField(f.key, f.label, FC_MID)))] },
    { id: 'f-hard', chapter: 'f-work', help: H.hard, title: 'Что трудно терапевту?', blocks: [textBlock(
      workField('hard', 'Трудности в работе', FC_LONG, suggestions([doc.relation?.difficult, FROM_FULL])),
    )] },
    ...supervisionQuestions(doc, draftId),
  ];
}
