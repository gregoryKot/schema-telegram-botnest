// «Справочник», вкладка «Режимы»: неофициальные режимы (#2079) — реестр PROPOSED_MODES, тексты buildProposedModeGuides.
import type { Tr } from '../../../../shared/src/needs/types';
import { PROPOSED_MODES } from '../../../../shared/src/schemaTherapy/content/modeProposed';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import type { ReferenceGroup, ReferenceTexts } from './guideReferenceModel';

/** Разделы режимов вместе с неофициальными (#2079): список, поиск и ответ ищут по всем. */
export const allModeGuides = (texts: ReferenceTexts, tr: Tr) => [
  ...texts.buildModeGuides(tr),
  ...(texts.buildProposedModeGuides?.(tr) ?? []),
];

/** Неофициальные режимы — своим листом после базовых: сирень 290 не занята группами режимов. */
export function proposedGroup(texts: ReferenceTexts, tr: Tr): ReferenceGroup {
  const ids = new Set(
    (texts.buildProposedModeGuides?.(tr) ?? []).map((g) => g.modeId),
  );
  return {
    key: 'proposed',
    title: 'Неофициальные режимы',
    hint: 'Не входят в базовую модель Янга: предложены позже — сводка Edwards, 2022 и опросник SMI-3 (Mamali, 2026)',
    fold: true,
    look: { hue: PAPER_HUE.lilac, sign: 'cluster' },
    items: PROPOSED_MODES.filter((m) => ids.has(m.id)).map((m) => ({
      kind: 'mode' as const,
      id: m.id,
      name: m.name,
    })),
  };
}
