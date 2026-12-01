import {
  SCHEMA_CHILDHOOD_C as base,
  SCHEMA_CHILDHOOD_TAIL,
} from './childhoodCambridgeC';
import { SCHEMA_KLOSKO } from './ch34SchemasB';

export { SCHEMA_CHILDHOOD_TAIL };

/** Досбор по Кембриджу + пачка Янг–Клоско: идёт в «Подробнее» после вопроса о детстве. */
export const SCHEMA_CHILDHOOD_C: Record<string, string[]> = Object.fromEntries(
  [...new Set([...Object.keys(base), ...Object.keys(SCHEMA_KLOSKO)])].map(
    (id) => [id, [...(base[id] ?? []), ...(SCHEMA_KLOSKO[id] ?? [])]],
  ),
);

/** Источники схемы с меткой книги, если у неё есть абзацы из Янг–Клоско. */
export const srcKlosko = (s: { schemaId: string; sources: string }): string =>
  SCHEMA_KLOSKO[s.schemaId] && !s.sources.includes('Янг-Клоско')
    ? `${s.sources}, [Янг-Клоско, гл. 3]`
    : s.sources;
