// «Справочник», вкладка «Режимы»: неофициальные режимы (#2079) — реестр PROPOSED_MODES, тексты buildProposedModeGuides.
import type { Tr } from '../../../../shared/src/needs/types';
import { PROPOSED_MODES } from '../../../../shared/src/schemaTherapy/content/modeProposed';
import { PAPER_HUE, modeGroupLook } from '../../../../shared/src/theme/entityLook';
import type { ReferenceGroup, ReferenceTexts } from './guideReferenceModel';

/** Разделы режимов вместе с неофициальными (#2079): список, поиск и ответ ищут по всем. */
export const allModeGuides = (texts: ReferenceTexts, tr: Tr) => [
  ...texts.buildModeGuides(tr),
  ...(texts.buildProposedModeGuides?.(tr) ?? []),
];

const STYLES: [string, string, string][] = [
  ['child', 'Детские', 'уязвимые и сердитые'], ['healthy', 'Здоровые', 'ресурсные состояния'],
  ['coping_surrender', 'Капитуляция', 'подчиниться схеме'], ['coping_avoidance', 'Избегание', 'уйти от чувства'],
  ['coping_overcompensation', 'Гиперкомпенсация', 'сделать наоборот'], ['rumination', 'Руминация', 'мысли по кругу'],
  ['critic', 'Критики', 'внутренние голоса'],
];
export function proposedGroups(texts: ReferenceTexts, tr: Tr): ReferenceGroup[] {
  const ids = new Set((texts.buildProposedModeGuides?.(tr) ?? []).map((g) => g.modeId));
  return STYLES.map(([style, title, hint]) => {
    const look = style === 'rumination' ? { hue: PAPER_HUE.lilac, sign: 'cluster' as const } : modeGroupLook(style);
    return {
      key: 'proposed_' + style, title: 'Неофициальные · ' + title, hint, fold: true, closed: true, look: { hue: look.hue },
      items: PROPOSED_MODES.filter((m) => ids.has(m.id) && m.style === style).map((m) => ({ kind: 'mode' as const, id: m.id, name: m.name, sub: m.short, hue: look.hue, sign: look.sign })),
    };
  });
}
