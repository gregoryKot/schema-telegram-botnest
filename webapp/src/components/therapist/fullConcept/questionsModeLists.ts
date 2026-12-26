// Детские режимы, Критик и копинги: сначала выбор, потом вопрос на каждый.
import { FC_MAX, FC_MID } from '../../../../../shared/src/therapy/fullConcept/model';
import type { FcChildEpisode, FcCoping, FcCritic } from '../../../../../shared/src/therapy/fullConcept/types';
import type { ModeCard } from '../../../../../shared/src/mode/modeCards/types';
import { getModeById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { patchChapter } from './fcDoc';
import { itemList, newId } from './fcLists';
import { FROM_CARD, FROM_CONCEPT, suggestions, type FcSources } from './fcSources';
import type { Doc, FcQuestion, FcTextField } from './fcTypes';

type Cards = Record<string, ModeCard> | undefined;
export const COPING_GROUPS = ['coping_surrender', 'coping_avoidance', 'coping_overcompensation'];
export const CHILD_COMMON = ['vulnerable_child', 'angry_child', 'impulsive_child', 'undisciplined_child'];
export const CRITICS = ['demanding_critic', 'punitive_critic', 'guilt_critic'];
export const COPING_COMMON = ['compliant_surrenderer', 'detached_protector', 'detached_self_soother', 'self_aggrandiser'];
const FROM_BOOK = 'из справочника';

const child = itemList<FcChildEpisode>(
  (d) => d.modes?.child, (d, list) => patchChapter(d, 'modes', { child: list }), 'modeId', (modeId) => ({ id: newId(), modeId }),
);
const critic = itemList<FcCritic>(
  (d) => d.modes?.critics, (d, critics) => patchChapter(d, 'modes', { critics }), 'modeId', (modeId) => ({ modeId }),
);
const coping = itemList<FcCoping>(
  (d) => d.modes?.copings, (d, copings) => patchChapter(d, 'modes', { copings }), 'modeId', (modeId) => ({ modeId }),
);

const modeName = (id: string) => getModeById(id)?.name ?? id;
/** Свои режимы клиента — первыми, за ними частые. */
export const candidates = (s: FcSources, groups: string[], common: string[]) =>
  [...new Set([...s.modeIds.filter((id) => groups.includes(getModeById(id)?.groupId ?? '')), ...common])];
const about = (s: FcSources, cards: Cards, id: string) => ({
  note: s.modeNotes.find((n) => n.modeId === id),
  link: s.modeLinks.find((l) => l.modeId === id),
  card: cards?.[id],
});

function childQuestion(id: string, s: FcSources, doc: Doc, cards: Cards): FcQuestion {
  const { note, link, card } = about(s, cards, id);
  const copingModeId = child.field(id, 'copingModeId', undefined as string | undefined);
  return {
    id: `child-${id}`, chapter: 'modes', group: 'Детские режимы', title: `Когда приходит ${modeName(id)}?`,
    about: { kind: 'mode', id },
    blocks: [
      {
        kind: 'texts',
        fields: [
          {
            id: `trigger-${id}`, label: 'Что запускает', max: FC_MID, ...child.field(id, 'trigger', ''),
            suggest: suggestions([note?.triggers, FROM_CARD], [card?.triggers, FROM_BOOK]),
          },
          {
            id: `experience-${id}`, label: 'Как переживается', max: FC_MID, ...child.field(id, 'experience', ''),
            suggest: suggestions([note?.feelings, FROM_CARD], [note?.thoughts, FROM_CARD], [link?.manifest, FROM_CONCEPT], [card?.body, FROM_BOOK]),
          },
        ],
      },
      {
        kind: 'pick', catalog: 'mode', label: 'Какой копинг идёт следом', groupIds: COPING_GROUPS, max: 1,
        quick: candidates(s, COPING_GROUPS, [...coping.choice.value(doc), ...COPING_COMMON]),
        value: (d) => { const v = copingModeId.value(d); return v ? [v] : []; },
        set: (d, v) => copingModeId.set(d, v[0]),
      },
    ],
  };
}

function criticQuestion(id: string, s: FcSources, cards: Cards): FcQuestion {
  const { note, link, card } = about(s, cards, id);
  return {
    id: `critic-${id}`, chapter: 'modes', group: 'Критик', title: `Что говорит ${modeName(id)}?`,
    about: { kind: 'mode', id },
    blocks: [{
      kind: 'texts',
      fields: [{
        id: `message-${id}`, label: 'Послание его словами', max: FC_MID, ...critic.field(id, 'message', ''),
        suggest: suggestions([note?.thoughts, FROM_CARD], [link?.manifest, FROM_CONCEPT], [card?.voice.replace(/^«|»$/g, ''), FROM_BOOK]),
      }],
    }],
  };
}

function copingQuestion(id: string, s: FcSources, chosen: string[], cards: Cards): FcQuestion {
  const { note, link, card } = about(s, cards, id);
  const name = modeName(id);
  const field = (key: 'situation' | 'behavior' | 'protects' | 'value' | 'cost', label: string, title: string, suggest: FcTextField['suggest']): FcTextField =>
    ({ id: `${key}-${id}`, label, title, max: FC_MID, suggest, ...coping.field(id, key, '') });
  const tabs = chosen.map((x) => ({ to: `coping-${x}`, label: modeName(x), current: x === id }));
  return {
    id: `coping-${id}`, chapter: 'modes', group: 'Копинги', title: `Что делает ${name}?`, about: { kind: 'mode', id },
    tabs: chosen.length < FC_MAX.copings ? [...tabs, { to: 'copings', label: '+ копинг', current: false, add: true }] : tabs,
    blocks: [{
      kind: 'texts',
      fields: [
        field('situation', 'Пример ситуации', `Когда включается ${name}?`, suggestions([note?.triggers, FROM_CARD], [card?.triggers, FROM_BOOK])),
        field('behavior', 'Как переживается и что делает', `Что делает ${name}?`, suggestions([note?.behavior, FROM_CARD], [link?.manifest, FROM_CONCEPT], [card?.behavior, FROM_BOOK])),
        field('protects', 'От чего защищает', `От чего защищает ${name}?`, suggestions([note?.modeFunction, FROM_CARD])),
        field('value', 'Ценность для клиента', `В чём ценность: ${name}?`, []),
        field('cost', 'Чем вредит', `Чем вредит ${name}?`, suggestions([card?.cost, FROM_BOOK])),
      ],
    }],
  };
}

export function modeListQuestions(s: FcSources, doc: Doc, cards: Cards): FcQuestion[] {
  const chosen = coping.choice.value(doc);
  return [
    {
      id: 'children', chapter: 'modes', group: 'Детские режимы', title: 'Какие детские режимы включаются чаще?',
      hint: 'Дальше по каждому: что запускает, как переживается и какой копинг идёт следом.',
      blocks: [{
        kind: 'pick', catalog: 'mode', label: 'Детские режимы', groupIds: ['child'], max: FC_MAX.childEpisodes,
        quick: candidates(s, ['child'], CHILD_COMMON), ...child.choice, written: child.written,
      }],
    },
    ...child.choice.value(doc).map((id) => childQuestion(id, s, doc, cards)),
    {
      id: 'critics', chapter: 'modes', group: 'Критик', title: 'Какой Критик звучит?',
      hint: 'У каждого своё послание: требование, наказание или вина.',
      blocks: [{
        kind: 'pick', catalog: 'mode', label: 'Критикующие режимы', groupIds: ['critic'], max: FC_MAX.critics,
        quick: candidates(s, ['critic'], CRITICS), ...critic.choice, written: critic.written,
      }],
    },
    ...critic.choice.value(doc).map((id) => criticQuestion(id, s, cards)),
    {
      id: 'copings', chapter: 'modes', group: 'Копинги', title: 'Какие копинги главные?',
      hint: 'Не больше трёх: капитуляция, избегание или гиперкомпенсация.',
      blocks: [{
        kind: 'pick', catalog: 'mode', label: 'Копинговые режимы', groupIds: COPING_GROUPS, max: FC_MAX.copings,
        quick: candidates(s, COPING_GROUPS, [...(doc.modes?.child ?? []).flatMap((c) => c.copingModeId ?? []), ...COPING_COMMON]),
        ...coping.choice, written: coping.written,
      }],
    },
    ...chosen.map((id) => copingQuestion(id, s, chosen, cards)),
  ];
}
