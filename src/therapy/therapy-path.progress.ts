import { BadRequestException } from '@nestjs/common';

interface PhaseMarks {
  id: number;
  startedAt: string | null;
  endedAt: string | null;
}

/** 0 — пройдена, 1 — идёт, 2 — впереди. */
const stage = (p: PhaseMarks): number =>
  p.endedAt != null ? 0 : p.startedAt != null ? 1 : 2;

/**
 * Новый порядок фаз: местами меняются только те, что впереди. Пара «идёт раньше пройденной»
 * осталась от старых перестановок — её можно вернуть на место, но не создать. Двойник на
 * фронте — `canSwapPhases` (webapp, pathView.ts).
 */
export function assertPhaseOrder(
  current: readonly PhaseMarks[],
  ids: readonly number[],
): void {
  const known = new Set(current.map((p) => p.id));
  if (
    ids.length !== known.size ||
    new Set(ids).size !== known.size ||
    ids.some((id) => !known.has(id))
  )
    throw new BadRequestException('Path phases mismatch');
  current.forEach((a, i) => {
    for (const b of current.slice(i + 1)) {
      if (ids.indexOf(a.id) < ids.indexOf(b.id)) continue;
      const ahead = stage(a) === 2 && stage(b) === 2;
      if (!ahead && stage(a) <= stage(b))
        throw new BadRequestException('Started phase cannot be moved');
    }
  });
}

/**
 * Что записать, чтобы вернуть пройденную фазу в работу: у неё снимается конец, у начатых после
 * неё и не законченных — начало, иначе «мы здесь» осталось бы на них. Вернуть можно только
 * последнюю пройденную.
 */
export function reopenChanges(
  phases: readonly PhaseMarks[],
  id: number,
): { startedAt: string; clearStartIds: number[] } {
  const index = phases.findIndex((p) => p.id === id);
  const phase = phases[index];
  const lastDone = phases.filter((p) => p.endedAt != null).at(-1);
  if (!phase || phase.endedAt == null || lastDone?.id !== id)
    throw new BadRequestException(
      'Only the last finished phase can be reopened',
    );
  return {
    startedAt: phase.startedAt ?? phase.endedAt,
    clearStartIds: phases
      .slice(index + 1)
      .filter((p) => p.startedAt != null)
      .map((p) => p.id),
  };
}
