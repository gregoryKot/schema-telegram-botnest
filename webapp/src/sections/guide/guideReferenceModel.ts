// «Справочник» терапевта (#995, шаг 4): разделы из REFERENCE_TABS и поиск по названиям и текстам листов сразу во всех
// (guideReferenceSearch.ts). Чистая модель: тексты справочника (отдельный чанк, guideLoader) плюс названия групп и доменов
// из реестров shared/src/schemaTherapy/content/. Режим или схема без своего раздела в список не попадает, пустая группа не
// показывается. Вкладка открывается карточками групп (оттенок, знак, подпись, число записей), тап раскрывает записи в карточке;
// «Потребности» и «Путь терапии» показывают листы сразу: их там мало, и каждый — своя карточка.
import type { Guide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { NeedId, Tr } from '../../../../shared/src/needs/types';
import { buildNeedData } from '../../../../shared/src/needs/needData';
import { domainNeedId } from '../../../../shared/src/schemaTherapy/schemaNeed';
import type { TechniqueId } from '../../../../shared/src/schemaTherapy/guide';
import { SCHEMA_DOMAINS } from '../../../../shared/src/schemaTherapy/content/schemaDomains';
import { domainLook, type PaperHue, type SheetLook, type SignKey } from '../../../../shared/src/theme/entityLook';
import { schemaGuideLook, TECHNIQUES_HUE } from '../../components/therapist/guide/guideLook';
import { practiceGroups, techniqueGroups } from './guideReferenceTechniques';
import { buildNeedGuides, needGroups } from './guideReferenceNeeds';
import { concernGroups } from './guideReferenceConcerns';
import { phaseGroups } from './guideReferencePhases';
import { modeGroups, proposedSchemaGroup } from './guideReferenceModes';

export type ReferenceTab = 'modes' | 'schemas' | 'needs' | 'techniques' | 'concerns' | 'path' | 'practice';

export const REFERENCE_TABS: { id: ReferenceTab; label: string }[] = [
  { id: 'modes', label: 'Режимы' },
  { id: 'schemas', label: 'Схемы' },
  { id: 'techniques', label: 'Техники' },
  { id: 'needs', label: 'Потребности' },
  { id: 'concerns', label: 'Диагнозы и темы' },
  { id: 'path', label: 'Путь терапии' },
  { id: 'practice', label: 'Для терапевта' },
];

/** Строка списка: открывает лист своего вида (режим, схема, потребность, техника, запрос, фаза, «Для терапевта»). */
export type ReferenceItem = {
  name: string;
  /** Строка под названием: у потребности, техники и раздела «Для терапевта» — суть. */
  sub?: string;
  /** Знак листа (ключ реестра SignArt); нет — строка без картинки (не выдумываем чужую). */
  sign?: SignKey;
  step?: number; // номер фазы в ленте «Пути терапии»: над знаком (у строки с оттенком) или на его месте
  /** Оттенок листа: строка рисуется бумажной карточкой этого оттенка. */
  hue?: PaperHue;
} & ({ kind: 'mode' | 'schema' | 'note' | 'concern' | 'phase'; id: string } | { kind: 'technique'; id: TechniqueId } | { kind: 'need'; id: NeedId });

export interface ReferenceGroup {
  key: string;
  /** Подпись группы; у потребностей её нет — список один. */
  title?: string;
  /** Под подписью — простыми словами (группы «Техник»: «через понимание»); она же — строка карточки группы. */
  hint?: string;
  /** Откуда группа — абзацы над записями раскрытой карточки (неофициальные режимы и схемы). */
  about?: readonly string[];
  /** Подгруппы раскрытой карточки (неофициальные режимы — по группам режимов): те же `items` под сворачиваемыми подзаголовками с подписью. */
  sections?: { title: string; hint?: string; items: ReferenceItem[] }[];
  /** Бумага группы и её знак: ими красится карточка группы. */
  look: SheetLook;
  items: ReferenceItem[];
}

export type Reference = Record<ReferenceTab, ReferenceGroup[]>;

/** Вид списка (GuideReferenceList): карточки групп с раскрытием, листы сразу карточками, выдача поиска столбиком. */
export type ReferenceLayout = 'cards' | 'tiles' | 'rows';

/** Вкладки, где листов мало и каждый — своя карточка: группы там подписи, а не карточки. */
const FLAT_TABS: ReadonlySet<ReferenceTab> = new Set(['needs', 'path']);
export const referenceLayout = (tab: ReferenceTab, searching: boolean): ReferenceLayout =>
  searching ? 'rows' : FLAT_TABS.has(tab) ? 'tiles' : 'cards';

export type ReferenceTexts = Pick<
  Guide,
  'buildModeGuides' | 'buildSchemaDomainGuides' | 'buildTechniqueGuides' | 'practiceNotes' | 'buildConcernGuides' | 'buildPhaseGuides'
> & Partial<Pick<Guide, 'needGuides' | 'buildProposedModeGuides' | 'buildProposedSchemaGuides'>>;

const nonEmpty = (groups: ReferenceGroup[]) => groups.filter((g) => g.items.length > 0);
/** Домен, которого нет в таблице вида, не красится чужим оттенком. */
const PLAIN_HUE = TECHNIQUES_HUE;

/** Списки разделов в форме обращения `tr`. */
export function buildReference(texts: ReferenceTexts, tr: Tr): Reference {
  const schemaIds = new Set(
    texts.buildSchemaDomainGuides(tr).flatMap((d) => d.schemas.map((s) => s.schemaId)),
  );
  const needs = buildNeedData(tr);
  const domainNeed = (id: string) => { const need = domainNeedId(id); return need ? needs[need].name : undefined; };
  return {
    modes: nonEmpty(modeGroups(texts, tr)),
    schemas: nonEmpty([...SCHEMA_DOMAINS.map((d) => {
      const look: SheetLook = domainLook(d.id) ?? { hue: PLAIN_HUE }, need = domainNeed(d.id);
      return {
        key: d.id, title: d.domain, hint: need && `потребность: ${need}`, look,
        items: d.schemas.filter((s) => schemaIds.has(s.id))
          .map((s) => ({ kind: 'schema' as const, id: s.id, name: s.name, hue: look.hue, sign: schemaGuideLook(s.id)?.sign ?? look.sign })),
      };
    }), proposedSchemaGroup(texts, tr)]),
    needs: nonEmpty(needGroups(buildNeedGuides(texts, tr))),
    techniques: nonEmpty(techniqueGroups(texts.buildTechniqueGuides(tr))),
    concerns: nonEmpty(concernGroups(texts.buildConcernGuides(tr))),
    path: nonEmpty(phaseGroups(texts.buildPhaseGuides(tr))),
    practice: nonEmpty(practiceGroups(texts.practiceNotes(tr))),
  };
}
