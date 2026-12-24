// «Начали» и «дошли» — из таблиц, переживающих следующий шаг: YsqResultHistory ∪ YsqResult (+ прогресс для
// «начали»), иначе конверсия >100%. Удаливший данные теста выпадает законно (событие ysq_data_deleted).
import type { PrismaService } from '../prisma/prisma.service';

export interface YsqFunnel {
  started: number;
  completed: number;
}

/** Один сырой запрос: UNION сам убирает повторы userId между таблицами. */
export async function countYsqFunnel(
  prisma: Pick<PrismaService, '$queryRaw'>,
): Promise<YsqFunnel> {
  const rows = await prisma.$queryRaw<
    Array<{ started: bigint; completed: bigint }>
  >`
    SELECT
      (SELECT count(*) FROM (
         SELECT "userId" FROM "YsqProgress"
         UNION SELECT "userId" FROM "YsqResult"
         UNION SELECT "userId" FROM "YsqResultHistory"
       ) s)::bigint AS started,
      (SELECT count(*) FROM (
         SELECT "userId" FROM "YsqResult"
         UNION SELECT "userId" FROM "YsqResultHistory"
       ) c)::bigint AS completed`;
  return {
    started: Number(rows[0]?.started ?? 0n),
    completed: Number(rows[0]?.completed ?? 0n),
  };
}

/** Строка отчёта: пусто словами, процент не выше 100, расхождение — честно. */
export function ysqFunnelLine({ started, completed }: YsqFunnel): string {
  if (started === 0 && completed === 0) return 'Пока тест никто не начинал';
  const head = `Начали: ${started} · дошли до конца: ${completed}`;
  if (completed > started) return `${head} — данные не сходятся`;
  return `${head} (${Math.round((completed / started) * 100)}%)`;
}
