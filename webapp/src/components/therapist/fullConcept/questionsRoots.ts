// Глава 3 «Откуда это»: детство, девять потребностей по одной, темперамент, культура.
import { FC_NEEDS, type FcNeedId } from '../../../../../shared/src/therapy/fullConcept/ids';
import { FC_LONG, FC_MAX, FC_MID } from '../../../../../shared/src/therapy/fullConcept/model';
import { FC_NEED_LINKS } from '../../../../../shared/src/therapy/fullConcept/needs';
import type { FcNeed } from '../../../../../shared/src/therapy/fullConcept/types';
import { getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { chapterList, chapterText, entry, patchChapter } from './fcDoc';
import { NEED_MARKS } from './help/fcMarks';
import { FROM_CARD, FROM_CONCEPT, suggestions, type FcSources } from './fcSources';
import type { FcOption, FcQuestion } from './fcTypes';

export const NEED_NAMES: Record<FcNeedId, string> = {
  attachment: 'Забота и принятие',
  expression: 'Право говорить о чувствах и желаниях',
  safety: 'Безопасность и предсказуемость',
  limits: 'Твёрдые и добрые рамки',
  play: 'Игра и радость',
  competence: 'Вера в способности',
  autonomy: 'Уважение к самостоятельности',
  worth: 'Чувство своей ценности',
  model: 'Взрослый, на которого можно равняться',
};

export const TEMPERAMENT: [FcOption, FcOption][] = [
  ['sensitive', 'чувствительность', 'calm', 'невозмутимость'],
  ['anxious', 'тревожность', 'relaxed', 'спокойствие'],
  ['shy', 'застенчивость', 'outgoing', 'общительность'],
  ['passive', 'неторопливость', 'active', 'активность'],
  ['irritable', 'вспыльчивость', 'mild', 'мягкость'],
  ['gloomy', 'склонность грустить', 'cheerful', 'жизнерадостность'],
  ['obsessive', 'въедливость', 'easy', 'лёгкость'],
].map(([a, al, b, bl]) => [{ id: a, label: al }, { id: b, label: bl }]);

const need = (id: FcNeedId) =>
  entry<FcNeed>((d) => d.roots?.needs, (d, needs) => patchChapter(d, 'roots', { needs }), id);

function needQuestion(id: FcNeedId, s: FcSources): FcQuestion {
  const link = FC_NEED_LINKS[id];
  const child = s.childhoodRatings[link.needId];
  const origins = link.schemaIds.map((schemaId): [string | undefined, string] => [
    s.schemaNotes.find((n) => n.schemaId === schemaId)?.origins,
    `${FROM_CARD} · схема «${getSchemaById(schemaId)?.name ?? schemaId}»`,
  ]);
  return {
    id: `need-${id}`, chapter: 'roots', help: `need-${id}`, group: 'Потребности', title: NEED_NAMES[id],
    blocks: [
      {
        kind: 'scale', label: 'Хватало в детстве?', ends: ['почти не было', 'хватало вполне'], marks: NEED_MARKS,
        options: [0, 1, 2, 3, 4, 5].map((n) => ({ id: n, label: String(n) })),
        unknown: { id: -1, label: 'мало данных' },
        facts: child === undefined ? [] : [`На «Колесе детства» у клиента: ${child} из 10`],
        ...need(id)('score', undefined as number | undefined),
      },
      {
        kind: 'texts',
        fields: [{
          id: `why-${id}`, label: 'Что к этому привело', max: FC_MID, ...need(id)('why', ''),
          suggest: suggestions([s.needNotes[link.needId], `${FROM_CONCEPT} · колесо потребностей`], ...origins),
        }],
      },
      {
        kind: 'pick', catalog: 'schema', label: 'Какие схемы из этого выросли', max: FC_MAX.ids,
        quick: [...link.schemaIds], marked: new Set(s.ysqTop), ...need(id)('schemaIds', [] as string[]),
      },
    ],
  };
}

export function rootsQuestions(s: FcSources): FcQuestion[] {
  return [
    {
      id: 'childhood', chapter: 'roots', help: 'childhood', group: 'Детство', title: 'Что было в детстве?',
      blocks: [{
        kind: 'texts',
        fields: [{
          id: 'childhood', label: 'Ранний опыт', max: FC_LONG, ...chapterText('roots', 'childhood'),
          suggest: suggestions([s.earlyExperience, `${FROM_CONCEPT} · «Ранний опыт»`]),
        }],
      }],
    },
    ...FC_NEEDS.map((id) => needQuestion(id, s)),
    {
      id: 'temperament', chapter: 'roots', help: 'temperament', group: 'Характер и среда', title: 'Какой темперамент от природы?',
      blocks: [
        { kind: 'pairs', label: 'Что ближе', pairs: TEMPERAMENT, ...chapterList('roots', 'temperament') },
        { kind: 'texts', fields: [{ id: 'temperamentNote', label: 'Своими словами', max: FC_MID, ...chapterText('roots', 'temperamentNote') }] },
      ],
    },
    {
      id: 'culture', chapter: 'roots', help: 'culture', group: 'Характер и среда', title: 'Что дали культура и окружение?',
      blocks: [{ kind: 'texts', fields: [{ id: 'culture', label: 'Вера, традиции, место и время', max: FC_MID, ...chapterText('roots', 'culture') }] }],
    },
  ];
}
