import type { ModeGuide, ModeGuideBuilder } from '../types';
import type { TechniqueId } from '../techniqueIds';
import { withBooks as withKahyaBooks } from './kahyaAdhdModes';
import {
  selfAggrandiserReissMore,
  selfAggrandiserReissStuck,
  selfAggrandiserReissVoice,
} from './selfAggrandiserReiss';
import {
  manipulativeReissMore,
  manipulativeReissRelationship,
  manipulativeReissStuck,
  manipulativeReissVoice,
} from './manipulativeReiss';

type ReissAdd = (tr: Parameters<ModeGuideBuilder>[0]) => {
  more: string[];
  voice?: string[];
  stuck?: string;
  relationship?: string;
  moreTechniques?: TechniqueId[];
  mark: string;
};

const ADD: Record<string, ReissAdd> = {
  self_aggrandiser: (tr) => ({
    more: selfAggrandiserReissMore,
    voice: selfAggrandiserReissVoice(tr),
    stuck: selfAggrandiserReissStuck,
    mark: '[Райс, гл. 7]',
  }),
  manipulative: (tr) => ({
    more: manipulativeReissMore,
    voice: manipulativeReissVoice(tr),
    stuck: manipulativeReissStuck,
    relationship: manipulativeReissRelationship,
    moreTechniques: [
      'limit_setting',
      'current_role_play',
      'pros_cons',
      'flashcards',
    ],
    mark: '[Райс, гл. 8]',
  }),
  impulsive_child: () => ({
    more: [
      'Ложь Импульсивного Ребёнка и Манипулятора [Райс, гл. 8]. У ребёнка ложь спонтанная, ситуативная и по-детски неловкая: клиент без мысли о последствиях хочет получить своё сейчас и, скорее всего, быстро признается. Манипулятор лжёт регулярно и продуманно.',
    ],
    mark: '[Райс, гл. 8]',
  }),
  detached_protector: () => ({
    more: [
      'Нечестность из Защитника — не Манипулятор [Райс, гл. 8]. Отстранённый Защитник может говорить неправду о своём состоянии неосознанно: это потеря контакта с эмоциями, а не расчёт.',
    ],
    mark: '[Райс, гл. 8]',
  }),
};

const join = (a: string | undefined, b: string | undefined) =>
  [a, b].filter(Boolean).join(' ');

const apply = (
  g: ModeGuide,
  tr: Parameters<ModeGuideBuilder>[0],
): ModeGuide => {
  const add = ADD[g.modeId]?.(tr);
  if (!add) return g;
  const known = new Set<string>([...g.techniques, ...(g.moreTechniques ?? [])]);
  const extra = (add.moreTechniques ?? []).filter((t) => !known.has(t));
  return {
    ...g,
    more: [...(g.more ?? []), ...add.more],
    voice: add.voice ? [...(g.voice ?? []), ...add.voice] : g.voice,
    stuck: join(g.stuck, add.stuck) || undefined,
    relationship: join(g.relationship, add.relationship) || undefined,
    moreTechniques: extra.length
      ? [...(g.moreTechniques ?? []), ...extra]
      : g.moreTechniques,
    sources: g.sources.includes(add.mark)
      ? g.sources
      : `${g.sources}, ${add.mark}`,
  };
};

/** Дополнения Райс (гл. 7–8) к режимам поверх книг Кахьи и Луз: файлы режимов не растут. */
export const withBooks = (builders: ModeGuideBuilder[]): ModeGuideBuilder[] =>
  withKahyaBooks(builders).map(
    (build) => (tr) => build(tr).map((g) => apply(g, tr)),
  );
