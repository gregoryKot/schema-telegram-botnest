// «Справочник», вкладка «Режимы»: четыре классические группы режимов и одна карточка неофициальных (#2079 — реестр
// PROPOSED_MODES, тексты buildProposedModeGuides) с подгруппами по тем же группам. Три копинг-стиля — способы обращаться
// со схемой, а не группы режимов: копинговые режимы лежат одной карточкой в порядке реестра.
import type { Tr } from '../../../../shared/src/needs/types';
import { MODE_GROUPS } from '../../../../shared/src/schemaTherapy/content/modeGroups';
import { PROPOSED_MODES } from '../../../../shared/src/schemaTherapy/content/modeProposed';
import { PAPER_HUE, modeGroupLook, type SheetLook } from '../../../../shared/src/theme/entityLook';
import { modeGuideLook } from '../../components/therapist/guide/guideLook';
import type { ReferenceGroup, ReferenceItem, ReferenceTexts } from './guideReferenceModel';

/** Разделы режимов вместе с неофициальными (#2079): список, поиск и ответ ищут по всем. */
export const allModeGuides = (texts: ReferenceTexts, tr: Tr) => [
  ...texts.buildModeGuides(tr),
  ...(texts.buildProposedModeGuides?.(tr) ?? []),
];

type ModeClass = 'child' | 'coping' | 'critic' | 'healthy';
/** Группа реестра или вид неофициального режима → классическая группа; руминация — копинг: уход от чувства в мысли. */
const classOf = (group: string): ModeClass =>
  group.startsWith('coping_') || group === 'rumination' ? 'coping' : (group as ModeClass);

/** Карточки в порядке показа: название, подпись простыми словами, подзаголовок у неофициальных, бумага и знак. */
const CLASSES: { id: ModeClass; title: string; hint: string; section: string; look: SheetLook }[] = [
  { id: 'child', title: 'Детские режимы', hint: 'уязвимые, сердитые и импульсивные части', section: 'Детские', look: modeGroupLook('child') },
  {
    id: 'coping', title: 'Копинговые режимы', hint: 'защита от боли схемы: подчиниться, уйти от чувства, действовать наперекор',
    section: 'Копинговые', look: modeGroupLook('coping_avoidance'),
  },
  { id: 'critic', title: 'Критикующие режимы', hint: 'усвоенные голоса требований, наказания и вины', section: 'Критикующие', look: modeGroupLook('critic') },
  { id: 'healthy', title: 'Здоровые режимы', hint: 'Здоровый Взрослый и Счастливый Ребёнок', section: 'Здоровые', look: modeGroupLook('healthy') },
];

export const PROPOSED_TITLE = 'Неофициальные режимы';
const PROPOSED_HINT = 'предложены после базовой модели Янга';
const PROPOSED_ABOUT = 'Не входят в базовую модель Янга: предложены позже — сводка Edwards, 2022 и опросник SMI-3 (Mamali, 2026)';
const PROPOSED_LOOK: SheetLook = { hue: PAPER_HUE.lilac, sign: 'cluster' };

/** Группы вкладки «Режимы»: режим без своего раздела в текстах в список не попадает. */
export function modeGroups(texts: ReferenceTexts, tr: Tr): ReferenceGroup[] {
  const official = new Set(texts.buildModeGuides(tr).map((g) => g.modeId));
  const proposed = new Set((texts.buildProposedModeGuides?.(tr) ?? []).map((g) => g.modeId));
  const item = (m: { id: string; name: string; short: string }): ReferenceItem => {
    const look = modeGuideLook(m.id);
    return { kind: 'mode', id: m.id, name: m.name, sub: m.short, hue: look.hue, sign: look.sign };
  };
  const sections = CLASSES.map((c) => ({
    title: c.section, items: PROPOSED_MODES.filter((m) => proposed.has(m.id) && classOf(m.style) === c.id).map(item),
  })).filter((s) => s.items.length > 0);
  return [
    ...CLASSES.map((c) => ({
      key: c.id, title: c.title, hint: c.hint, look: c.look,
      items: MODE_GROUPS.filter((g) => classOf(g.id) === c.id).flatMap((g) => g.items.filter((m) => official.has(m.id)).map(item)),
    })),
    { key: 'proposed', title: PROPOSED_TITLE, hint: PROPOSED_HINT, about: PROPOSED_ABOUT, look: PROPOSED_LOOK, sections, items: sections.flatMap((s) => s.items) },
  ];
}
