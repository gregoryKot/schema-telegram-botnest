import type { ReactNode } from 'react';
import type { PracticeGroupId } from '../../../../../shared/src/schemaTherapy/guide';
import { splitSentences } from '../../../../../shared/src/schemaTherapy/guide/sentences';
import { planFieldRule } from '../../../../../shared/src/therapy/plan/planRegistry';
import { PlanButton } from './PlanButton';
import { pointLabel, seedFor, type PlanFrom, type PlanSeed } from './guidePlan';

/** «В план» с листа записи: заготовка и откуда она (адрес источника). Нет — листы без кнопок. */
export type PlanFn = (seed: PlanSeed, from: PlanFrom) => void;

/**
 * «В план» у поля записи по реестру (planRegistry): рубрику и «выбор» даёт он. Нет `onPlan`, нет частей или поле в реестре
 * без «В план» (в том числе группа «Для терапевта») — кнопки нет, лист без неё не ломается.
 */
export function planAction(onPlan: PlanFn | undefined, from: PlanFrom, field: string, parts: string[], opts: { group?: PracticeGroupId; label?: string } = {}): ReactNode {
  const rule = planFieldRule(from.kind, field, opts.group);
  if (!onPlan || !rule || 'skip' in rule || parts.length === 0) return null;
  const seed = seedFor(from.kind, field, parts, { group: opts.group });
  return <PlanButton label={opts.label ?? seed.label} onClick={() => onPlan(seed, from)} />;
}

/** Кнопка у поля-абзаца: части — его предложения. */
export const textAction = (onPlan: PlanFn | undefined, from: PlanFrom, field: string, text = '') => planAction(onPlan, from, field, splitSentences(text));

/** Кнопка у каждого пункта списка (`GuidePoints action`): части — предложения пункта. */
export const pointAction = (onPlan: PlanFn | undefined, from: PlanFrom, field: string, group?: PracticeGroupId) =>
  onPlan && ((text: string) => planAction(onPlan, from, field, splitSentences(text), { group, label: pointLabel(text) }));
