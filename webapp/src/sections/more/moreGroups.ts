/** Группы «Ещё»: понять себя, делать, терапевт; служебное (compact) — строкой внизу. Тест — в «Моих паттернах», карта — на «Сегодня». */
export interface MoreGroupDef { id: string; title: string; rowIds: readonly string[]; compact?: boolean }

export const MORE_GROUPS: readonly MoreGroupDef[] = [
  { id: 'grow', title: 'Понять себя', rowIds: ['schemas', 'journey'] },
  { id: 'do', title: 'Делать', rowIds: ['practice', 'tasks'] },
  { id: 'therapist', title: 'Терапевт', rowIds: ['talk', 'cabinet'] },
  { id: 'help', title: 'Настройки и помощь', rowIds: ['profile', 'settings', 'why'], compact: true },
];
export interface MoreGroup<R> { id: string; title: string; rows: R[]; phoneOnly: boolean; compact: boolean }

/** Строки по группам MORE_GROUPS; пустые выпадают, строка вне групп — в последнюю; группа из телефонных строк — phoneOnly. */
export function groupMoreRows<R extends { id: string; phoneOnly?: boolean }>(rows: readonly R[]): MoreGroup<R>[] {
  const byId = new Map(rows.map(r => [r.id, r]));
  const known = new Set(MORE_GROUPS.flatMap(g => g.rowIds));
  const stray = rows.filter(r => !known.has(r.id));
  return MORE_GROUPS.map((g, i) => {
    const own = g.rowIds.flatMap(id => byId.get(id) ?? []);
    const groupRows = i === MORE_GROUPS.length - 1 ? [...own, ...stray] : own;
    return { id: g.id, title: g.title, rows: groupRows, phoneOnly: groupRows.every(r => !!r.phoneOnly), compact: !!g.compact };
  }).filter(g => g.rows.length > 0);
}

/** Подпись «Задания»: без своего терапевта не обещает заданий «от терапевта». */
export const tasksRowSub = (connected: boolean) => connected ? 'От терапевта и свои цели' : 'Свои цели и шаги к ним';
/** «Задания» в «Ещё» — при своём терапевте или новых заданиях; иначе свои цели — «Практики» → «Задания и цели». */
export const showTasksRow = (connected: boolean, newTasks: number) => connected || newTasks > 0;
