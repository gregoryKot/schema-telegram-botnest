import type { BetweenSessionsItem, PracticeGroupId, TechniqueGuide } from '../../../../../shared/src/schemaTherapy/guide';
import { splitSentences } from '../../../../../shared/src/schemaTherapy/guide/sentences';
import type { GuideArticleKind } from '../../../../../shared/src/schemaTherapy/guide/address/addressFormat';
import { PLAN_RUBRIC_LABEL, type GuideChannel, type PlanRubric } from '../../../../../shared/src/therapy/plan/planItem';
import { planFieldRule } from '../../../../../shared/src/therapy/plan/planRegistry';
import { guessPlanRubric } from '../../../../../shared/src/therapy/plan/planRubricGuess';
import { articleAddress } from './marks/guideMarkModel';
import { liftCites } from './guideTextModel';

export interface PlanSeed {
  rubric: PlanRubric;
  field: string; // путь раздела статьи — по нему адрес, как у «Про клиента»
  label: string; // заголовок листа и имя кнопки для ридера
  parts: string[];
  pickRubric?: boolean; // рубрика подобрана по тексту — лист даёт её сменить
}

export type PlanDraft = PlanSeed & { sourceAddress: string };

/** Заготовка по реестру «В план» (planRegistry.ts); «выбор» — рубрика по тексту, лист даёт её сменить; поле без «В план» — ошибка. */
export function seedFor(kind: GuideArticleKind, field: string, parts: string[], opts: { label?: string; group?: PracticeGroupId } = {}): PlanSeed {
  const rule = planFieldRule(kind, field, opts.group);
  if (!rule || 'skip' in rule) throw new Error(`«В план»: у поля ${kind}.${field} нет рубрики (${rule?.skip ?? 'нет в реестре'})`);
  const pick = 'pick' in rule;
  const rubric = 'rubric' in rule ? rule.rubric : guessPlanRubric(parts.join(' '));
  return { rubric, field, label: opts.label ?? (pick ? 'Что делать' : PLAN_RUBRIC_LABEL[rubric]), parts, ...(pick && { pickRubric: true }) };
}

/** Направление «Что делать» листа режима — по предложениям. */
export const channelSeed = (key: GuideChannel, text: string): PlanSeed => seedFor('mode', key, splitSentences(text));
// «На сессии» и «Между сессиями» у режима и схемы общие: правило берём у режима (равенство — planRegistry.test.ts).
/** «На сессии»: техники раздела, каждая — своей частью. */
export const sessionSeed = (techniques: readonly TechniqueGuide[]): PlanSeed => seedFor('mode', 'techniques', techniques.map((t) => t.name));

/** Рубрика «Между сессиями» целиком (плашка «Обычно в методе»): названия пунктов, каждое — своей частью. */
export const betweenRubricSeed = (items: readonly BetweenSessionsItem[]): PlanSeed => seedFor('mode', 'betweenSessions', items.map((i) => i.title));

/** Пункт «Между сессиями»: название и пояснение или инструкция по предложениям. */
export const betweenSeed = (item: BetweenSessionsItem): PlanSeed =>
  seedFor('mode', 'betweenSessions', [item.title, ...splitSentences((item.kind === 'task' ? item.note : item.text) ?? '')], { label: item.title });

/** Пункт «Что делать» листа схемы: рубрика — канал метода по смыслу пункта, текст по предложениям. */
export const interventionSeed = (text: string): PlanSeed => seedFor('schema', 'interventions', splitSentences(text));

/** Имя кнопки «В план» у пункта — его первая фраза без меток книг. */
export const pointLabel = (text: string) => liftCites(splitSentences(text)[0] ?? text).text;

/** Запись любого вида, из которой берут пункт. */
export interface PlanFrom { kind: GuideArticleKind; id: string }
export const planDraft = (seed: PlanSeed, from: PlanFrom): PlanDraft => ({ ...seed, sourceAddress: articleAddress(from.kind, from.id)(seed.field) });
/** «В план» с листа, который сам знает свою запись (запрос, потребность, этап, «Для терапевта»). */
export type PlanFromSheet = (seed: PlanSeed, from: PlanFrom) => void;

/** Техника с её листа — одним пунктом «Провести: <название>» по реестру (technique.summary). */
export const techniqueDraft = (t: Pick<TechniqueGuide, 'id' | 'name'>): PlanDraft =>
  planDraft(seedFor('technique', 'summary', [`Провести: ${t.name}`], { label: t.name }), { kind: 'technique', id: t.id });

/** У поля есть «В план» (не «не совет» и не группа «Для терапевта» без кнопки). */
export const canPlan = (kind: GuideArticleKind, field: string, group?: PracticeGroupId) => {
  const rule = planFieldRule(kind, field, group);
  return !!rule && !('skip' in rule);
};

/** Раздел целиком: пункты списка или предложения абзаца — частями. */
export const sectionSeed = (kind: GuideArticleKind, field: string, value: string | readonly string[], label?: string): PlanSeed =>
  seedFor(kind, field, typeof value === 'string' ? splitSentences(value) : value.filter((p) => p.trim()), { label });
