import { getModeById, getSchemaById } from '../../schemaTherapyData';
import type { GuideTermRef } from './guide/guideTermContext';

export interface NoteTerm extends GuideTermRef { name: string }

export const schemaName = (id: string) => getSchemaById(id)?.name;

/** Чипы раскрытой записи клиента (переходы в справочник): схемы и режим из данных, неизвестный id — без чипа (листа у него нет). */
export function noteTerms(schemaIds: readonly string[] = [], modeId?: string): NoteTerm[] {
  const terms: NoteTerm[] = [];
  for (const id of new Set(schemaIds)) { const name = schemaName(id); if (name) terms.push({ kind: 'schema', id, name }); }
  const mode = modeId ? getModeById(modeId) : undefined;
  if (mode) terms.push({ kind: 'mode', id: mode.id, name: mode.name });
  return terms;
}
