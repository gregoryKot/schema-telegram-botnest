// «Справочник», вкладки «Режимы» и «Схемы»: неофициальные режимы и схемы (#2079) — реестры PROPOSED_MODES и
// PROPOSED_SCHEMAS, тексты buildProposedModeGuides и buildProposedSchemaGuides.
import type { Tr } from '../../../../shared/src/needs/types';
import { PROPOSED_MODES } from '../../../../shared/src/schemaTherapy/content/modeProposed';
import { PROPOSED_SCHEMAS } from '../../../../shared/src/schemaTherapy/content/schemaProposed';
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

/** Разделы схем вместе с неофициальными (#2079): поиск и ответ ищут по всем. */
export const allSchemaGuides = (texts: ReferenceTexts, tr: Tr) => [
  ...texts.buildSchemaDomainGuides(tr).flatMap((d) => d.schemas),
  ...(texts.buildProposedSchemaGuides?.(tr) ?? []),
];

/** Неофициальные схемы — своим листом после доменов, той же сиренью, что неофициальные режимы. */
export function proposedSchemaGroup(texts: ReferenceTexts, tr: Tr): ReferenceGroup {
  const ids = new Set(
    (texts.buildProposedSchemaGuides?.(tr) ?? []).map((g) => g.schemaId),
  );
  return {
    key: 'proposed',
    title: 'Неофициальные схемы',
    hint: 'Не входят в 20 схем YSQ-R: предложены рабочей группой Arntz и соавт., 2021, вместе с потребностями «справедливость» и «связность Я»',
    fold: true,
    look: { hue: PAPER_HUE.lilac, sign: 'cluster' },
    items: PROPOSED_SCHEMAS.filter((s) => ids.has(s.id)).map((s) => ({
      kind: 'schema' as const,
      id: s.id,
      name: s.name,
    })),
  };
}
