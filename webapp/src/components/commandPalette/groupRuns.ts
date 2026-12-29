import type { CmdRow } from './cmdRow';
import { GROUP } from './paletteRows';

interface GroupRun { group: string; from: number; to: number }

/** Подряд идущие строки одной группы: [from, to) в общем списке. */
export function groupRuns(rows: CmdRow[]): GroupRun[] {
  const runs: GroupRun[] = [];
  rows.forEach((row, i) => {
    const last = runs[runs.length - 1];
    if (last && last.group === row.group) last.to = i + 1;
    else runs.push({ group: row.group, from: i, to: i + 1 });
  });
  return runs;
}

/** Последняя группа над примерами запросов: есть клиенты — «Разделы», чтобы примеры их не сдвигали; иначе −1, примеры над списком.
 *  Порядок задаёт стиль (.cmd-late): внутри listbox кнопкам не место. */
export const lastAboveExamples = (runs: GroupRun[]): number =>
  runs.some((r) => r.group === GROUP.clients) ? runs.findIndex((r) => r.group === GROUP.sections) : -1;
