import type { ClientDetail } from '../clientSheetTypes';

/** Что добавляют кнопками «Коротко»: схемы, режимы, запрос — те же пикеры, что «Изменить» в ConceptPickers. */
export type PickKind = 'schemas' | 'modes' | 'concerns';
/** Запрос открыть пикер: `n` растёт с каждым нажатием, чтобы повторный тап снова раскрыл и прокрутил. */
export interface PickRequest { kind: PickKind; n: number }

export function missingPicks(d: Pick<ClientDetail, 'activeSchemaIds' | 'activeModeIds' | 'activeConcernIds'>): PickKind[] {
  const all: [PickKind, number][] = [['schemas', d.activeSchemaIds.length], ['modes', d.activeModeIds.length], ['concerns', d.activeConcernIds.length]];
  return all.filter(([, n]) => n === 0).map(([k]) => k);
}
