import type { ModeGuide, Tr } from '../types';
import { SCHEMA_DOMAINS } from '../../content/schemaDomains';
import { getModeById } from '../../schemaTherapyData';
import { getProposedSchemaById } from '../../content/schemaProposed';
import { PROPOSED_MODE_SCHEMAS } from '../../content/modeProposedSchemas';
import { buildProposedSchemaGuides } from '../schemas/proposed';
import { MODE_BUILDERS } from './all';

// Режимы SMI-3 (#2079): табл. 1 [Мамали, 2026] даёт только название, вид и связанные схемы, определений нет.
// Работа — по ссылке «Связано» на раздел схемы (текст схемы сюда не переносится) или из раздела базового режима.

export type Smi3Spec = {
  modeId: string;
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

/** Связанные схемы по табл. 1: официальные — из PROPOSED_MODE_SCHEMAS, неофициальные — из их modeIds. */
const schemaIdsOf = (tr: Tr, modeId: string): string[] => {
  const ids = [
    ...(PROPOSED_MODE_SCHEMAS[modeId] ?? []),
    ...buildProposedSchemaGuides(tr)
      .filter((g) => g.modeIds.includes(modeId))
      .map((g) => g.schemaId),
  ];
  if (ids.length === 0) throw new Error(`нет схемы у режима ${modeId}`);
  return ids;
};

type Work = Omit<ModeGuide, 'modeId' | 'what' | 'more'>;

// Без базового режима раздел короткий: суть, потребность и переход к схеме в «Связано».
const NO_WORK: Work = {
  goal: '',
  techniques: [],
  betweenSessions: [],
  sources: '',
};

// Пункты и задание «Карточка режима» базового режима про него самого, поэтому не переносятся.
const fromMode = ({
  modeId: _id,
  what: _w,
  more: _m,
  divergenceIds: _d,
  ...work
}: ModeGuide): Work => ({
  ...work,
  betweenSessions: work.betweenSessions.filter(
    (b) => !(b.kind === 'task' && b.type === 'mode_intro'),
  ),
});

/** Раздел режима SMI-3: суть — по табл. 1, работа — в разделе схемы или из раздела базового режима. */
export function smi3Sections(tr: Tr, specs: Smi3Spec[]): ModeGuide[] {
  const modes = new Map(
    MODE_BUILDERS.flatMap((b) => b(tr)).map((m) => [m.modeId, m]),
  );
  return specs.map(({ modeId, kind, baseModeId, more = [], cite }) => {
    const schemaIds = schemaIdsOf(tr, modeId);
    const names = schemaIds.map((id) => `«${schemaName(id)}»`).join(', ');
    const base = baseModeId ? modes.get(baseModeId) : undefined;
    if (baseModeId && !base) throw new Error(`нет раздела для ${modeId}`);
    const official = !getProposedSchemaById(schemaIds[0]);
    const from = base
      ? `Работа — как с режимом ${getModeById(base.modeId)?.name}.`
      : official
        ? 'Работа идёт со схемой, её раздел — в «Связано».'
        : 'Работу с ним источник не описывает.';
    const linked = schemaIds.length > 1 ? 'связанные схемы' : 'связанная схема';
    const inversion = kind.includes('инверсия');
    const tail =
      inversion && (base || official)
        ? ' Работа — с лежащей под режимом схемой, а не с поведением инверсии.'
        : '';
    const what = `${kind[0].toUpperCase()}${kind.slice(1)} из переформулированной модели Арнтца и соавторов (2021); ${linked} — ${names}. Предложенный режим: в официальный список режимов Янга как отдельный не входит; это одна из шкал опросника SMI-3 [Мамали, 2026]. Табл. 1 даёт только название, вид и связанные схемы, определения режима в ней нет. ${from}${tail}`;
    const first = `«${schemaName(schemaIds[0])}»`;
    const needLine =
      !base && official
        ? [
            ...(inversion
              ? [
                  `Гиперкомпенсация схемы ${first}: человек живёт так, будто верно обратное ей.`,
                ]
              : []),
            `Потребность за режимом — та же, что у схемы ${first}.`,
          ]
        : [];
    return {
      modeId,
      ...(base ? fromMode(base) : NO_WORK),
      what,
      more: [...more, ...needLine],
      sources: ['[Мамали, 2026]', cite, base?.sources]
        .filter(Boolean)
        .join(', '),
    };
  });
}
