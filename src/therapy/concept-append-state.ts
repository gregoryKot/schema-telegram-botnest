// Вход и текущее состояние «дописать в концептуализацию» (concept-append.ts): списки id и линии,
// которые дописывание объединяет с лежащими в строке.
import { decryptConceptFields } from './concept-store';
import {
  linksOf,
  strings,
  type ModeLink,
  type ModeLinkAdd,
  type SchemaLink,
  type SchemaLinkAdd,
} from './concept-append-links';

export interface ConceptAppendInput {
  modeIds?: string[];
  schemaIds?: string[];
  concernIds?: string[];
  modeLinks?: ModeLinkAdd[];
  schemaLinks?: SchemaLinkAdd[];
}

export interface ConceptAppendState {
  modeIds: string[];
  schemaIds: string[];
  concernIds: string[];
  modeLinks: ModeLink[];
  schemaLinks: SchemaLink[];
}

export function currentState(
  row: Record<string, unknown> | null,
): ConceptAppendState {
  const dec = row ? decryptConceptFields(row) : {};
  return {
    modeIds: strings(dec.modeIds),
    schemaIds: strings(dec.schemaIds),
    concernIds: strings(dec.concernIds),
    modeLinks: linksOf(dec.modeLinks, 'modeId'),
    schemaLinks: linksOf(dec.schemaLinks, 'schemaId'),
  };
}
