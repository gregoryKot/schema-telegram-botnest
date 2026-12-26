// Реестр таблиц базы знаний (.claude/rules/knowledge-base.md, раздел 3): каждый файл, который
// держит свою таблицу или список по id режимов, схем, техник или потребностей. Сверка — kb/*.test.ts.
import {
  ALL_MODES,
  ALL_SCHEMAS,
  MODE_GROUPS,
  SCHEMA_DOMAINS,
} from '../schemaTherapyData';
import { buildConcernGuides, buildTechniqueGuides } from '../guide/index';
import type { Tr } from '../guide/types';
import { NEED_ORDER } from '../../needs/types';
import type { KbIgnore, KbKind, KbTable } from './check';
import { MODE_TABLES } from './tablesModes';
import { SCHEMA_TECHNIQUE_TABLES } from './tablesSchemas';
import { NEED_TABLES } from './tablesNeeds';
import { KB_OWN_SETS_IGNORE } from './tablesIgnoreOwn';

const tr: Tr = (t) => t;

/** Источник id каждого вида — один. */
export function kbIds(kind: KbKind): readonly string[] {
  switch (kind) {
    case 'mode':
      return ALL_MODES.map((m) => m.id);
    case 'schema':
      return ALL_SCHEMAS.map((s) => s.id);
    case 'technique':
      return buildTechniqueGuides(tr).map((t) => t.id);
    case 'need':
      return NEED_ORDER;
    case 'concern':
      return buildConcernGuides(tr).map((c) => c.id);
  }
}

/** id групп режимов и доменов схем: не считаются id режимов и схем. */
export const KB_GROUP_IDS: readonly string[] = [
  ...MODE_GROUPS.map((g) => g.id),
  ...SCHEMA_DOMAINS.map((d) => d.id),
];

/** Файлы-источники id: обнаружитель их не проверяет. */
export const KB_SOURCES: readonly string[] = [
  'shared/src/schemaTherapy/content/',
  'shared/src/schemaTherapy/guide/techniqueIds.ts',
  'shared/src/schemaTherapy/guide/techniqueIdsFarrell.ts',
  'shared/src/schemaTherapy/guide/techniqueIdsCouples.ts',
  'shared/src/needs/types.ts',
  'shared/src/needs/content/',
];

export const KB_TABLES: readonly KbTable[] = [
  ...MODE_TABLES,
  ...SCHEMA_TECHNIQUE_TABLES,
  ...NEED_TABLES,
];

const LINKS_CHECKED =
  'связи раздела (modeIds, techniques) — проверка в kb/links.test.ts';
const PART = (table: string) =>
  `часть ${table}: полнота сверяется по собранной таблице`;

