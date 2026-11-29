import type { BetweenSessionsItem, PracticeGroupId, TechniqueGuide } from '../../../../../shared/src/schemaTherapy/guide';
import { splitSentences } from '../../../../../shared/src/schemaTherapy/guide/sentences';
import type { GuideArticleKind } from '../../../../../shared/src/schemaTherapy/guide/address/addressFormat';
import { PLAN_RUBRIC_LABEL, type GuideChannel, type PlanRubric } from '../../../../../shared/src/therapy/plan/planItem';
import { planFieldRule } from '../../../../../shared/src/therapy/plan/planRegistry';
import { guessPlanRubric } from '../../../../../shared/src/therapy/plan/planRubricGuess';
import { articleAddress } from './marks/guideMarkModel';
import { liftCites } from './guideTextModel';

/** Что кнопка «В план» несёт в лист: рубрика плана, поле статьи и текст по частям. */
export interface PlanSeed {
  rubric: PlanRubric;
  /** Путь раздела статьи — по нему адрес, тот же, что у «Про клиента» (articleAddress). */
  field: string;
  label: string; // подпись рубрики — заголовок листа и имя кнопки для ридера
  parts: string[];
  /** Рубрика подобрана по тексту — лист «В план» даёт её сменить. */
  pickRubric?: boolean;
}

/** Заготовка пункта: то же и адрес раздела, из которого он взят. */
export type PlanDraft = PlanSeed & { sourceAddress: string };

/**
 * Заготовка по реестру «В план» (planRegistry.ts): рубрика — из правила поля; «выбор» — подсказка по тексту,
 * и лист даёт её сменить. Поле без «В план» — ошибка: кнопку у него не рисуют.
 */
export function seedFor(kind: GuideArticleKind, field: string, parts: string[], opts: { label?: string; group?: PracticeGroupId } = {}): PlanSeed {
  const rule = planFieldRule(kind, field, opts.group);
  if (!rule || 'skip' in rule) throw new Error(`«В план»: у поля ${kind}.${field} нет рубрики (${rule?.skip ?? 'нет в реестре'})`);
  if ('pick' in rule) return { rubric: guessPlanRubric(parts.join(' ')), field, label: opts.label ?? 'Что делать', parts, pickRubric: true };
  return { rubric: rule.rubric, field, label: opts.label ?? PLAN_RUBRIC_LABEL[rule.rubric], parts };
}

/** Направление «Что делать» листа режима — по предложениям. */
export const channelSeed = (key: GuideChannel, text: string): PlanSeed => seedFor('mode', key, splitSentences(text));

// Разделы «На сессии» и «Между сессиями» у режима и схемы общие (GuideTabbedSheet): правило берём у режима,
// равенство со схемой держит planRegistry.test.ts.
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
