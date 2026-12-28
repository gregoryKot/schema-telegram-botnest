// Чистые вычисления «Обзора»: прошлая сессия, пункт плана, новый клиент.
import type { TherapistNote } from '../../../../shared/src/apiTypes';
import { compareNotesAsc } from '../../../../shared/src/therapy/notesPage';
import { safetyFirst, type PlanItem } from '../../../../shared/src/therapy/plan/planItem';

/** Самая поздняя заметка сессии (дата, затем время создания): порядок массива не обещан. */
export function latestNote(notes: readonly TherapistNote[]): TherapistNote | null {
  return notes.reduce<TherapistNote | null>((last, n) => (!last || compareNotesAsc(last, n) < 0 ? n : last), null);
}

export type PlanBlock =
  | { kind: 'pending' }
  | { kind: 'failed' }
  | { kind: 'empty' }
  | { kind: 'idle'; next: PlanItem | null }
  | { kind: 'active'; item: PlanItem };

/** Что рисовать из плана: пункт в работе, без него — первый запланированный («Безопасность» вперёд); «снятые» не живые. */
export function planBlock(items: readonly PlanItem[] | null, failed: boolean): PlanBlock {
  if (failed) return { kind: 'failed' };
  if (items === null) return { kind: 'pending' };
  const live = items.filter((i) => i.status !== 'dropped');
  if (live.length === 0) return { kind: 'empty' };
  const item = live.find((i) => i.status === 'active');
  return item ? { kind: 'active', item } : { kind: 'idle', next: live.filter((i) => i.status === 'planned').sort(safetyFirst)[0] ?? null };
}

interface Filled {
  /** Есть запрос: текст или отмеченные запросы справочника. */
  request: boolean;
  goals: boolean;
  schemas: number;
  modes: number;
  notes: number;
  diary: number;
  tasks: number;
  memo: boolean;
  plan: PlanBlock;
}

/** «new» — нет ничего, что вводил терапевт или клиент; «wait» — пусто, но план ещё грузится: рано и то и другое. */
export function overviewState(i: Filled): 'new' | 'wait' | 'filled' {
  const any = i.request || i.goals || i.memo || i.schemas + i.modes + i.notes + i.diary + i.tasks > 0;
  if (any || i.plan.kind === 'active' || i.plan.kind === 'idle') return 'filled';
  return i.plan.kind === 'pending' ? 'wait' : 'new';
}
