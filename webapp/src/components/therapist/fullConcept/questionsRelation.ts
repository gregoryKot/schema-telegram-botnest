// Глава 7 «Мы с клиентом»: что откликается в терапевте и как идёт работа вдвоём.
import { FC_MAX, FC_MID } from '../../../../../shared/src/therapy/fullConcept/model';
import type { FcRating } from '../../../../../shared/src/therapy/fullConcept/types';
import { chapterList, chapterText, patchChapter } from './fcDoc';
import { ALLIANCE_MARKS, BOND_MARKS } from './help/fcMarks';
import { suggestions, type FcSources } from './fcSources';
import type { FcExtra } from './useFcExtra';
import type { Binding, Doc, FcQuestion, FcSuggestion } from './fcTypes';

/** Что чаще включается у самих помогающих: данные клиента сюда не подставляются. */
const MY_SCHEMAS = ['self_sacrifice', 'unrelenting_standards', 'subjugation', 'approval_seeking', 'failure'];
const MY_MODES = ['demanding_critic', 'compliant_surrenderer', 'detached_protector', 'self_aggrandiser', 'vulnerable_child'];

function rating<F extends keyof FcRating, V>(key: 'alliance' | 'bond', field: F, empty: V): Binding<V> {
  return {
    value: (d: Doc) => (d.relation?.[key]?.[field] as V | undefined) ?? empty,
    set: (d, v) => patchChapter(d, 'relation', { [key]: { ...d.relation?.[key], [field]: v } }),
  };
}

const scale = (key: 'alliance' | 'bond', label: string, ends: [string, string], facts?: string[]) => ({
  kind: 'scale' as const, label, ends, facts, marks: key === 'alliance' ? ALLIANCE_MARKS : BOND_MARKS,
  options: [1, 2, 3, 4, 5].map((n) => ({ id: n, label: String(n) })),
  ...rating(key, 'score', undefined as number | undefined),
});

const ratingText = (key: 'alliance' | 'bond', field: 'note' | 'improve', label: string, suggest?: FcSuggestion[]) =>
  ({ id: `${key}-${field}`, label, max: FC_MID, suggest, ...rating(key, field, '') });

export function relationQuestions(s: FcSources, extra: FcExtra): FcQuestion[] {
  const given = s.tasks.filter((t) => t.assignedBy !== null);
  const done = given.filter((t) => t.done).length;
  const relationship = extra.plan.filter((p) => p.rubric === 'relationship' && p.status !== 'dropped');
  const text = (field: 'helpful' | 'difficult' | 'other', label: string, words: string[] = []) => ({
    id: `relation-${field}`, label, words, max: FC_MID, ...chapterText('relation', field),
  });
  const q = (id: 'reactions' | 'mine' | 'alliance' | 'bond', title: string, blocks: FcQuestion['blocks']): FcQuestion =>
    ({ id: `relation-${id}`, chapter: 'relation', help: id, title, blocks });
  return [
    q('reactions', 'Что клиент вызывает во мне?', [{
      kind: 'texts',
      fields: [
        text('helpful', 'Что располагает', ['тепло и интерес']),
        text('difficult', 'Что задевает или утомляет', ['тянет спасать', 'злюсь', 'боюсь навредить', 'жду отмены встречи']),
      ],
    }]),
    q('mine', 'Что моё здесь включается?', [
      { kind: 'pick', catalog: 'schema', label: 'Мои схемы', max: FC_MAX.ids, quick: MY_SCHEMAS, ...chapterList('relation', 'mySchemaIds') },
      { kind: 'pick', catalog: 'mode', label: 'Мои режимы', max: FC_MAX.ids, quick: MY_MODES, ...chapterList('relation', 'myModeIds') },
    ]),
    q('alliance', 'Насколько мы заодно в работе?', [
      scale('alliance', 'Сотрудничество', ['каждый сам по себе', 'идём вместе'],
        given.length ? [`Выполнено заданий: ${done} из ${given.length}`] : undefined),
      {
        kind: 'texts',
        fields: [ratingText('alliance', 'note', 'По чему это видно'), ratingText('alliance', 'improve', 'Что мешает и как улучшить')],
      },
    ]),
    q('bond', 'Подпускает ли к заботе?', [
      scale('bond', 'Связь и репарентинг', ['держится поодаль', 'опирается']),
      {
        kind: 'texts',
        fields: [
          ratingText('bond', 'note', 'По чему это видно'),
          ratingText('bond', 'improve', 'Что мешает и какой шаг сделать',
            suggestions(...relationship.map((p): [string, string] => [p.text, 'из плана']))),
          text('other', 'Что ещё влияет: возраст, культура, расстояние'),
        ],
      },
    ]),
  ];
}
