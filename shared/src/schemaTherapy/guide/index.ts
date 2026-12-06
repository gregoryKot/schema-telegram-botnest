// Сборка подсказок терапевту (#995): тексты — guide/modes/*, guide/techniques/*, типы — guide/types.ts,
// сверка полноты — guide/guide.test.ts. Адреса разделов (#1484) — ./address: цикл импорта безопасен, функции зовутся при обходе.
import type {
  ModeGuide,
  PracticeNote,
  SchemaDomainGuide,
  SchemaGuide,
  TechniqueGuide,
  TechniqueId,
  Tr,
} from './types';
import { MODE_BUILDERS } from './modes/all';
import { withSessionSigns } from './modes/arntzModeMore';
import { buildProposedModeGuides } from './modes/proposed';
import { SCHEMA_DOMAIN_BUILDERS } from './schemas/domains';
import { buildProposedSchemaGuides } from './schemas/proposed';
import { TECHNIQUE_BUILDERS } from './techniques/allSimpson';
import { buildPracticeNotes } from './practiceArntzAll';
import { withNoteLinks } from './practiceNoteLinks';

/** Все разделы режимов в порядке групп. */
export function buildModeGuides(tr: Tr): ModeGuide[] {
  return MODE_BUILDERS.flatMap((build) => build(tr)).map(withSessionSigns);
}

/** Вся библиотека техник. */
export function buildTechniqueGuides(tr: Tr): TechniqueGuide[] {
  return TECHNIQUE_BUILDERS.flatMap((build) => build(tr));
}

/** Разделы неофициальных режимов (#2079): только справочник, вне ALL_MODES. */
export { buildProposedModeGuides };

/** Раздел режима, в том числе неофициального; null — своего раздела нет (свой режим терапевта). */
export function modeGuide(tr: Tr, modeId: string): ModeGuide | null {
  const found = (g: ModeGuide) => g.modeId === modeId;
  return (
    buildModeGuides(tr).find(found) ??
    buildProposedModeGuides(tr).find(found) ??
    null
  );
}

/** Домены схем в порядке справочника, со своими схемами. */
export function buildSchemaDomainGuides(tr: Tr): SchemaDomainGuide[] {
  return SCHEMA_DOMAIN_BUILDERS.map((build) => build(tr));
}

/** Все разделы схем. */
export function buildSchemaGuides(tr: Tr): SchemaGuide[] {
  return buildSchemaDomainGuides(tr).flatMap((d) => d.schemas);
}

/** Разделы неофициальных схем (#2079): только справочник, вне SCHEMA_DOMAINS. */
export { buildProposedSchemaGuides };

/** Раздел схемы, в том числе неофициальной (домена у неё нет), и «общее для домена»; null — раздела нет. */
export function schemaGuide(
  tr: Tr,
  schemaId: string,
): { guide: SchemaGuide; domainNote: string } | null {
  for (const d of buildSchemaDomainGuides(tr)) {
    const guide = d.schemas.find((g) => g.schemaId === schemaId);
    if (guide) return { guide, domainNote: d.note };
  }
  const proposed = buildProposedSchemaGuides(tr).find(
    (g) => g.schemaId === schemaId,
  );
  return proposed ? { guide: proposed, domainNote: '' } : null;
}

/** Раздел «Для терапевта» «Справочника». */
export function practiceNotes(tr: Tr): PracticeNote[] {
  return withNoteLinks(buildPracticeNotes(tr));
}

export function techniqueGuide(tr: Tr, id: TechniqueId): TechniqueGuide | null {
  return buildTechniqueGuides(tr).find((t) => t.id === id) ?? null;
}
export { needGuides } from './needs';
export type { NeedGuide } from './needTypes';
export * from './address';
export * from './backlinks';
export * from './concernBacklinks';
export * from './noteBacklinks';

export type {
  BetweenSessionsItem,
  GuideTaskType,
  ModeGuide,
  PracticeNote,
  SchemaCoping,
  SchemaDomainGuide,
  SchemaGuide,
  TechniqueGuide,
  TechniqueId,
  TechniqueGroupId,
  PracticeGroupId,
} from './types';
export { buildDivergences, divergencesOf } from './divergences';
export { extendedModeLabel } from './modeExtended';
export * from './guideGroups';
export * from './concerns/all';
export * from './phases/all';
