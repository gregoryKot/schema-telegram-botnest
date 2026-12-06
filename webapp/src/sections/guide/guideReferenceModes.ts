// «Справочник», вкладка «Режимы»: шесть классических групп режимов (docs/TERMINOLOGY.md) и одна карточка неофициальных
// (#2079 — реестр PROPOSED_MODES, тексты buildProposedModeGuides) с подгруппами по тем же группам и руминацией.
// Здесь же карточка неофициальных схем вкладки «Схемы» (реестр PROPOSED_SCHEMAS, тексты buildProposedSchemaGuides).
import type { Tr } from '../../../../shared/src/needs/types';
import { MODE_GROUPS } from '../../../../shared/src/schemaTherapy/content/modeGroups';
import { PROPOSED_MODES } from '../../../../shared/src/schemaTherapy/content/modeProposed';
import { PROPOSED_SCHEMAS } from '../../../../shared/src/schemaTherapy/content/schemaProposed';
import { PAPER_HUE, modeGroupLook, type PaperHue, type SheetLook } from '../../../../shared/src/theme/entityLook';
import { modeGuideLook } from '../../components/therapist/guide/guideLook';
import type { ReferenceGroup, ReferenceItem, ReferenceTexts } from './guideReferenceModel';

/** Разделы режимов вместе с неофициальными (#2079): список, поиск и ответ ищут по всем. */
export const allModeGuides = (texts: ReferenceTexts, tr: Tr) => [
  ...texts.buildModeGuides(tr),
  ...(texts.buildProposedModeGuides?.(tr) ?? []),
];

type ModeClass = 'child' | 'coping_surrender' | 'coping_avoidance' | 'coping_overcompensation' | 'critic' | 'healthy';
const coping = (id: ModeClass, hue: PaperHue): SheetLook => ({ hue, sign: modeGroupLook(id).sign });

/** Карточки в порядке показа: id группы реестра, название, подпись, подзаголовок у неофициальных, бумага и знак. */
const CLASSES: { id: ModeClass; title: string; hint: string; section: string; look: SheetLook }[] = [
  { id: 'child', title: 'Детские режимы', hint: 'уязвимые, сердитые и импульсивные части', section: 'Детские', look: modeGroupLook('child') },
  {
    id: 'coping_surrender', title: 'Капитуляция', hint: 'копинговые режимы капитуляции: подчиниться схеме, уступить',
    section: 'Капитуляция', look: coping('coping_surrender', PAPER_HUE.straw),
  },
  {
    id: 'coping_avoidance', title: 'Избегающие', hint: 'избегающие копинговые режимы: уйти от чувства и от контакта',
    section: 'Избегающие', look: coping('coping_avoidance', PAPER_HUE.sky),
  },
  {
    id: 'coping_overcompensation', title: 'Гиперкомпенсаторные', hint: 'гиперкомпенсаторные копинговые режимы: действовать наперекор схеме',
    section: 'Гиперкомпенсаторные', look: coping('coping_overcompensation', PAPER_HUE.teal),
  },
  { id: 'critic', title: 'Критикующие режимы', hint: 'усвоенные голоса требований, наказания и вины', section: 'Критикующие', look: modeGroupLook('critic') },
  { id: 'healthy', title: 'Здоровые режимы', hint: 'Здоровый Взрослый и Счастливый Ребёнок', section: 'Здоровые', look: modeGroupLook('healthy') },
];
/** Подгруппы неофициальных: те же группы с их подписью, руминация (вид без официальной группы) — после копинговых. */
const RUMINATION = { id: 'rumination', title: 'Руминация', hint: 'повторяющееся непродуктивное мышление' };
const SECTIONS = CLASSES.flatMap((c) => [{ id: c.id, title: c.section, hint: c.hint }, ...(c.id === 'coping_overcompensation' ? [RUMINATION] : [])]);
const HUE_OF = new Map<string, PaperHue>(CLASSES.map((c) => [c.id, c.look.hue]));

export const PROPOSED_TITLE = 'Неофициальные режимы';
const PROPOSED_HINT = 'предложены после базовой модели Янга';
const PROPOSED_ABOUT = [ // второй абзац — Arntz 2021, полный текст (Неофициальные-режимы-литература.md, раздел 1)
  'Не входят в базовую модель Янга: предложены позже — сводка Edwards, 2022 и опросник SMI-3 (Mamali, 2026)', 'У Arntz и соавт., 2021 копинг-стили названы иначе: капитуляция — смирение (Resignation), гиперкомпенсация — инверсия (Inversion). Здесь — названия Янга.'];
const PROPOSED_LOOK: SheetLook = { hue: PAPER_HUE.lilac, sign: 'cluster' };

/** Группы вкладки «Режимы»: режим без своего раздела в текстах в список не попадает. */
export function modeGroups(texts: ReferenceTexts, tr: Tr): ReferenceGroup[] {
  const official = new Set(texts.buildModeGuides(tr).map((g) => g.modeId));
  const proposed = new Set((texts.buildProposedModeGuides?.(tr) ?? []).map((g) => g.modeId));
  /** Строка режима — на бумаге карточки своей группы, знак — свой или группы. */
  const item = (m: { id: string; name: string; short: string }, group: string): ReferenceItem => {
    const look = modeGuideLook(m.id);
    return { kind: 'mode', id: m.id, name: m.name, sub: m.short, hue: HUE_OF.get(group) ?? look.hue, sign: look.sign };
  };
  const sections = SECTIONS.map((s) => ({
    title: s.title, hint: s.hint, items: PROPOSED_MODES.filter((m) => proposed.has(m.id) && m.style === s.id).map((m) => item(m, m.style)),
  })).filter((s) => s.items.length > 0);
  return [
    ...CLASSES.map((c) => ({
      key: c.id, title: c.title, hint: c.hint, look: c.look,
      items: MODE_GROUPS.filter((g) => g.id === c.id).flatMap((g) => g.items.filter((m) => official.has(m.id)).map((m) => item(m, g.id))),
    })),
    { key: 'proposed', title: PROPOSED_TITLE, hint: PROPOSED_HINT, about: PROPOSED_ABOUT, look: PROPOSED_LOOK, sections, items: sections.flatMap((s) => s.items) },
  ];
}

/** Разделы схем вместе с неофициальными (#2079): поиск и ответ ищут по всем. */
export const allSchemaGuides = (texts: ReferenceTexts, tr: Tr) => [
  ...texts.buildSchemaDomainGuides(tr).flatMap((d) => d.schemas),
  ...(texts.buildProposedSchemaGuides?.(tr) ?? []),
];

const PROPOSED_SCHEMAS_ABOUT = ['Не входят в 20 схем YSQ-R: предложены рабочей группой Arntz и соавт., 2021, вместе с потребностями «справедливость» и «связность Я»'];

/** Неофициальные схемы — своей карточкой после доменов, той же сиренью, что неофициальные режимы. */
export function proposedSchemaGroup(texts: ReferenceTexts, tr: Tr): ReferenceGroup {
  const ids = new Set((texts.buildProposedSchemaGuides?.(tr) ?? []).map((g) => g.schemaId));
  return {
    key: 'proposed', title: 'Неофициальные схемы', hint: 'предложены после 20 схем YSQ-R', about: PROPOSED_SCHEMAS_ABOUT, look: PROPOSED_LOOK,
    items: PROPOSED_SCHEMAS.filter((s) => ids.has(s.id))
      .map((s) => ({ kind: 'schema' as const, id: s.id, name: s.name, sub: s.short, hue: PROPOSED_LOOK.hue, sign: PROPOSED_LOOK.sign })),
  };
}
