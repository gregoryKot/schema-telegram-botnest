import { SCHEMA_DOMAINS, getModeById } from '../../schemaTherapyData';
import type { GuideTermRef } from './guide/guideTermContext';

const flatSchemas = SCHEMA_DOMAINS.flatMap((d) => d.schemas);

/** Заголовок и ярлык записи дневника — одна функция для превью обзора и списка заметок; `term` — запись справочника за именем (первая схема или режим). */
export function diaryTitle(e: { type: 'schema' | 'mode' | 'gratitude'; schemaIds?: string[]; modeId?: string; thought?: boolean }): { title: string; typeLabel: string; term?: GuideTermRef } {
  if (e.type === 'schema') {
    const ids = e.schemaIds ?? [];
    const first = flatSchemas.find((s) => s.id === ids[0]);
    const extra = ids.length > 1 ? ` +${ids.length - 1}` : '';
    return { title: (first ? first.name : ids.join(', ') || (e.thought ? 'Мысль' : 'Схема')) + extra, typeLabel: 'Дневник схем', ...(first && { term: { kind: 'schema' as const, id: first.id } }) };
  }
  if (e.type === 'mode') {
    const mode = getModeById(e.modeId ?? '');
    return { title: mode ? mode.name : (e.modeId ?? 'Режим'), typeLabel: 'Дневник режимов', ...(mode && { term: { kind: 'mode' as const, id: mode.id } }) };
  }
  return { title: 'Благодарность', typeLabel: 'Дневник благодарности' };
}