/** Файлы, где обнаружитель видит ≥4 id, но своей таблицы по id нет. */
export const KB_SCAN_IGNORE: readonly KbIgnore[] = [
  {
    file: 'shared/src/therapy/fullConcept/needs.ts',
    why: 'ключи — потребности полной концептуализации (FcNeedId) с id схем-кандидатов, не перечень записей справочника; полноту держит Record<FcNeedId, …>',
  },
  {
    file: 'webapp/src/components/therapist/fullConcept/questionsModeLists.ts',
    why: 'частые режимы первыми чипами в разборе случая: короткий список быстрого выбора, полный — из MODE_GROUPS по кнопке «Все режимы»',
  },
  {
    file: 'webapp/src/components/therapist/fullConcept/questionsRelation.ts',
    why: 'частые схемы и режимы самого терапевта (кандидаты плиток), не перечень записей справочника',
  },
  {
    file: 'webapp/src/components/therapist/fullConcept/questionsRoots.ts',
    why: 'ключи — потребности полной концептуализации (FcNeedId) с id схем-кандидатов, не перечень записей справочника; полноту держит Record<FcNeedId, …>',
  },
  {
    file: 'shared/src/schemaTherapy/guide/noteLinks/',
    why: 'поля связей заметок «Для терапевта» (modeIds, schemaIds, techniques, concernIds): ключи — id заметки, сверка — guide/practiceNoteLinks.test.ts, kb/links.test.ts и kb/mentions.test.ts',
  },
  {
    file: 'shared/src/schemaTherapy/guide/address/addressRenamesSmi3.ts',
    why: 'замороженные пары переадресации отметок (старый адрес → новый), не перечень схем; цели сверяет address.test.ts',
  },
  {
    file: 'src/therapy/guide-mark-renames-smi3.ts',
    why: 'бэкенд-копия addressRenamesSmi3.ts, сверка — src/therapy/guide-mark-address.sync.spec.ts',
  },
  {
    file: 'src/notification/mode-names.ts',
    why: 'копия канонических имён режимов для бэкенда (rootDir src): сверка с modeClinicalName — mode/modeNamesSync.test.ts',
  },
  {
    file: 'shared/src/schemaTherapy/guide/techniques/simpsonV/',
    why: 'дополнения техник из книги Симпсон: часть записи техники, ключи — её id (сверка — techniques/allSimpson.ts и links.test.ts)',
  },
  {
    file: 'shared/src/schemaTherapy/guide/techniques/simpsonG/',
    why: 'дополнения техник из книги Симпсон: часть записи техники, ключи — её id (пачки 10–12, сверка — techniques/allSimpson.ts и links.test.ts)',
  },
  {
    file: 'shared/src/schemaTherapy/guide/techniques/simpsonD/',
    why: 'дополнения техник из книги Симпсон: часть записи техники, ключи — её id (пачки 13–15, сверка — techniques/allSimpson.ts и links.test.ts)',
  },
  {
    file: 'shared/src/schemaTherapy/guide/techniques/simpsonZ/',
    why: 'дополнения техник из книги Симпсон: часть записи техники, ключи — её id (пачки 22–24, сверка — techniques/allSimpson.ts и links.test.ts)',
  },
  {
    file: 'shared/src/schemaTherapy/guide/techniques/simpsonI/',
    why: 'дополнения техник из книги Симпсон: часть записи техники, ключи — её id (пачки 25–27, сверка — techniques/allSimpson.ts и links.test.ts)',
  },
  {
    file: 'shared/src/schemaTherapy/guide/techniques/simpsonE/',
    why: 'дополнения техник из книги Симпсон: часть записи техники, ключи — её id (пачки 16–18, сверка — techniques/allSimpson.ts и links.test.ts)',
  },
  {
    file: 'shared/src/schemaTherapy/guide/techniques/simpsonK/',
    why: 'дополнения техник из книги Симпсон: часть записи техники, ключи — её id (пачки 28–30, сверка — techniques/allSimpson.ts и links.test.ts)',
  },
  {
    file: 'shared/src/schemaTherapy/guide/techniques/simpsonJ/',
    why: 'дополнения техник из книги Симпсон: часть записи техники, ключи — её id (пачки 19–21, сверка — techniques/allSimpson.ts и links.test.ts)',
  },
  {
    file: 'shared/src/schemaTherapy/guide/techniques/simpsonL/',
    why: 'дополнения техник из книги Симпсон: часть записи техники, ключи — её id (пачки 31–32, сверка — techniques/allSimpson.ts и links.test.ts)',
  },
  { file: 'shared/src/schemaTherapy/guide/modes/', why: LINKS_CHECKED },
  { file: 'shared/src/schemaTherapy/guide/schemas/', why: LINKS_CHECKED },
  { file: 'shared/src/schemaTherapy/guide/concerns/', why: LINKS_CHECKED },
  {
    file: 'shared/src/schemaTherapy/guide/concerns/',
    why: 'статья «Запросов»: modeIds, schemaIds, techniques — проверка в guide/concerns/concerns.test.ts',
  },
  {
    file: 'shared/src/schemaTherapy/guide/phases/',
    why: 'фаза «Путь терапии»: modeIds, techniques — проверка в guide/phases/phases.test.ts',
  },
  {
    file: 'shared/src/therapy/path/templates/',
    why: 'шаблон пути клиента: адреса разделов — проверка в path/templates/templates.test.ts',
  },
  {
    file: 'shared/src/mode/modeCards/',
    why: PART('MODE_CARDS (modeCards/index.ts)'),
  },
  {
    file: 'shared/src/mode/modeDoubts/',
    why: PART('MODE_DOUBT_PAIRS (modeDoubts/index.ts)'),
  },
  {
    file: 'shared/src/mode/modeTestControl.ts',
    why: PART('MODE_TEST_GROUPS (mode/modeTest.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkArntz.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkFarrell.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkBorrowed.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkBorrowedMore.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkCambridge.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkSchema.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkHeath.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkCouples.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'src/therapy/session-work-technique-keys-couples.ts',
    why: PART(
      'TECHNIQUE_WORK_KEYS (src/therapy/session-work-technique-keys.ts)',
    ),
  },
  {
    file: 'webapp/src/components/art/couplesTechniqueSign.ts',
    why: PART('TECHNIQUE_SIGN (art/techniqueSigns.ts)'),
  },
  {
    file: 'webapp/src/components/art/kelloggTechniqueSign.ts',
    why: PART('TECHNIQUE_SIGN (art/techniqueSigns.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkKellogg.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'src/therapy/session-work-technique-keys-vreeswijk.ts',
    why: PART('TECHNIQUE_WORK_KEYS (session-work-technique-keys.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkVreeswijk.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkRoediger.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  {
    file: 'shared/src/therapy/sessionWork/techniqueWorkLuz.ts',
    why: PART('TECHNIQUE_WORK (sessionWork/techniqueWork.ts)'),
  },
  ...KB_OWN_SETS_IGNORE,
];
