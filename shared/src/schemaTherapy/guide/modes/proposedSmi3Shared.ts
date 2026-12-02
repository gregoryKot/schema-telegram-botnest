import type { ModeGuide, SchemaGuide, Tr } from '../types';
import { SCHEMA_DOMAIN_BUILDERS } from '../schemas/domains';
import { SCHEMA_DOMAINS } from '../../content/schemaDomains';

// Режимы SMI-3 (#2079): табл. 1 [Мамали, 2026] даёт только название, вид и связанную схему, определений нет.
// Поэтому работа берётся из раздела связанной схемы целиком, со ссылкой на него, а не придумывается.

const EXPERIENTIAL = /рескрипт|в образе|образ |стул/i;

export type Smi3Spec = {
  modeId: string;
  schemaId: string;
  /** Вид по табл. 1: «детский режим», «сердитый детский режим», «режим Критика», «копинг-инверсия». */
  kind: string;
  /** Своё из табл. 1: категория по потребности, соседние режимы той же схемы. */
  more?: string[];
};

const schemaName = (id: string): string => {
  for (const d of SCHEMA_DOMAINS)
    for (const s of d.schemas) if (s.id === id) return s.name;
  throw new Error(`нет схемы ${id}`);
};

/** Раздел режима SMI-3: суть — по табл. 1, работа — из раздела связанной схемы. */
export function smi3Sections(tr: Tr, specs: Smi3Spec[]): ModeGuide[] {
  const schemas = new Map<string, SchemaGuide>(
    SCHEMA_DOMAIN_BUILDERS.flatMap((b) => b(tr).schemas).map((s) => [
      s.schemaId,
      s,
    ]),
  );
  return specs.map(({ modeId, schemaId, kind, more = [] }) => {
    const s = schemas.get(schemaId);
    if (!s) throw new Error(`нет раздела схемы ${schemaId}`);
    const name = schemaName(schemaId);
    const experiential = s.interventions.find((i) => EXPERIENTIAL.test(i));
    return {
      modeId,
      goal: s.goal,
      what: `${kind[0].toUpperCase()}${kind.slice(1)} схемы «${name}» в переформулированной модели Арнтца и соавторов (2021); вошёл в опросник SMI-3 [Мамали, 2026]. Определения статья не даёт: суть и работа выводятся из раздела схемы.`,
      relationship: `По разделу схемы «${name}»: ${s.inSession}`,
      ...(experiential ? { experiential } : {}),
      voice: [s.reparenting],
      more: [
        ...more,
        `Потребность за режимом — та же, что у схемы: ${s.need.toLowerCase()}.`,
      ],
      techniques: s.techniques,
      ...(s.moreTechniques ? { moreTechniques: s.moreTechniques } : {}),
      betweenSessions: s.betweenSessions,
      ...(s.stuck ? { stuck: s.stuck } : {}),
      sources: `[Мамали, 2026], ${s.sources}`,
    };
  });
}
