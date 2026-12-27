// Глава 8 «Цели»: список целей крупно, затем на каждую — что должно измениться.
import { FC_LONG, FC_MAX, FC_MID, FC_SHORT } from '../../../../../shared/src/therapy/fullConcept/model';
import { FC_QUALITIES } from '../../../../../shared/src/therapy/fullConcept/ids';
import type { FcGoal } from '../../../../../shared/src/therapy/fullConcept/types';
import { getModeById, getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { workTitle } from '../../../../../shared/src/therapy/sessionWork/names';
import { chapterText, patchChapter } from './fcDoc';
import { idList } from './fcItems';
import { newId } from './fcLists';
import { FROM_CARD, FROM_CONCEPT, suggestions, type FcSources } from './fcSources';
import { candidates, COPING_GROUPS, CRITICS } from './questionsModeLists';
import { QUALITY_NAMES } from './questionsModes';
import type { FcExtra } from './useFcExtra';
import type { Doc, FcQuestion, FcStep, FcSuggestion } from './fcTypes';

const goals = idList<FcGoal>(
  (d) => d.goals?.items, (d, items) => patchChapter(d, 'goals', { items }),
);

const uniq = (ids: string[]) => [...new Set(ids)];
const STATUS = { active: 'в работе', done: 'сделано', postponed: 'отложено' } as const;

const names = (g: FcGoal) => [
  ...(g.schemaIds ?? []).map((id) => getSchemaById(id)?.name.split(' / ')[0]),
  ...(g.modeIds ?? []).map((id) => getModeById(id)?.name),
].filter(Boolean).join(' · ');

/** Предложенное названием цели: по строке, только то, что влезает целиком. */
const titles = (text: string, from: string): [string, string][] =>
  text.split('\n').map((line) => line.trim()).filter((line) => line.length <= FC_SHORT).map((line) => [line, from]);

function steps(id: string, s: FcSources, doc: Doc, extra: FcExtra): FcStep[] {
  const item = goals.all(doc).find((x) => x.id === id);
  const schemaIds = item?.schemaIds ?? [];
  const modeIds = item?.modeIds ?? [];
  const modes = doc.modes;
  const own = [
    ...(modes?.copings ?? []).map((c) => c.modeId),
    ...(modes?.critics ?? []).map((c) => c.modeId),
    ...(modes?.child ?? []).flatMap((c) => c.modeId ?? []),
  ];
  const weak = FC_QUALITIES.filter((q) => modes?.healthy?.[q]?.level === 1);
  const plan = extra.plan.filter((p) => p.status !== 'dropped');
  const work = extra.work.slice(0, 3).flatMap((e) => e.work.map((w) => workTitle(w))).filter(Boolean);
  const one = (key: 'behavior' | 'interventions' | 'progress', label: string, fieldLabel: string, suggest: FcSuggestion[]): FcStep => ({
    id: key, label,
    parts: [{ kind: 'texts', fields: [{ id: `${key}-${id}`, label: fieldLabel, max: FC_MID, suggest, ...goals.field(id, key, '') }] }],
  });
  const pick = (catalog: 'schema' | 'mode', label: string, quick: string[]) => ({
    kind: 'pick' as const, catalog, label, quick, max: FC_MAX.ids,
    ...goals.field(id, catalog === 'schema' ? 'schemaIds' : 'modeIds', [] as string[]),
  });
  return [
    {
      id: 'title', label: 'Цель', lead: true,
      parts: [{
        kind: 'texts',
        fields: [{
          id: `title-${id}`, label: 'Что человек будет делать иначе', max: FC_SHORT, ...goals.field(id, 'title', ''),
          suggest: suggestions(...titles(s.goals, FROM_CONCEPT), ...titles(s.currentProblems, `${FROM_CONCEPT} · «Запрос»`)),
        }],
      }],
    },
    {
      id: 'targets', label: 'С чем работаем',
      parts: [
        pick('schema', 'Схемы', uniq((doc.schemas?.main ?? []).map((m) => m.schemaId).concat(s.schemaIds)).slice(0, 8)),
        pick('mode', 'Режимы', own.length ? uniq(own) : candidates(s, [...COPING_GROUPS, 'critic'], CRITICS)),
      ],
    },
    one('behavior', 'Что сделает Здоровый Взрослый', 'Как он поступит', suggestions(
      // Только название: пример из жизни под «слабо» часто показывает, как не выходит.
      ...weak.map((q): [string, string] => [QUALITY_NAMES[q], 'из главы 5 · пока слабо']),
      ...s.schemaNotes.filter((n) => schemaIds.includes(n.schemaId)).map((n): [string, string] => [n.healthyView, FROM_CARD]),
      ...s.modeNotes.filter((n) => modeIds.includes(n.modeId)).map((n): [string, string] => [n.healthyView, FROM_CARD]),
    )),
    one('interventions', 'Чем и почему', 'Интервенции и почему эти', suggestions(
      ...plan.filter((p) => p.rubric !== 'relationship').map((p): [string, string] => [p.text, 'из плана']),
      ...work.map((name): [string, string] => [name, 'с сессий']),
    )),
    one('progress', 'Как идёт', 'Прогресс и что мешает', suggestions(
      ...plan.flatMap((p): [string, string][] => (p.status === 'planned' || p.status === 'dropped' ? [] : [[p.text, `из плана · ${STATUS[p.status]}`]])),
      [doc.relation?.alliance?.improve, 'из главы 7 · что мешает'],
    )),
  ];
}

export function goalsQuestions(s: FcSources, doc: Doc, extra: FcExtra, draftId: string): FcQuestion[] {
  const items = goals.all(doc);
  const taken = new Set(items.map((g) => g.title?.trim()));
  const overview: FcQuestion = {
    id: 'goals', chapter: 'goals', help: 'goals', title: 'К чему идём?',
    blocks: [
      {
        kind: 'goals', items, names,
        add: (title) => {
          const id = items.some((g) => g.id === draftId) ? newId() : draftId;
          return { to: `goal-${id}`, doc: (d) => goals.add(d, title ? { id, title } : { id }) };
        },
        suggest: suggestions(
          ...titles(s.goals, FROM_CONCEPT),
          ...(doc.life?.problems ?? []).flatMap((p) => titles(p.text ?? '', 'трудность из главы 2')),
        ).filter((x) => !taken.has(x.text)),
      },
      {
        kind: 'texts', folded: '+ комментарий',
        fields: [{ id: 'goals-comment', label: 'Комментарий', max: FC_LONG, ...chapterText('goals', 'comment') }],
      },
    ],
  };
  return [overview, ...items.map((g, i): FcQuestion => ({
    id: `goal-${g.id}`, chapter: 'goals', help: 'goal', title: 'Что должно измениться?',
    tabs: [
      ...items.map((x, n) => ({ to: `goal-${x.id}`, label: `Цель ${n + 1}`, current: x.id === g.id })),
      { to: 'goals', label: 'все цели', current: false, add: true },
    ],
    blocks: [{ kind: 'steps', steps: steps(g.id, s, doc, extra) }],
    remove: {
      label: 'Удалить цель', title: `Удалить цель ${i + 1}?`, written: goals.written(doc, g.id),
      run: (d) => goals.remove(d, g.id), to: 'goals',
    },
  }))];
}
