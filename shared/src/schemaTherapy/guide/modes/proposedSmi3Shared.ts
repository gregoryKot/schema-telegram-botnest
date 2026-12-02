import type { ModeGuide, SchemaGuide, Tr } from '../types';
import { SCHEMA_DOMAIN_BUILDERS } from '../schemas/domains';
import { SCHEMA_DOMAINS } from '../../content/schemaDomains';
import { getModeById } from '../../schemaTherapyData';
import { getProposedSchemaById } from '../../content/schemaProposed';
import { MODE_BUILDERS } from './all';

// Режимы SMI-3 (#2079): табл. 1 [Мамали, 2026] даёт только название, вид и связанные схемы, определений нет.
// Поэтому работа берётся целиком из раздела связанной схемы или базового режима своей категории, а не придумывается.

const EXPERIENTIAL = /рескрипт|в образе|образ |стул/i;

export type Smi3Spec = {
  modeId: string;
  /** Связанные схемы по табл. 1; работа — из раздела первой, если не задан `baseModeId`. */
  schemaIds: string[];
  /** Вид по табл. 1: «уязвимый детский режим», «сердитый детский режим», «режим Критика», «копинг-инверсия». */
  kind: string;
  /** Базовый режим категории (Сердитый Ребёнок для сердитых): работа — из его раздела. */
  baseModeId?: string;
  /** Своё из табл. 1: категория по потребности, соседние режимы той же схемы. */
  more?: string[];
  /** Ещё источник, на который ссылается `more`, кроме табл. 1. */
  cite?: string;
};

const schemaName = (id: string): string => {
  for (const d of SCHEMA_DOMAINS)
    for (const s of d.schemas) if (s.id === id) return s.name;
  const proposed = getProposedSchemaById(id);
  if (proposed) return proposed.name;
  throw new Error(`нет схемы ${id}`);
};

type Work = Omit<ModeGuide, 'modeId' | 'what' | 'more'>;

// Неофициальная схема без базового режима: работы источник не даёт, раздел короче.
const NO_WORK: Work = {
  goal: '',
  voice: [],
  techniques: [],
  betweenSessions: [],
  sources: '',
};

const fromSchema = (s: SchemaGuide, name: string): Work => {
  const experiential = s.interventions.find((i) => EXPERIENTIAL.test(i));
  return {
    goal: s.goal,
    relationship: `По разделу схемы «${name}»: ${s.inSession}`,
    ...(experiential ? { experiential } : {}),
    voice: [s.reparenting],
    techniques: s.techniques,
    ...(s.moreTechniques ? { moreTechniques: s.moreTechniques } : {}),
    betweenSessions: s.betweenSessions,
    ...(s.stuck ? { stuck: s.stuck } : {}),
    sources: s.sources,
  };
};

// Пункты и задание «Карточка режима» базового режима про него самого, поэтому не переносятся.
const fromMode = ({
  modeId: _id,
  what: _w,
  more: _m,
  ...work
}: ModeGuide): Work => ({
  ...work,
  betweenSessions: work.betweenSessions.filter(
    (b) => !(b.kind === 'task' && b.type === 'mode_intro'),
  ),
});

/** Раздел режима SMI-3: суть — по табл. 1, работа — из раздела схемы или базового режима. */
export function smi3Sections(tr: Tr, specs: Smi3Spec[]): ModeGuide[] {
  const schemas = new Map(
    SCHEMA_DOMAIN_BUILDERS.flatMap((b) => b(tr).schemas).map((s) => [
      s.schemaId,
      s,
    ]),
  );
  const modes = new Map(
    MODE_BUILDERS.flatMap((b) => b(tr)).map((m) => [m.modeId, m]),
  );
  return specs.map(
    ({ modeId, schemaIds, kind, baseModeId, more = [], cite }) => {
      const names = schemaIds.map((id) => `«${schemaName(id)}»`).join(', ');
      const base = baseModeId ? modes.get(baseModeId) : undefined;
      const schema = schemas.get(schemaIds[0]);
      const bare = !base && !schema && !!getProposedSchemaById(schemaIds[0]);
      if (baseModeId ? !base : !schema && !bare)
        throw new Error(`нет раздела для ${modeId}`);
      const work = base
        ? fromMode(base)
        : schema
          ? fromSchema(schema, schemaName(schemaIds[0]))
          : NO_WORK;
      const from = base
        ? `работа — как с режимом ${getModeById(base.modeId)?.name}`
        : bare
          ? 'работы для него источник не описывает'
          : 'суть и работа выводятся из раздела схемы';
      const linked =
        schemaIds.length > 1 ? 'связанные схемы' : 'связанная схема';
      const what = `${kind[0].toUpperCase()}${kind.slice(1)} в переформулированной модели Арнтца и соавторов (2021), ${linked} — ${names}; вошёл в опросник SMI-3 [Мамали, 2026]. Определения в табл. 1 нет: ${from}.${kind.includes('инверсия') ? ' Работа — с лежащей под режимом схемой, не с поведением инверсии.' : ''}`;
      const needLine =
        !base && schema
          ? [
              `Потребность за режимом — та же, что у схемы: ${schema.need.toLowerCase()}.`,
            ]
          : [];
      // Инверсия — гиперкомпенсация: живёт так, будто верно обратное схеме; её копинг уже описан в разделе схемы.
      if (!base && schema && kind.includes('инверсия'))
        needLine.unshift(
          `Гиперкомпенсация по разделу схемы «${schemaName(schemaIds[0])}»: ${schema.coping.overcompensation}`,
        );
      return {
        modeId,
        ...work,
        what,
        more: [...more, ...needLine],
        sources: ['[Мамали, 2026]', cite, work.sources]
          .filter(Boolean)
          .join(', '),
      };
    },
  );
}
