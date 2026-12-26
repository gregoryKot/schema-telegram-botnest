// Глава 6 «Как это повторяется»: один случай — одна нить из пяти звеньев.
import { FC_MAX, FC_MID } from '../../../../../shared/src/therapy/fullConcept/model';
import type { FcCycle } from '../../../../../shared/src/therapy/fullConcept/types';
import { getModeById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { patchChapter } from './fcDoc';
import { idList } from './fcItems';
import { newId } from './fcLists';
import { FROM_CARD, FROM_CONCEPT, suggestions, type FcSources } from './fcSources';
import { candidates, CHILD_COMMON, COPING_COMMON, COPING_GROUPS, CRITICS } from './questionsModeLists';
import type { Doc, FcQuestion, FcStep } from './fcTypes';

/** Больше не предлагаем; записанные сверх этого показываются. */
const OFFERED = 3;
const FROM_MODES = 'из главы 5';

const cycles = idList<FcCycle>(
  (d) => d.cycles?.items, (d, items) => patchChapter(d, 'cycles', { items }),
);

type PickKey = 'childModeIds' | 'criticModeIds' | 'copingModeIds';
type TextKey = 'event' | 'sequence' | 'effect' | 'why';

const diaryFrom = (date: string) => `из дневника · ${date.slice(8, 10)}.${date.slice(5, 7)}`;
const uniq = (ids: string[]) => [...new Set(ids)];

function chain(id: string, s: FcSources, doc: Doc): FcStep[] {
  const item = cycles.all(doc).find((x) => x.id === id);
  const modes = doc.modes;
  const childChosen = (modes?.child ?? []).flatMap((c) => c.modeId ?? []);
  const criticChosen = (modes?.critics ?? []).map((c) => c.modeId);
  const copingChosen = (modes?.copings ?? []).map((c) => c.modeId);
  // Эпизоды главы 5 про режимы этой нити; пока режимы не отмечены — все.
  const picked = item?.childModeIds ?? [];
  const episodes = (modes?.child ?? []).filter((c) => !picked.length || picked.includes(c.modeId ?? ''));
  const inCopings = item?.copingModeIds ?? [];
  const copings = (modes?.copings ?? []).filter((c) => !inCopings.length || inCopings.includes(c.modeId));
  const notes = s.modeNotes.filter((n) => [...picked, ...inCopings].includes(n.modeId));

  const text = (key: TextKey, label: string, suggest = suggestions(), placeholder?: string) =>
    ({ id: `${key}-${id}`, label, max: FC_MID, suggest, placeholder, ...cycles.field(id, key, '') });
  const pick = (key: PickKey, label: string, groupIds: string[], quick: string[]) =>
    ({ kind: 'pick' as const, catalog: 'mode' as const, label, groupIds, max: FC_MAX.ids, quick, ...cycles.field(id, key, [] as string[]) });
  const schema = cycles.field(id, 'schemaId', undefined as string | undefined);

  return [
    {
      id: 'event', label: 'Что случилось', lead: true,
      parts: [{
        kind: 'texts',
        fields: [text('event', 'Один недавний эпизод', suggestions(
          ...episodes.map((c): [string | undefined, string] => [c.trigger, FROM_MODES]),
          ...copings.map((c): [string | undefined, string] => [c.situation, FROM_MODES]),
          ...notes.map((n): [string, string] => [n.triggers, FROM_CARD]),
          ...s.diary.filter((e) => e.type !== 'gratitude').slice(0, 2).map((e): [string, string] => [e.excerpt, diaryFrom(e.date)]),
          [s.triggers, FROM_CONCEPT],
        ))],
      }],
    },
    {
      id: 'inside', label: 'Что поднялось внутри',
      parts: [
        pick('childModeIds', 'Детский режим', ['child'], childChosen.length ? childChosen : candidates(s, ['child'], CHILD_COMMON)),
        pick('criticModeIds', 'Критик', ['critic'], criticChosen.length ? criticChosen : candidates(s, ['critic'], CRITICS)),
      ],
      note: childChosen.length + criticChosen.length === 0
        ? { text: 'В главе 5 режимы пока не выбраны.', to: 'children', link: 'Разобрать режимы' } : undefined,
    },
    {
      id: 'coping', label: 'Чем закрылось',
      parts: [
        pick('copingModeIds', 'Копинг', COPING_GROUPS, uniq([
          // Копинг выбранного детского режима — первым, но сам не отмечается.
          ...episodes.flatMap((c) => c.copingModeId ?? []),
          ...(copingChosen.length ? copingChosen : candidates(s, COPING_GROUPS, COPING_COMMON)),
        ])),
        {
          kind: 'texts', folded: '+ в каком порядке сменялись',
          fields: [text('sequence', 'Порядок', suggestions([s.modeTransitions, FROM_CONCEPT]))],
        },
      ],
    },
    {
      id: 'effect', label: 'Чем кончилось с людьми',
      parts: [{
        kind: 'texts',
        fields: [text('effect', 'Что вышло между людьми', suggestions(
          ...copings.map((c): [string | undefined, string] => [c.cost, `${FROM_MODES} · ${getModeById(c.modeId)?.name ?? ''}`]),
        ))],
      }],
    },
    {
      id: 'schema', label: 'Что укрепилось',
      parts: [
        {
          kind: 'pick', catalog: 'schema', label: 'Одна схема', max: 1,
          quick: uniq([
            ...(doc.schemas?.main ?? []).map((m) => m.schemaId),
            ...episodes.flatMap((c) => c.schemaIds ?? []),
            ...s.schemaIds,
          ]).slice(0, 8),
          value: (d) => { const v = schema.value(d); return v ? [v] : []; },
          set: (d, v) => schema.set(d, v[0] ?? ''),
        },
        {
          kind: 'texts',
          fields: [text('why', 'Почему потребность снова без ответа',
            suggestions(...notes.map((n): [string, string] => [n.needsMet, FROM_CARD])),
            'Что подтвердилось или так и не проверилось?')],
        },
      ],
    },
  ];
}

export function cyclesQuestions(s: FcSources, doc: Doc, draftId: string): FcQuestion[] {
  const items = cycles.all(doc);
  // Пока случаев нет, пустая нить уже перед глазами: запись появится с первым ответом.
  const ids = items.length ? items.map((x) => x.id) : [draftId];
  const nextId = newId();
  return ids.map((id, i): FcQuestion => {
    const tabs = ids.map((x, n) => ({ to: `cycle-${x}`, label: `Случай ${n + 1}`, current: x === id }));
    const more = items.length > 0 && items.length < OFFERED;
    return {
      id: `cycle-${id}`, chapter: 'cycles', title: 'Что происходит по кругу?',
      hint: items.length ? undefined : 'Достаточно одного недавнего эпизода.',
      tabs: more
        ? [...tabs, { to: `cycle-${nextId}`, label: '+ случай', current: false, add: true, create: (d) => cycles.add(d, { id: nextId }) }]
        : tabs.length > 1 ? tabs : undefined,
      blocks: [{ kind: 'steps', steps: chain(id, s, doc) }],
      remove: items.length ? {
        label: 'Удалить случай', title: `Удалить случай ${i + 1}?`, written: cycles.written(doc, id),
        run: (d) => cycles.remove(d, id), to: `cycle-${ids[i + 1] ?? ids[i - 1] ?? draftId}`,
      } : undefined,
    };
  });
}
